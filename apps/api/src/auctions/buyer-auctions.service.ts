import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { sql } from '@caraj/db';
import { DatabaseService } from '../database/database.service';
import { currentCtx } from '../database/context';

type Row = Record<string, unknown>;
const rows = (r: unknown): Row[] => r as Row[];

/** Seller's net if a lot sells at its reserve: reserve − 2.5% seller commission − 15% VAT on it. */
function netAtReserve(reserveMinor: number): number {
  const comm = Math.round((reserveMinor * 250) / 10000);
  const vat = Math.round((comm * 1500) / 10000);
  return reserveMinor - comm - vat;
}

/** The individual's auction hub (AppMyAuctions): the lots they're bidding on, won, watching,
 *  and selling, plus their held deposit. Buyer session (an individual, no tenant). */
@Injectable()
export class BuyerAuctionsService {
  constructor(private readonly db: DatabaseService) {}

  private user(): string {
    const u = currentCtx().userId;
    if (!u) throw new ForbiddenException({ error: 'no_session' });
    return u;
  }

  async mine(): Promise<Row> {
    const u = this.user();
    const t = currentCtx().tenantId;
    const mineBidder = t ? sql`bp.bidder_tenant_id = ${t}` : sql`bp.user_id = ${u}`;
    return this.db.worker(async (tx) => {
      const bidder = rows(await tx.execute(sql`select id from bidder_profiles bp where ${mineBidder} limit 1`))[0];
      const bidderId = bidder ? String(bidder.id) : null;

      const bids = bidderId ? rows(await tx.execute(sql`
        select l.code, l.status, l.current_bid_minor, l.closes_at,
               coalesce(v.make_text, b.name_ar) as make, m.name_ar as model, v.year,
               (select max(bd.amount_minor) from bids bd where bd.listing_id = l.id and bd.bidder_id = ${bidderId} and bd.counted and bd.retracted_at is null) as my_max
        from listings l
        join vehicles v on v.id = l.vehicle_id
        left join trims tr on tr.id = v.trim_id left join models m on m.id = tr.model_id left join brands b on b.id = m.brand_id
        where l.id in (select listing_id from bids where bidder_id = ${bidderId} and counted and retracted_at is null)
        order by l.closes_at nulls last`)) : [];

      const won = bidderId ? rows(await tx.execute(sql`
        select l.code, s.stage, s.hammer_minor,
               coalesce(v.make_text, b.name_ar) as make, m.name_ar as model, v.year
        from sales s
        join listings l on l.id = s.listing_id
        join vehicles v on v.id = l.vehicle_id
        left join trims tr on tr.id = v.trim_id left join models m on m.id = tr.model_id left join brands b on b.id = m.brand_id
        where s.winner_bidder_id = ${bidderId}
        order by s.created_at desc`)) : [];

      const watch = rows(await tx.execute(sql`
        select l.code, l.status, l.current_bid_minor, l.start_minor, l.closes_at,
               coalesce(v.make_text, b.name_ar) as make, m.name_ar as model, v.year, ae.title as event_title
        from auction_watchlist w
        join listings l on l.id = w.listing_id
        join vehicles v on v.id = l.vehicle_id
        left join trims tr on tr.id = v.trim_id left join models m on m.id = tr.model_id left join brands b on b.id = m.brand_id
        left join auction_events ae on ae.id = l.event_id
        where w.user_id = ${u}
        order by w.created_at desc`));

      const sell = rows(await tx.execute(sql`
        select lr.code, lr.status, lr.reserve_minor,
               coalesce(v.make_text, b.name_ar) as make, m.name_ar as model, v.year,
               t2.name as provider_name
        from listing_requests lr
        join vehicles v on v.id = lr.vehicle_id
        left join trims tr on tr.id = v.trim_id left join models m on m.id = tr.model_id left join brands b on b.id = m.brand_id
        join tenants t2 on t2.id = lr.provider_tenant_id
        where lr.seller_user_id = ${u}
        order by lr.created_at desc`)).map((r) => ({ ...r, net_at_reserve_minor: r.reserve_minor ? netAtReserve(Number(r.reserve_minor)) : null }));

      const depositMinor = bidderId ? Number(rows(await tx.execute(sql`
        select coalesce(sum(amount_minor),0) as s from deposits where bidder_id = ${bidderId} and status = 'held'`))[0]?.s ?? 0) : 0;
      const depositHouse = bidderId ? rows(await tx.execute(sql`
        select t.name from deposits d join tenants t on t.id = d.auction_tenant_id where d.bidder_id = ${bidderId} and d.status = 'held' limit 1`))[0]?.name ?? null : null;

      return { bids, won, watch, sell, depositMinor, depositHouse };
    });
  }

  /** Follow a lot. */
  async watch(code: string): Promise<Row> {
    const u = this.user();
    await this.db.worker(async (tx) => {
      const l = rows(await tx.execute(sql`select id from listings where code = ${code} limit 1`))[0];
      if (!l) throw new NotFoundException({ error: 'lot_not_found' });
      await tx.execute(sql`insert into auction_watchlist (user_id, listing_id) values (${u}, ${String(l.id)}) on conflict do nothing`);
    });
    return { code, watching: true };
  }

  /** Unfollow a lot. */
  async unwatch(code: string): Promise<Row> {
    const u = this.user();
    await this.db.worker((tx) => tx.execute(sql`delete from auction_watchlist where user_id = ${u} and listing_id = (select id from listings where code = ${code})`));
    return { code, watching: false };
  }

  /** Whether the signed-in user is watching a lot (for the AppAuctionCar toggle). */
  async isWatching(code: string): Promise<Row> {
    const u = currentCtx().userId;
    if (!u) return { code, watching: false };
    const r = await this.db.worker((tx) => tx.execute(sql`
      select 1 from auction_watchlist w join listings l on l.id = w.listing_id where w.user_id = ${u} and l.code = ${code} limit 1`));
    return { code, watching: (r as unknown[]).length > 0 };
  }
}
