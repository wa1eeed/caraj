import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { sql } from '@caraj/db';
import { DatabaseService } from '../database/database.service';
import { currentCtx } from '../database/context';
import { AuditService } from '../tenancy/audit.service';
import { LedgerService, type Posting } from './ledger.service';
import { NotificationService } from '../notifications/notification.service';

type Row = Record<string, unknown>;
const rows = (r: unknown): Row[] => r as Row[];

export interface OpenClaimInput {
  type: 'damage' | 'delay' | 'loss' | 'other';
  description: string;
  zones?: string[];
  requestedMinor: number;
}

/** Claims (CL, wf-16/23). Opening a claim holds the requested amount from the
 *  provider's payable (claims_hold); the decision compensates the customer
 *  (→ wallet) or releases the hold back to the provider. */
@Injectable()
export class ClaimService {
  constructor(
    private readonly db: DatabaseService,
    private readonly ledger: LedgerService,
    private readonly audit: AuditService,
    private readonly notifications: NotificationService,
  ) {}

  /** Open a claim within 48h of delivery and hold the amount from provider payable. */
  async open(orderCode: string, input: OpenClaimInput): Promise<Row> {
    const ctx = currentCtx();
    if (!ctx.userId) throw new ForbiddenException({ error: 'no_session' });
    if (!input.description?.trim()) throw new BadRequestException({ error: 'description_required' });
    if (input.requestedMinor <= 0) throw new BadRequestException({ error: 'amount_positive' });
    const result = await this.db.worker(async (tx) => {
      const order = rows(await tx.execute(sql`select id, code, provider_tenant_id, customer_user_id, client_tenant_id, completed_at from orders where code = ${orderCode} limit 1`))[0];
      if (!order) throw new NotFoundException({ error: 'order_not_found' });

      // hold the amount from provider payable → claims_hold (DB trigger enforces the 48h window)
      const hold = await this.ledger.post(tx, {
        kind: 'claim.hold',
        refType: 'order',
        refId: String(order.id),
        refCode: String(order.code),
        postings: [
          { account: { ownerType: 'tenant', ownerId: String(order.provider_tenant_id), kind: 'payable' }, debitMinor: input.requestedMinor },
          { account: { ownerType: 'platform', kind: 'claims_hold' }, creditMinor: input.requestedMinor },
        ],
      });
      const claim = rows(
        await tx.execute(sql`
          insert into claims (order_id, claimant_user_id, claimant_tenant_id, provider_tenant_id, type, description, zones, requested_minor, hold_transaction_id, status, deadline_at)
          values (${String(order.id)}, ${ctx.tenantId ? null : ctx.userId}, ${ctx.tenantId ?? null}, ${String(order.provider_tenant_id)}, ${input.type}, ${input.description}, array(select jsonb_array_elements_text(${JSON.stringify(input.zones ?? [])}::jsonb)), ${input.requestedMinor}, ${hold.transactionId}, 'awaiting_provider', now() + interval '3 days')
          returning id, code`),
      )[0]!;
      return { code: String(claim.code), providerId: String(order.provider_tenant_id) };
    });
    await this.audit.record({ category: 'claims', action: 'claim.open', objectType: 'claim', objectRef: result.code, result: 'ok', tenantId: ctx.tenantId ?? undefined });
    return { code: result.code, status: 'awaiting_provider' };
  }

  /** List claims for the viewer (claimant / provider / admin via adminList). */
  claims(): Promise<Row[]> {
    const ctx = currentCtx();
    const filter = ctx.tenantId
      ? sql`(c.provider_tenant_id = app.current_tenant() or c.claimant_tenant_id = app.current_tenant())`
      : sql`c.claimant_user_id = app.current_user_id()`;
    return this.db.app((tx) =>
      tx
        .execute(sql`
          select c.code, c.type, c.description, c.requested_minor, c.status, c.provider_response, c.opened_at, c.deadline_at,
                 o.code as order_code, coalesce(v.make_text, b.name_ar) as make, m.name_ar as model, v.year
          from claims c join orders o on o.id = c.order_id join vehicles v on v.id = o.vehicle_id
          left join trims t on t.id = v.trim_id left join models m on m.id = t.model_id left join brands b on b.id = m.brand_id
          where ${filter} order by c.opened_at desc`)
        .then(rows),
    );
  }

  /** All claims across tenants (AdminClaims). */
  adminClaims(): Promise<Row[]> {
    return this.db.admin((tx) =>
      tx
        .execute(sql`
          select c.code, c.type, c.description, c.requested_minor, c.status, c.provider_response, c.opened_at, c.deadline_at, c.closed_at, c.zones,
                 o.code as order_code, coalesce(v.make_text, b.name_ar) as make, m.name_ar as model, v.year,
                 coalesce(ct.name, cu.name) as claimant_name, pt.name as provider_name
          from claims c join orders o on o.id = c.order_id join vehicles v on v.id = o.vehicle_id
          left join trims t on t.id = v.trim_id left join models m on m.id = t.model_id left join brands b on b.id = m.brand_id
          left join tenants ct on ct.id = c.claimant_tenant_id
          left join users cu on cu.id = c.claimant_user_id
          left join tenants pt on pt.id = c.provider_tenant_id
          order by (c.closed_at is null) desc, c.opened_at desc`)
        .then(rows),
    );
  }

  /** Provider responds to a claim (accept_full / offer_split / reject). */
  async respond(claimCode: string, response: 'accept_full' | 'offer_split' | 'reject'): Promise<Row> {
    const ctx = currentCtx();
    await this.db.worker((tx) =>
      tx.execute(sql`update claims set provider_response = ${response}, provider_responded_at = now(), status = 'awaiting_decision' where code = ${claimCode} and provider_tenant_id = ${ctx.tenantId ?? null}`),
    );
    await this.audit.record({ category: 'claims', action: 'claim.respond', objectType: 'claim', objectRef: claimCode, result: 'ok', reason: response, tenantId: ctx.tenantId ?? undefined });
    return { code: claimCode, status: 'awaiting_decision' };
  }

  /** Decide a claim (level 1, or level 2 appeal). Compensate → customer wallet;
   *  the remainder of the hold is released back to the provider payable. */
  async decide(claimCode: string, level: 1 | 2, outcome: 'provider_full' | 'split' | 'reject' | 'uphold' | 'revise', compensateMinor: number, reasoning: string): Promise<Row> {
    const ctx = currentCtx();
    if (!reasoning?.trim()) throw new BadRequestException({ error: 'reasoning_required' });
    const result = await this.db.worker(async (tx) => {
      const c = rows(await tx.execute(sql`select id, code, order_id, provider_tenant_id, claimant_user_id, claimant_tenant_id, requested_minor, status from claims where code = ${claimCode} limit 1`))[0];
      if (!c) throw new NotFoundException({ error: 'claim_not_found' });
      const requested = Number(c.requested_minor);
      const compensate = Math.max(0, Math.min(compensateMinor, requested));
      const release = requested - compensate;

      // move the hold: compensate → claimant (individual wallet / company refund payable); release → provider payable
      const postings: Posting[] = [{ account: { ownerType: 'platform', kind: 'claims_hold' }, debitMinor: requested }];
      if (compensate > 0) {
        if (c.claimant_user_id) postings.push({ account: { ownerType: 'user', ownerId: String(c.claimant_user_id), kind: 'wallet' }, creditMinor: compensate });
        else postings.push({ account: { ownerType: 'tenant', ownerId: String(c.claimant_tenant_id), kind: 'refunds_payable' }, creditMinor: compensate });
      }
      if (release > 0) postings.push({ account: { ownerType: 'tenant', ownerId: String(c.provider_tenant_id), kind: 'payable' }, creditMinor: release });
      if (compensate > 0 || release > 0) {
        await this.ledger.post(tx, { kind: 'claim.compensate', idempotencyKey: `claim.settle:${c.code}:${level}`, refType: 'claim', refId: String(c.id), refCode: String(c.code), postings });
      }

      await tx.execute(sql`
        insert into claim_decisions (claim_id, level, decided_by, outcome, amount_minor, reasoning, destination, appeal_until, customer_action)
        values (${String(c.id)}, ${level}, ${ctx.userId ?? null}, ${outcome}, ${compensate}, ${reasoning}, ${compensate > 0 ? 'wallet' : null}, ${level === 1 ? sql`now() + interval '7 days'` : sql`null`}, null)`);
      const status = level === 2 ? 'closed' : 'decided';
      await tx.execute(sql`update claims set status = ${status}::claim_status, closed_at = ${level === 2 ? sql`now()` : sql`null`} where id = ${String(c.id)}`);
      if (c.claimant_user_id) {
        const body = compensate > 0 ? `اعتُمد تعويض ${(compensate / 100).toLocaleString('en-US')} ر.س لمطالبتك ${String(c.code)}.` : `صدر قرار بشأن مطالبتك ${String(c.code)}.`;
        await this.notifications.emit(tx, String(c.claimant_user_id), 'claim.update', 'تحديث على مطالبتك', body, `/c/claims/${String(c.code)}`, String(c.code));
      }
      return { code: String(c.code), compensate };
    });
    await this.audit.record({ category: 'claims', action: `claim.decide.l${level}`, objectType: 'claim', objectRef: result.code, result: 'ok', reason: reasoning });
    return { code: result.code, compensatedMinor: result.compensate, status: level === 2 ? 'closed' : 'decided' };
  }
}
