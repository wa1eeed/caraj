import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { sql, type Transaction } from '@caraj/db';
import { DatabaseService } from '../database/database.service';
import { currentCtx } from '../database/context';
import { AuditService } from '../tenancy/audit.service';
import { NotificationService } from '../notifications/notification.service';
import { SaleService } from './sale.service';

type Row = Record<string, unknown>;
const rows = (r: unknown): Row[] => r as Row[];

/** Live auction console (wf-10 operation / AuctionLive). The house watches its live
 *  lots, closes a lot early, extends the close time (manual anti-snipe), or retracts a
 *  suspicious bid. (Real-time push is deferred; the screen reads + refreshes.) */
@Injectable()
export class LiveConsoleService {
  constructor(
    private readonly db: DatabaseService,
    private readonly audit: AuditService,
    private readonly notifications: NotificationService,
    private readonly sales: SaleService,
  ) {}

  private tenant(): string {
    const t = currentCtx().tenantId;
    if (!t) throw new ForbiddenException({ error: 'no_provider_context' });
    return t;
  }

  /** Live board: the house's live lots with the current bid, reserve status and close time. */
  async board(): Promise<Row> {
    const t = this.tenant();
    return this.db.worker(async (tx) => {
      const lots = rows(await tx.execute(sql`
        select l.code, l.lot_no, l.current_bid_minor, l.reserve_minor, l.start_minor, l.bid_count, l.closes_at, l.status,
               v.make_text, v.year,
               (l.reserve_minor is null or coalesce(l.current_bid_minor,0) >= l.reserve_minor) as reserve_met
        from listings l join vehicles v on v.id = l.vehicle_id
        where l.tenant_id = ${t} and l.status = 'live' order by l.closes_at nulls last, l.lot_no`));
      const sumSales = Number(rows(await tx.execute(sql`
        select coalesce(sum(s.hammer_minor),0) as s from sales s join listings l on l.id = s.listing_id where l.tenant_id = ${t}`))[0]?.s ?? 0);
      const closedToday = Number(rows(await tx.execute(sql`select count(*) as n from listings where tenant_id = ${t} and status in ('sold','below_reserve','withdrawn')`))[0]?.n ?? 0);
      return {
        lots,
        kpis: { live: lots.length, overReserve: lots.filter((l) => l.reserve_met).length, closed: closedToday, salesMinor: sumSales },
      };
    });
  }

  /** The bid feed for a lot (newest first) with bidder name, kind and channel. */
  lotBids(lotCode: string): Promise<Row[]> {
    const t = this.tenant();
    return this.db.worker((tx) =>
      tx.execute(sql`
        select bd.id, bd.amount_minor, bd.at, bd.counted, bd.needs_approval, bd.retracted_at,
               coalesce(u.name, ct.name) as bidder_name,
               case when bp.bidder_tenant_id is not null then 'company' else 'individual' end as bidder_kind
        from bids bd
        join listings l on l.id = bd.listing_id and l.tenant_id = ${t}
        join bidder_profiles bp on bp.id = bd.bidder_id
        left join users u on u.id = bp.user_id
        left join tenants ct on ct.id = bp.bidder_tenant_id
        where l.code = ${lotCode}
        order by bd.at desc limit 50`).then(rows),
    );
  }

  private async loadLiveLot(tx: Transaction, lotCode: string): Promise<Row> {
    const t = this.tenant();
    const l = rows(await tx.execute(sql`select id, code, status, closes_at from listings where code = ${lotCode} and tenant_id = ${t} limit 1`))[0];
    if (!l) throw new NotFoundException({ error: 'lot_not_found' });
    return l;
  }

  /** Close one lot early (settles via SaleService). */
  async closeLot(lotCode: string): Promise<Row> {
    const t = this.tenant();
    await this.db.worker((tx) => this.loadLiveLot(tx, lotCode));
    const outcome = await this.sales.closeLot(lotCode);
    await this.audit.record({ category: 'orders', action: 'live.close_lot', objectType: 'listing', objectRef: lotCode, result: 'ok', tenantId: t });
    return outcome;
  }

  /** Extend a lot's close time (manual anti-snipe). */
  async extend(lotCode: string, seconds = 120): Promise<Row> {
    const t = this.tenant();
    const result = await this.db.worker(async (tx) => {
      const l = await this.loadLiveLot(tx, lotCode);
      if (l.status !== 'live') throw new BadRequestException({ error: 'lot_not_live', status: l.status });
      const r = rows(await tx.execute(sql`update listings set closes_at = greatest(coalesce(closes_at, now()), now()) + (${seconds} || ' seconds')::interval, updated_at = now() where id = ${String(l.id)} returning closes_at`))[0]!;
      return { closesAt: String(r.closes_at) };
    });
    await this.audit.record({ category: 'orders', action: 'live.extend', objectType: 'listing', objectRef: lotCode, result: 'ok', details: `+${seconds}s`, tenantId: t });
    return { lotCode, closesAt: result.closesAt, extendedBySec: seconds };
  }

  /** Retract a suspicious bid; recompute the lot's leading bid. */
  async retractBid(bidId: string, reason: string): Promise<Row> {
    const t = this.tenant();
    if (!reason?.trim()) throw new BadRequestException({ error: 'reason_required' });
    const result = await this.db.worker(async (tx) => {
      const bd = rows(await tx.execute(sql`
        select bd.id, bd.listing_id, bd.counted, bd.retracted_at, l.code as lot_code
        from bids bd join listings l on l.id = bd.listing_id and l.tenant_id = ${t}
        where bd.id = ${bidId} limit 1`))[0];
      if (!bd) throw new NotFoundException({ error: 'bid_not_found' });
      if (bd.retracted_at) throw new BadRequestException({ error: 'already_retracted' });
      await tx.execute(sql`update bids set retracted_at = now(), counted = false where id = ${bidId}`);
      const top = Number(rows(await tx.execute(sql`select coalesce(max(amount_minor),0) as m from bids where listing_id = ${String(bd.listing_id)} and counted and retracted_at is null`))[0]?.m ?? 0);
      await tx.execute(sql`update listings set current_bid_minor = nullif(${top}, 0) where id = ${String(bd.listing_id)}`);
      return { lotCode: String(bd.lot_code), newTopMinor: top };
    });
    await this.audit.record({ category: 'orders', action: 'live.retract_bid', objectType: 'bid', objectRef: bidId, result: 'ok', reason, tenantId: t });
    return { bidId, lotCode: result.lotCode, newTopMinor: result.newTopMinor };
  }
}
