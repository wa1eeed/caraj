import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { sql } from '@caraj/db';
import { vatMinor } from '@caraj/domain';
import { DatabaseService } from '../database/database.service';

type Row = Record<string, unknown>;
const rows = (r: unknown): Row[] => r as Row[];

/** Body types priced at the sedan rate vs the SUV/pickup rate (design: «سيدان» / «دفع رباعي / بيك أب»). */
const SEDAN_BODIES = new Set(['sedan', 'hatchback', 'coupe']);

export interface TransportQuoteInput {
  fromCityId: string;
  toCityId: string;
  bodyType: string;
  assessmentRoundtrip?: boolean;
}

/** Provider pricing (wf-04 rates, docs/04-money.md). RLS scopes rates to the
 *  provider tenant; platform fees are read-all. Money is integer halalas,
 *  VAT 15% per line, round half-up. */
@Injectable()
export class PricingService {
  constructor(private readonly db: DatabaseService) {}

  /** The provider's inter-city transport rates (ProviderPricing, النقل tab). */
  transportRates(): Promise<Row[]> {
    return this.db.app((tx) =>
      tx
        .execute(sql`
          select tr.id, tr.from_city_id, tr.to_city_id,
                 cf.name_ar as from_city, ct.name_ar as to_city,
                 tr.price_sedan_minor, tr.price_suv_minor, tr.price_assessment_roundtrip_minor,
                 tr.vat_inclusive, tr.active
          from transport_rates tr
          join cities cf on cf.id = tr.from_city_id
          join cities ct on ct.id = tr.to_city_id
          order by cf.name_ar, ct.name_ar`)
        .then(rows),
    );
  }

  /** The provider's storage rates by body type (ProviderPricing, التخزين tab). */
  storageRates(): Promise<Row[]> {
    return this.db.app((tx) =>
      tx
        .execute(sql`
          select sr.id, sr.location_id, l.name as location, sr.body_type,
                 sr.price_day_minor, sr.price_month_minor, sr.vat_inclusive
          from storage_rates sr
          left join locations l on l.id = sr.location_id
          order by sr.body_type`)
        .then(rows),
    );
  }

  /** Current platform fee per service (latest effective_from ≤ now). Read-all. */
  platformFees(): Promise<Row[]> {
    return this.db.app((tx) =>
      tx
        .execute(sql`
          select distinct on (service) service, kind, fixed_minor, percent_bp, charged_to, effective_from
          from platform_fees
          where effective_from <= now()
          order by service, effective_from desc`)
        .then(rows),
    );
  }

  /** Transport quote for one leg: provider rate + 15% VAT (customer price).
   *  The platform fee is charged to the provider (deducted at settlement),
   *  so it is reported as a breakdown line, not added to the customer total. */
  async quoteTransport(input: TransportQuoteInput): Promise<Row> {
    if (!input.fromCityId || !input.toCityId || !input.bodyType) {
      throw new BadRequestException({ error: 'from_to_body_required' });
    }
    return this.db.app(async (tx) => {
      const rate = rows(
        await tx.execute(sql`
          select tr.price_sedan_minor, tr.price_suv_minor, tr.price_assessment_roundtrip_minor
          from transport_rates tr
          where tr.from_city_id = ${input.fromCityId} and tr.to_city_id = ${input.toCityId} and tr.active
          limit 1`),
      )[0];
      if (!rate) throw new NotFoundException({ error: 'no_rate_for_route' });

      const base = Number(SEDAN_BODIES.has(input.bodyType) ? rate.price_sedan_minor : rate.price_suv_minor);
      const roundtrip = input.assessmentRoundtrip ? Number(rate.price_assessment_roundtrip_minor ?? 0) : 0;
      const netMinor = base + roundtrip;
      const vat = vatMinor(netMinor);

      const fee = rows(
        await tx.execute(sql`
          select fixed_minor, percent_bp, charged_to from platform_fees
          where service = 'transport' and effective_from <= now()
          order by effective_from desc limit 1`),
      )[0];
      const platformFeeMinor = fee ? Number(fee.fixed_minor ?? 0) + Math.floor((netMinor * Number(fee.percent_bp ?? 0)) / 10_000) : 0;

      return {
        netMinor,
        vatMinor: vat,
        totalMinor: netMinor + vat,
        platformFee: { minor: platformFeeMinor, vatMinor: vatMinor(platformFeeMinor), chargedTo: fee?.charged_to ?? 'provider' },
      };
    });
  }
}
