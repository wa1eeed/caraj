import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { sql, type Transaction } from '@caraj/db';
import { DatabaseService } from '../database/database.service';
import { currentCtx } from '../database/context';
import { AuditService } from '../tenancy/audit.service';
import { NotificationService } from '../notifications/notification.service';

type Row = Record<string, unknown>;
const rows = (r: unknown): Row[] => r as Row[];

const COMPANY_BID_APPROVAL_THRESHOLD_MINOR = 10_000_000; // 100,000 SAR (wf-11; configurable)
const INCREMENT_MINOR = 50_000; // 500 SAR

const LISTING_SELECT = sql`
  select l.code, l.lot_no, l.source, l.start_minor, l.increment_minor, l.current_bid_minor, l.bid_count, l.status, l.closes_at, l.viewing_hours,
         coalesce(v.make_text, b.name_ar) as make, m.name_ar as model, v.year, v.plate_letters, v.plate_digits, v.plate_type, v.odometer_km, v.color,
         l.inspection, ae.title as event_title, ae.id as event_id, ae.status as event_status, ae.ends_at
  from listings l
  join vehicles v on v.id = l.vehicle_id
  left join trims t on t.id = v.trim_id left join models m on m.id = t.model_id left join brands b on b.id = m.brand_id
  left join auction_events ae on ae.id = l.event_id`;

/** Auctions (wf-09/10/11/12). Lots, bidding (deposit × 50 cap, company CFO approval),
 *  and the live listing state. Reads run as the system (auctions are public to bidders);
 *  bidding resolves the signed-in bidder. */
@Injectable()
export class AuctionService {
  constructor(
    private readonly db: DatabaseService,
    private readonly audit: AuditService,
    private readonly notifications: NotificationService,
  ) {}

  /** Live/scheduled events with lot counts (Auctions / AppAuctions). */
  events(): Promise<Row[]> {
    return this.db.worker((tx) =>
      tx
        .execute(sql`
          select ae.id as code, ae.title, ae.format, ae.visibility, ae.status, ae.starts_at, ae.ends_at,
                 (select count(*) from listings l where l.event_id = ae.id and l.status in ('published','live','sold')) as lots,
                 t.name as house
          from auction_events ae join tenants t on t.id = ae.tenant_id
          where ae.status in ('scheduled','live','closed') order by ae.starts_at desc`)
        .then(rows),
    );
  }

  /** Lots in an event, or all open lots (AppAuctions grid). */
  lots(eventCode?: string): Promise<Row[]> {
    return this.db.worker((tx) => {
      const filter = eventCode ? sql`where ae.id = ${eventCode} and l.status in ('published','live','sold')` : sql`where l.status in ('published','live')`;
      return tx.execute(sql`${LISTING_SELECT} ${filter} order by l.closes_at nulls last, l.lot_no`).then(rows);
    });
  }

  async lot(code: string): Promise<Row> {
    return this.db.worker(async (tx) => {
      const l = rows(await tx.execute(sql`${LISTING_SELECT} where l.code = ${code} limit 1`))[0];
      if (!l) throw new NotFoundException({ error: 'lot_not_found' });
      const recent = rows(await tx.execute(sql`select amount_minor, at from bids bd join listings ll on ll.id = bd.listing_id where ll.code = ${code} and bd.retracted_at is null and bd.counted order by bd.amount_minor desc limit 8`));
      return { ...l, bids: recent };
    });
  }

  /** The signed-in user's active bidder profile + held deposit (cap = deposit × 50). */
  private async bidderFor(tx: Transaction): Promise<{ bidderId: string; capMinor: number; isCompany: boolean }> {
    const ctx = currentCtx();
    if (!ctx.userId) throw new ForbiddenException({ error: 'no_session' });
    const bp = rows(
      await tx.execute(sql`
        select bp.id, bp.status, bp.bidder_tenant_id,
               coalesce((select sum(d.amount_minor) from deposits d where d.bidder_id = bp.id and d.status = 'held'), 0) as deposit
        from bidder_profiles bp
        where ${ctx.tenantId ? sql`bp.bidder_tenant_id = ${ctx.tenantId}` : sql`bp.user_id = ${ctx.userId}`} limit 1`),
    )[0];
    if (!bp) throw new BadRequestException({ error: 'not_a_registered_bidder' });
    if (bp.status !== 'active') throw new BadRequestException({ error: 'bidder_not_active', status: bp.status });
    return { bidderId: String(bp.id), capMinor: Number(bp.deposit) * 50, isCompany: !!bp.bidder_tenant_id };
  }

  /** Place a bid (wf-11). Enforces increment, deposit×50 cap, and company approval. */
  async bid(lotCode: string, amountMinor: number): Promise<Row> {
    const ctx = currentCtx();
    const result = await this.db.worker(async (tx) => {
      const lot = rows(await tx.execute(sql`select id, code, status, current_bid_minor, start_minor, increment_minor from listings where code = ${lotCode} limit 1`))[0];
      if (!lot) throw new NotFoundException({ error: 'lot_not_found' });
      if (lot.status !== 'live') throw new BadRequestException({ error: 'lot_not_live', status: lot.status });
      const { bidderId, capMinor, isCompany } = await this.bidderFor(tx);

      const floor = Number(lot.current_bid_minor ?? lot.start_minor);
      const minNext = (lot.current_bid_minor == null ? Number(lot.start_minor) : floor + Number(lot.increment_minor ?? INCREMENT_MINOR));
      if (amountMinor < minNext) throw new BadRequestException({ error: 'bid_too_low', minNextMinor: minNext });
      if (amountMinor > capMinor) throw new BadRequestException({ error: 'exceeds_cap', capMinor });

      const needsApproval = isCompany && amountMinor > COMPANY_BID_APPROVAL_THRESHOLD_MINOR;
      await tx.execute(sql`
        insert into bids (listing_id, bidder_id, placed_by, amount_minor, needs_approval, counted)
        values (${String(lot.id)}, ${bidderId}, ${ctx.userId}, ${amountMinor}, ${needsApproval}, ${!needsApproval})`);
      if (!needsApproval) {
        // notify the prior leader they were outbid, before overwriting the current bid
        const prior = rows(await tx.execute(sql`
          select bp.user_id from bids bd join bidder_profiles bp on bp.id = bd.bidder_id
          where bd.listing_id = ${String(lot.id)} and bd.counted and bd.retracted_at is null and bp.id <> ${bidderId}
          order by bd.amount_minor desc limit 1`))[0];
        if (prior?.user_id) await this.notifications.emit(tx, String(prior.user_id), 'auction.outbid', 'تمّت المزايدة عليك', `ارتفعت أعلى مزايدة على اللوت ${String(lot.code)}.`, `/auctions/${String(lot.code)}`, String(lot.code));
        await tx.execute(sql`update listings set current_bid_minor = ${amountMinor}, bid_count = bid_count + 1 where id = ${String(lot.id)}`);
      }
      return { code: String(lot.code), amountMinor, needsApproval };
    });
    await this.audit.record({ category: 'orders', action: 'bid.place', objectType: 'listing', objectRef: lotCode, result: 'ok', details: `amount=${amountMinor}`, tenantId: ctx.tenantId ?? undefined });
    return { code: result.code, currentBidMinor: result.needsApproval ? undefined : result.amountMinor, needsApproval: result.needsApproval, status: result.needsApproval ? 'pending_approval' : 'leading' };
  }

  /** Company bids awaiting an approver's decision (wf-11, ClientAuctions → اعتمادات). */
  pendingApprovals(): Promise<Row[]> {
    const ctx = currentCtx();
    if (!ctx.tenantId) throw new ForbiddenException({ error: 'no_company_context' });
    return this.db.worker((tx) =>
      tx.execute(sql`
        select bd.id, bd.amount_minor, bd.at, l.code as lot_code, l.current_bid_minor, l.status as lot_status,
               v.make_text, v.year, u.name as placed_by_name
        from bids bd
        join bidder_profiles bp on bp.id = bd.bidder_id
        join listings l on l.id = bd.listing_id
        join vehicles v on v.id = l.vehicle_id
        left join users u on u.id = bd.placed_by
        where bp.bidder_tenant_id = ${ctx.tenantId} and bd.needs_approval and not bd.counted and bd.retracted_at is null
        order by bd.at desc`).then(rows),
    );
  }

  /** A company approver (CFO) approves or rejects a pending high-value bid. */
  async decideBid(bidId: string, approve: boolean, note?: string): Promise<Row> {
    const ctx = currentCtx();
    if (!ctx.tenantId) throw new ForbiddenException({ error: 'no_company_context' });
    if (!approve && !note?.trim()) throw new BadRequestException({ error: 'reason_required' });
    const result = await this.db.worker(async (tx) => {
      const bd = rows(await tx.execute(sql`
        select bd.id, bd.listing_id, bd.bidder_id, bd.amount_minor, bd.counted, bd.needs_approval, bd.retracted_at,
               bp.bidder_tenant_id, l.code as lot_code, l.status as lot_status, l.increment_minor, l.current_bid_minor, l.start_minor
        from bids bd join bidder_profiles bp on bp.id = bd.bidder_id join listings l on l.id = bd.listing_id
        where bd.id = ${bidId} limit 1`))[0];
      if (!bd) throw new NotFoundException({ error: 'bid_not_found' });
      if (String(bd.bidder_tenant_id) !== ctx.tenantId) throw new ForbiddenException({ error: 'not_your_company_bid' });
      if (!bd.needs_approval || bd.counted || bd.retracted_at) throw new BadRequestException({ error: 'not_pending' });
      if (!approve) {
        await tx.execute(sql`update bids set retracted_at = now() where id = ${bidId}`);
        return { lotCode: String(bd.lot_code), decision: 'rejected' };
      }
      // approve → count it; if the lot is still live and this is now the top counted bid, it leads
      await tx.execute(sql`update bids set counted = true where id = ${bidId}`);
      if (bd.lot_status === 'live') {
        const top = Number(rows(await tx.execute(sql`select max(amount_minor) as m from bids where listing_id = ${String(bd.listing_id)} and counted and retracted_at is null`))[0]?.m ?? 0);
        const prior = rows(await tx.execute(sql`
          select bp.user_id from bids bd2 join bidder_profiles bp on bp.id = bd2.bidder_id
          where bd2.listing_id = ${String(bd.listing_id)} and bd2.counted and bd2.retracted_at is null and bp.id <> ${String(bd.bidder_id)}
          order by bd2.amount_minor desc limit 1`))[0];
        await tx.execute(sql`update listings set current_bid_minor = ${top}, bid_count = bid_count + 1 where id = ${String(bd.listing_id)}`);
        if (Number(bd.amount_minor) >= top && prior?.user_id) await this.notifications.emit(tx, String(prior.user_id), 'auction.outbid', 'تمّت المزايدة عليك', `ارتفعت أعلى مزايدة على اللوت ${String(bd.lot_code)}.`, `/auctions/${String(bd.lot_code)}`, String(bd.lot_code));
      }
      return { lotCode: String(bd.lot_code), decision: 'approved', amountMinor: Number(bd.amount_minor) };
    });
    await this.audit.record({ category: 'orders', action: approve ? 'bid.approve' : 'bid.reject', objectType: 'bid', objectRef: bidId, result: 'ok', reason: note, tenantId: ctx.tenantId });
    return { bidId, ...result };
  }

  /** The signed-in bidder's lots: leading / outbid / won (AppMyAuctions). */
  myAuctions(): Promise<Row[]> {
    const ctx = currentCtx();
    return this.db.worker((tx) =>
      tx
        .execute(sql`
          select distinct on (l.code) l.code, coalesce(v.make_text, b.name_ar) as make, m.name_ar as model, v.year,
                 l.current_bid_minor, l.status, l.closes_at,
                 (select max(bd.amount_minor) from bids bd join bidder_profiles bp on bp.id = bd.bidder_id
                    where bd.listing_id = l.id and bd.counted and bd.retracted_at is null
                      and ${ctx.tenantId ? sql`bp.bidder_tenant_id = ${ctx.tenantId}` : sql`bp.user_id = ${ctx.userId}`}) as my_max
          from listings l
          join bids bd on bd.listing_id = l.id
          join bidder_profiles bp on bp.id = bd.bidder_id
          join vehicles v on v.id = l.vehicle_id
          left join trims t on t.id = v.trim_id left join models m on m.id = t.model_id left join brands b on b.id = m.brand_id
          where ${ctx.tenantId ? sql`bp.bidder_tenant_id = ${ctx.tenantId}` : sql`bp.user_id = ${ctx.userId}`}
          order by l.code, l.closes_at`)
        .then(rows),
    );
  }
}
