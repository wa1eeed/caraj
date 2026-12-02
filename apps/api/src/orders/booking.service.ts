import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { sql } from '@caraj/db';
import { vatMinor } from '@caraj/domain';
import { DatabaseService } from '../database/database.service';
import { currentCtx } from '../database/context';
import { AuditService } from '../tenancy/audit.service';
import { NotificationService } from '../notifications/notification.service';

type Row = Record<string, unknown>;
const rows = (r: unknown): Row[] => r as Row[];
const SEDAN_BODIES = new Set(['sedan', 'hatchback', 'coupe']);

export interface StopInput {
  kind: 'warehouse' | 'assessment_centre' | 'workshop' | 'other' | 'address' | 'map';
  role?: 'pickup' | 'stop' | 'final';
  locationId?: string;
  cityId?: string;
  address?: string;
  lat?: number;
  lng?: number;
  contactName?: string;
  otpRequired?: boolean;
}
export interface QuoteInput {
  vehicleCode: string;
  stops: StopInput[];
  isAssessmentTrip?: boolean;
}
export interface CreateOrderInput extends QuoteInput {
  providerTenantId: string;
  windowStart?: string;
  windowEnd?: string;
  vehicleCondition?: 'runs' | 'not_running';
  insuranceAddon?: boolean;
  notes?: string;
}

interface ResolvedStop extends StopInput {
  cityId: string;
  label: string;
  lat: number;
  lng: number;
}

/** Transport booking (wf-04): the multi-stop quote across eligible providers and
 *  order creation. Price = Σ legs (city-pair rate × vehicle class), VAT per line. */
@Injectable()
export class OrderBookingService {
  constructor(
    private readonly db: DatabaseService,
    private readonly audit: AuditService,
    private readonly notifications: NotificationService,
  ) {}

  /** Resolve each stop to a city + coordinates (locations carry city/lat/lng). */
  private async resolveStops(tx: Parameters<Parameters<DatabaseService['app']>[0]>[0], stops: StopInput[]): Promise<ResolvedStop[]> {
    if (!stops || stops.length < 2) throw new BadRequestException({ error: 'route_needs_two_stops' });
    const out: ResolvedStop[] = [];
    for (let i = 0; i < stops.length; i++) {
      const s = stops[i]!;
      const role = s.role ?? (i === 0 ? 'pickup' : i === stops.length - 1 ? 'final' : 'stop');
      if (s.locationId) {
        const loc = rows(await tx.execute(sql`select city_id, name, lat, lng from locations where id = ${s.locationId} and status = 'active' limit 1`))[0];
        if (!loc) throw new BadRequestException({ error: 'location_not_found', stop: i });
        out.push({ ...s, role, cityId: String(loc.city_id), label: String(loc.name), lat: Number(loc.lat), lng: Number(loc.lng) });
      } else if (s.cityId && s.lat != null && s.lng != null) {
        out.push({ ...s, role, cityId: s.cityId, label: s.address ?? 'موقع على الخريطة', lat: s.lat, lng: s.lng });
      } else {
        throw new BadRequestException({ error: 'stop_needs_location_or_city', stop: i });
      }
    }
    return out;
  }

  /** Price one provider's route; null if a leg has no rate (provider ineligible). */
  private priceRoute(resolved: ResolvedStop[], rates: Row[], sedan: boolean, isAssessment: boolean): number | null {
    const key = (from: string, to: string) => `${from}>${to}`;
    const byPair = new Map(rates.map((r) => [key(String(r.from_city_id), String(r.to_city_id)), r]));

    // Assessment round-trip: A → assessment(A) → A uses the round-trip rate.
    if (isAssessment && resolved.length === 3 && resolved[0]!.cityId === resolved[2]!.cityId && resolved[1]!.kind === 'assessment_centre') {
      const r = byPair.get(key(resolved[0]!.cityId, resolved[1]!.cityId)) ?? byPair.get(key(resolved[0]!.cityId, resolved[0]!.cityId));
      const rt = r?.price_assessment_roundtrip_minor;
      if (rt != null) return Number(rt);
    }
    let total = 0;
    for (let i = 1; i < resolved.length; i++) {
      const r = byPair.get(key(resolved[i - 1]!.cityId, resolved[i]!.cityId));
      if (!r) return null;
      total += Number(sedan ? r.price_sedan_minor : r.price_suv_minor);
    }
    return total;
  }

  private bodyIsSedan(body: string | null | undefined): boolean {
    return SEDAN_BODIES.has(body ?? 'sedan');
  }

  /** Quote the route across every eligible provider (transport module on + rates cover it).
   *  Runs as the system (worker): provider rates are surfaced to the customer at quote
   *  time (docs/16, ProviderPricing «أسعارك تظهر للعميل عند الطلب»), which crosses tenants. */
  async quote(input: QuoteInput): Promise<Row[]> {
    return this.db.worker(async (tx) => {
      const resolved = await this.resolveStops(tx, input.stops);
      const vehicle = rows(await tx.execute(sql`select t.body_type from vehicles v left join trims t on t.id = v.trim_id where v.code = ${input.vehicleCode} limit 1`))[0];
      const sedan = this.bodyIsSedan(vehicle?.body_type as string | undefined);

      // providers with transport module active
      const providers = rows(
        await tx.execute(sql`
          select p.id, p.name, p.code from tenants p
          join module_activations ma on ma.tenant_id = p.id and ma.module = 'transport' and ma.state = 'on'
          where p.type = 'provider' and p.status = 'active'`),
      );
      const fee = rows(await tx.execute(sql`select fixed_minor, percent_bp from platform_fees where service = 'transport' and effective_from <= now() order by effective_from desc limit 1`))[0];

      const quotes: Row[] = [];
      for (const p of providers) {
        const rates = rows(await tx.execute(sql`select from_city_id, to_city_id, price_sedan_minor, price_suv_minor, price_assessment_roundtrip_minor from transport_rates where tenant_id = ${String(p.id)} and active`));
        const net = this.priceRoute(resolved, rates, sedan, input.isAssessmentTrip ?? false);
        if (net == null) continue;
        const vat = vatMinor(net);
        const platformFee = fee ? Number(fee.fixed_minor ?? 0) + Math.floor((net * Number(fee.percent_bp ?? 0)) / 10_000) : 0;
        quotes.push({
          providerTenantId: String(p.id),
          providerName: String(p.name),
          providerCode: String(p.code),
          priceMinor: net,
          vatMinor: vat,
          totalMinor: net + vat,
          platformFeeMinor: platformFee,
          platformFeeVatMinor: vatMinor(platformFee),
        });
      }
      quotes.sort((a, b) => Number(a.totalMinor) - Number(b.totalMinor));
      return quotes;
    });
  }

  /** Create the order, route, 15-minute offer to the chosen provider, and events. */
  async create(input: CreateOrderInput): Promise<Row> {
    const ctx = currentCtx();
    if (!ctx.userId) throw new ForbiddenException({ error: 'no_session' });

    const result = await this.db.worker(async (tx) => {
      const resolved = await this.resolveStops(tx, input.stops);
      const vehicle = rows(await tx.execute(sql`select v.id, owner_tenant_id, owner_user_id, trim_id, (select body_type from trims t where t.id = v.trim_id) as body_type from vehicles v where v.code = ${input.vehicleCode} limit 1`))[0];
      if (!vehicle) throw new NotFoundException({ error: 'vehicle_not_found' });
      const sedan = this.bodyIsSedan(vehicle.body_type as string | undefined);

      const rates = rows(await tx.execute(sql`select from_city_id, to_city_id, price_sedan_minor, price_suv_minor, price_assessment_roundtrip_minor from transport_rates where tenant_id = ${input.providerTenantId} and active`));
      const net = this.priceRoute(resolved, rates, sedan, input.isAssessmentTrip ?? false);
      if (net == null) throw new BadRequestException({ error: 'provider_cannot_serve_route' });
      const vat = vatMinor(net);
      const fee = rows(await tx.execute(sql`select fixed_minor, percent_bp from platform_fees where service = 'transport' and effective_from <= now() order by effective_from desc limit 1`))[0];
      const platformFee = fee ? Number(fee.fixed_minor ?? 0) + Math.floor((net * Number(fee.percent_bp ?? 0)) / 10_000) : 0;

      // customer context: company (tenant) vs individual
      const service = input.isAssessmentTrip ? 'assessment' : 'transport';
      const customerKind = ctx.tenantId ? 'company' : 'individual';
      const order = rows(
        await tx.execute(sql`
          insert into orders (service, source, customer_kind, client_tenant_id, customer_user_id, provider_tenant_id, vehicle_id,
                              status, payment_mode, price_minor, vat_minor, total_minor, platform_fee_minor, platform_fee_vat_minor,
                              scheduled_at, created_by)
          values (${service}::service_kind, 'web', ${customerKind}::customer_kind, ${ctx.tenantId ?? null}, ${ctx.tenantId ? null : ctx.userId}, ${input.providerTenantId}, ${String(vehicle.id)},
                  'pending_provider', 'escrow', ${net}, ${vat}, ${net + vat}, ${platformFee}, ${vatMinor(platformFee)},
                  ${input.windowStart ?? null}, ${ctx.userId})
          returning id, code`),
      )[0]!;
      const oid = String(order.id);

      await tx.execute(sql`
        insert into transport_orders (order_id, vehicle_condition, window_start, window_end, is_assessment_trip, insurance_addon, notes)
        values (${oid}, ${input.vehicleCondition ?? 'runs'}, ${input.windowStart ?? null}, ${input.windowEnd ?? null}, ${input.isAssessmentTrip ?? false}, ${input.insuranceAddon ?? false}, ${input.notes ?? null})`);

      for (let i = 0; i < resolved.length; i++) {
        const s = resolved[i]!;
        await tx.execute(sql`
          insert into transport_stops (order_id, seq, role, kind, location_id, address, lat, lng, contact_name, otp_required)
          values (${oid}, ${i + 1}, ${s.role}, ${s.kind === 'map' ? 'map' : s.kind}, ${s.locationId ?? null}, ${s.address ?? null}, ${s.lat}, ${s.lng}, ${s.contactName ?? null}, ${s.otpRequired ?? (s.kind === 'warehouse')})`);
      }

      await tx.execute(sql`
        insert into order_offers (order_id, provider_tenant_id, price_minor, eta_minutes, status, expires_at)
        values (${oid}, ${input.providerTenantId}, ${net}, 120, 'offered', now() + interval '15 minutes')`);

      await tx.execute(sql`insert into order_status_history (order_id, from_status, to_status, actor_user_id, note) values (${oid}, 'draft', 'pending_provider', ${ctx.userId}, 'order placed')`);
      await tx.execute(sql`
        insert into vehicle_events (vehicle_id, type, ref_type, ref_id, ref_code, actor_user_id, data)
        values (${String(vehicle.id)}, 'order.created', 'order', ${oid}, ${String(order.code)}, ${ctx.userId}, '{}'::jsonb)`);
      await this.notifications.emit(tx, ctx.userId!, 'order.placed', 'استلمنا طلبك', `طلبك ${String(order.code)} في انتظار قبول المزوّد.`, `/orders/${String(order.code)}`, String(order.code));

      return { id: oid, code: String(order.code), total: net + vat };
    });

    await this.audit.record({ category: 'orders', action: 'order.create', objectType: 'order', objectRef: result.code, result: 'ok', tenantId: ctx.tenantId ?? undefined });
    return { code: result.code, totalMinor: result.total, status: 'pending_provider' };
  }
}
