import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { sql } from '@caraj/db';
import { DatabaseService } from '../database/database.service';
import { AuditService } from '../tenancy/audit.service';
import { NotificationService } from '../notifications/notification.service';

type Row = Record<string, unknown>;
const rows = (r: unknown): Row[] => r as Row[];

/** Platform oversight of every provider's auction activity (AdminAuctions → رقابة المزادات).
 *  Cross-tenant: runs as db.admin (BYPASSRLS). The platform can watch all events, suspend a
 *  running event with a written reason (wf-10, «بسبب مكتوب»), reactivate it, and see the auction
 *  defaults/disputes (forfeited sales + retracted bids) that need its attention. */
@Injectable()
export class AuctionOversightService {
  constructor(
    private readonly db: DatabaseService,
    private readonly audit: AuditService,
    private readonly notifications: NotificationService,
  ) {}

  /** The five KPI tiles across all auction providers. */
  async kpis(): Promise<Row> {
    return this.db.admin(async (tx) => {
      const providers = Number(rows(await tx.execute(sql`
        select count(*) as n from module_activations where module = 'auction'::module_key and state = 'on'::module_state`))[0]?.n ?? 0);
      const pending = Number(rows(await tx.execute(sql`
        select count(*) as n from module_activation_requests where module = 'auction'::module_key and status in ('submitted','changes_requested')`))[0]?.n ?? 0);
      const liveEvents = Number(rows(await tx.execute(sql`select count(*) as n from auction_events where status = 'live'`))[0]?.n ?? 0);
      const liveLots = Number(rows(await tx.execute(sql`select count(*) as n from listings where status = 'live'`))[0]?.n ?? 0);
      const depositsHeld = Number(rows(await tx.execute(sql`select coalesce(sum(amount_minor),0) as s from deposits where status = 'held'`))[0]?.s ?? 0);
      const month = rows(await tx.execute(sql`
        select coalesce(sum(s.hammer_minor),0) as gmv, count(*) as n from sales s
        where s.created_at >= date_trunc('month', now())`))[0];
      const defaults = Number(rows(await tx.execute(sql`
        select count(*) as n from sales where stage = 'defaulted' or (stage = 'payment' and due_at is not null and due_at < now())`))[0]?.n ?? 0);
      return {
        providers, pending, liveEvents, liveLots, depositsHeld,
        monthGmv: Number(month?.gmv ?? 0), monthSold: Number(month?.n ?? 0), defaults,
      };
    });
  }

  /** Every auction event with provider, visibility, lot/bidder counts, GMV and status. */
  async events(): Promise<Row[]> {
    return this.db.admin((tx) =>
      tx.execute(sql`
        select ae.id, ae.title, ae.visibility, ae.status, ae.starts_at, ae.ends_at, ae.suspended_reason,
               t.name as provider_name, t.code as provider_code,
               (select count(*) from listings l where l.event_id = ae.id) as lots,
               (select count(distinct b.bidder_id) from bids b join listings l on l.id = b.listing_id
                  where l.event_id = ae.id and b.counted and b.retracted_at is null) as bidders,
               (select coalesce(sum(s.hammer_minor),0) from sales s join listings l on l.id = s.listing_id
                  where l.event_id = ae.id) as gmv
        from auction_events ae join tenants t on t.id = ae.tenant_id
        where ae.status <> 'draft'
        order by case ae.status when 'live' then 0 when 'suspended' then 1 when 'scheduled' then 2 else 3 end,
                 ae.starts_at desc nulls last`).then(rows),
    );
  }

  /** Suspend a running event with a written reason (platform override). */
  async suspend(eventId: string, reason?: string): Promise<Row> {
    if (!reason?.trim()) throw new BadRequestException({ error: 'reason_required' });
    const result = await this.db.admin(async (tx) => {
      const ev = rows(await tx.execute(sql`
        select ae.id, ae.status, ae.tenant_id, ae.title, t.name as provider_name
        from auction_events ae join tenants t on t.id = ae.tenant_id where ae.id = ${eventId} limit 1`))[0];
      if (!ev) throw new NotFoundException({ error: 'event_not_found' });
      if (!['live', 'scheduled', 'paused'].includes(String(ev.status))) throw new BadRequestException({ error: 'not_suspendable', status: ev.status });
      await tx.execute(sql`update auction_events set status = 'suspended', suspended_reason = ${reason}, updated_at = now() where id = ${eventId}`);
      // Freeze its live lots (stop the clock) so no bids land while suspended.
      await tx.execute(sql`update listings set status = 'paused', updated_at = now() where event_id = ${eventId} and status = 'live'`);
      const member = rows(await tx.execute(sql`select user_id from memberships where tenant_id = ${String(ev.tenant_id)} order by created_at limit 1`))[0];
      if (member?.user_id) {
        await this.notifications.emit(tx, String(member.user_id), 'auction.suspended', 'أوقف المشرف فعاليتك', `${String(ev.title)}: ${reason}`, '/p/auctions/events');
      }
      return { tenantId: String(ev.tenant_id), provider: String(ev.provider_name), title: String(ev.title) };
    });
    await this.audit.record({ category: 'orders', action: 'auction.event.suspend', objectType: 'auction_event', objectRef: eventId, result: 'ok', reason, tenantId: result.tenantId });
    return { eventId, status: 'suspended', provider: result.provider };
  }

  /** Reactivate a suspended event. It returns to 'scheduled' if it hasn't started yet,
   *  otherwise to 'live' (and its frozen lots resume). */
  async reactivate(eventId: string, reason?: string): Promise<Row> {
    const result = await this.db.admin(async (tx) => {
      const ev = rows(await tx.execute(sql`select id, status, tenant_id, title, starts_at from auction_events where id = ${eventId} limit 1`))[0];
      if (!ev) throw new NotFoundException({ error: 'event_not_found' });
      if (String(ev.status) !== 'suspended') throw new BadRequestException({ error: 'not_suspended', status: ev.status });
      const next = ev.starts_at && new Date(String(ev.starts_at)).getTime() > Date.now() ? 'scheduled' : 'live';
      await tx.execute(sql`update auction_events set status = ${next}, suspended_reason = null, updated_at = now() where id = ${eventId}`);
      if (next === 'live') await tx.execute(sql`update listings set status = 'live', updated_at = now() where event_id = ${eventId} and status = 'paused'`);
      const member = rows(await tx.execute(sql`select user_id from memberships where tenant_id = ${String(ev.tenant_id)} order by created_at limit 1`))[0];
      if (member?.user_id) {
        await this.notifications.emit(tx, String(member.user_id), 'auction.reactivated', 'أُعيد تفعيل فعاليتك', String(ev.title), '/p/auctions/events');
      }
      return { tenantId: String(ev.tenant_id), next };
    });
    await this.audit.record({ category: 'orders', action: 'auction.event.reactivate', objectType: 'auction_event', objectRef: eventId, result: 'ok', reason, tenantId: result.tenantId });
    return { eventId, status: result.next };
  }

  /** Auction defaults & disputes that need the platform's eye: forfeited/overdue sales and
   *  retracted bids. (Buyer objections and seller-settlement-delay rows in the design have no
   *  backing table in v1 — see NOTES.md; this returns the two signals the schema records.) */
  async disputes(): Promise<Row[]> {
    return this.db.admin(async (tx) => {
      const defaults = rows(await tx.execute(sql`
        select l.code as lot, s.stage, s.hammer_minor, s.due_at,
               t.name as provider_name, coalesce(wu.name, wt.name) as winner_name,
               v.make_text, v.year, s.updated_at
        from sales s
        join listings l on l.id = s.listing_id
        join tenants t on t.id = l.tenant_id
        join vehicles v on v.id = l.vehicle_id
        left join bidder_profiles wbp on wbp.id = s.winner_bidder_id
        left join users wu on wu.id = wbp.user_id
        left join tenants wt on wt.id = wbp.bidder_tenant_id
        where s.stage = 'defaulted' or (s.stage = 'payment' and s.due_at is not null and s.due_at < now())`));
      const retracted = rows(await tx.execute(sql`
        select l.code as lot, b.amount_minor, b.retracted_at,
               t.name as provider_name, coalesce(bu.name, bt.name) as bidder_name,
               v.make_text, v.year
        from bids b
        join listings l on l.id = b.listing_id
        join tenants t on t.id = l.tenant_id
        join vehicles v on v.id = l.vehicle_id
        join bidder_profiles bp on bp.id = b.bidder_id
        left join users bu on bu.id = bp.user_id
        left join tenants bt on bt.id = bp.bidder_tenant_id
        where b.retracted_at is not null
        order by b.retracted_at desc limit 50`));
      const veh = (r: Row) => [r.make_text, r.year].filter(Boolean).join(' ');
      const money = (m: unknown) => Number(m ?? 0);
      return [
        ...defaults.map((r) => ({
          kind: 'default' as const,
          lot: String(r.lot), vehicle: veh(r), provider: String(r.provider_name), party: String(r.winner_name ?? '—'),
          detail: r.stage === 'defaulted'
            ? `مرّت مهلة السداد بلا دفع. صودر العربون وعُرضت على صاحب المزايدة الثانية (المبلغ ${money(r.hammer_minor) / 100} ر.س).`
            : `مهلة السداد (${r.due_at ? new Date(String(r.due_at)).toLocaleString('ar') : '—'}) مرّت ولم يُسدَّد بعد.`,
          at: r.updated_at ? String(r.updated_at) : null,
        })),
        ...retracted.map((r) => ({
          kind: 'retracted' as const,
          lot: String(r.lot), vehicle: veh(r), provider: String(r.provider_name), party: String(r.bidder_name ?? '—'),
          detail: `أُلغيت مزايدة بقيمة ${money(r.amount_minor) / 100} ر.س بسبب مكتوب (مزايدة مشبوهة/تراجع).`,
          at: r.retracted_at ? String(r.retracted_at) : null,
        })),
      ];
    });
  }
}
