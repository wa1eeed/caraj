import { BadRequestException, Injectable } from '@nestjs/common';
import { sql } from '@caraj/db';
import { DatabaseService } from '../database/database.service';
import { AuditService } from '../tenancy/audit.service';

type Row = Record<string, unknown>;
const rows = (r: unknown): Row[] => r as Row[];

const AUDIENCE = { prov: 'provider', co: 'company', ind: 'individual' } as const;
const SERVICE = { t: 'transport', s: 'storage', a: 'auction', o: 'ownership' } as const;

export interface QuoteRequestInput {
  audience: keyof typeof AUDIENCE | 'provider' | 'company' | 'individual';
  contactName: string;
  orgName?: string;
  crNumber?: string;
  phone: string;
  email?: string;
  services?: (keyof typeof SERVICE)[];
  planInterest?: string;
  volume?: string;
  cities?: string;
  notes?: string;
  consentPrivacy?: boolean;
}

/** Marketing quote requests (QT sales leads, wf-29). The public site creates them;
 *  platform sales staff read and work them. No public prices anywhere. */
@Injectable()
export class LeadsService {
  constructor(
    private readonly db: DatabaseService,
    private readonly audit: AuditService,
  ) {}

  /** Create a QT lead from the public MarketingPricing form. */
  async createQuoteRequest(input: QuoteRequestInput): Promise<Row> {
    if (!input.contactName?.trim()) throw new BadRequestException({ error: 'contact_name_required' });
    if (!input.phone?.trim()) throw new BadRequestException({ error: 'phone_required' });
    if (input.consentPrivacy === false) throw new BadRequestException({ error: 'privacy_consent_required' });
    const audience = (AUDIENCE as Record<string, string>)[input.audience] ?? input.audience;
    if (!['provider', 'company', 'individual'].includes(audience)) throw new BadRequestException({ error: 'invalid_audience' });
    const services = (input.services ?? []).map((s) => (SERVICE as Record<string, string>)[s] ?? s).filter((s) => ['transport', 'storage', 'auction', 'ownership'].includes(s));

    const result = await this.db.worker(async (tx) => {
      const r = rows(await tx.execute(sql`
        insert into quote_requests (audience, contact_name, org_name, cr_number, phone, email, services, plan_interest, volume, cities, notes, consent_privacy)
        values (${audience}, ${input.contactName.trim()}, ${input.orgName ?? null}, ${input.crNumber ?? null}, ${input.phone.trim()}, ${input.email ?? null},
                ${sql`array[${sql.join(services.map((s) => sql`${s}::service_kind`), sql`, `)}]::service_kind[]`},
                ${input.planInterest ?? null}, ${input.volume ?? null}, ${input.cities ?? null}, ${input.notes ?? null}, true)
        returning code`))[0]!;
      return { code: String(r.code) };
    });
    await this.audit.record({ category: 'data_export', action: 'quote_request.create', objectType: 'quote_request', objectRef: result.code, result: 'ok' });
    return { code: result.code, status: 'new' };
  }

  /** Platform sales list (AdminBilling leads / sales pipeline). */
  list(): Promise<Row[]> {
    return this.db.admin((tx) =>
      tx.execute(sql`select code, audience, contact_name, org_name, phone, email, services, plan_interest, volume, cities, status, created_at from quote_requests order by created_at desc`).then(rows),
    );
  }
}
