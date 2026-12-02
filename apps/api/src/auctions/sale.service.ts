import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { sql } from '@caraj/db';
import { vatMinor } from '@caraj/domain';
import { DatabaseService } from '../database/database.service';
import { AuditService } from '../tenancy/audit.service';
import { NotificationService } from '../notifications/notification.service';

type Row = Record<string, unknown>;
const rows = (r: unknown): Row[] => r as Row[];

// Auction commissions (docs/04): 2.5% buyer + 2.5% seller; platform fee 1.5% on the house.
const BUYER_COMMISSION_BP = 250;
const SELLER_COMMISSION_BP = 250;
const PLATFORM_FEE_BP = 150;
const pct = (minor: number, bp: number) => Math.floor((minor * bp) / 10_000);

/** Auction close + after-sale (wf-12). Highest counted bid wins if ≥ reserve;
 *  otherwise the lot goes to the seller's decision. Creates the sale + commissions. */
@Injectable()
export class SaleService {
  constructor(
    private readonly db: DatabaseService,
    private readonly audit: AuditService,
    private readonly notifications: NotificationService,
  ) {}

  /** Close a live lot and settle the outcome. */
  async closeLot(lotCode: string): Promise<Row> {
    const result = await this.db.worker(async (tx) => {
      const lot = rows(await tx.execute(sql`select id, code, status, reserve_minor, current_bid_minor, tenant_id from listings where code = ${lotCode} limit 1`))[0];
      if (!lot) throw new NotFoundException({ error: 'lot_not_found' });
      if (lot.status !== 'live') throw new BadRequestException({ error: 'lot_not_live', status: lot.status });
      const top = rows(await tx.execute(sql`select bidder_id, amount_minor from bids where listing_id = ${String(lot.id)} and counted and retracted_at is null order by amount_minor desc limit 1`))[0];

      if (!top) {
        await tx.execute(sql`update listings set status = 'withdrawn' where id = ${String(lot.id)}`);
        return { code: String(lot.code), outcome: 'no_bids' };
      }
      const hammer = Number(top.amount_minor);
      const reserve = lot.reserve_minor == null ? 0 : Number(lot.reserve_minor);
      if (hammer < reserve) {
        await tx.execute(sql`update listings set status = 'below_reserve' where id = ${String(lot.id)}`);
        return { code: String(lot.code), outcome: 'below_reserve', hammerMinor: hammer, reserveMinor: reserve };
      }

      await tx.execute(sql`update listings set status = 'sold' where id = ${String(lot.id)}`);
      const buyerComm = pct(hammer, BUYER_COMMISSION_BP);
      const sellerComm = pct(hammer, SELLER_COMMISSION_BP);
      const platformFee = pct(hammer, PLATFORM_FEE_BP);
      const sale = rows(
        await tx.execute(sql`
          insert into sales (listing_id, winner_bidder_id, hammer_minor, buyer_commission_minor, seller_commission_minor, platform_fee_minor, due_at, stage)
          values (${String(lot.id)}, ${String(top.bidder_id)}, ${hammer}, ${buyerComm}, ${sellerComm}, ${platformFee}, now() + interval '48 hours', 'payment')
          returning id`),
      )[0]!;
      await tx.execute(sql`update deposits set status = 'applied' where bidder_id = ${String(top.bidder_id)} and status = 'held'`);
      const winner = rows(await tx.execute(sql`select user_id from bidder_profiles where id = ${String(top.bidder_id)} limit 1`))[0];
      if (winner?.user_id) {
        const buyerTotal = hammer + buyerComm + vatMinor(buyerComm);
        await this.notifications.emit(tx, String(winner.user_id), 'auction.won', 'ربحت المزاد', `رسَت عليك ${String(lot.code)} بمطرقة ${(hammer / 100).toLocaleString('en-US')} ر.س. الإجمالي المستحق ${(buyerTotal / 100).toLocaleString('en-US')} ر.س خلال 48 ساعة.`, `/auctions/${String(lot.code)}`, String(lot.code));
      }
      return { code: String(lot.code), outcome: 'sold', saleId: String(sale.id), hammerMinor: hammer, buyerComm, sellerComm, platformFee, buyerTotal: hammer + buyerComm + vatMinor(buyerComm) };
    });
    await this.audit.record({ category: 'orders', action: 'auction.close', objectType: 'listing', objectRef: lotCode, result: 'ok', details: result.outcome as string });
    return result;
  }

  /** Sweep: close live lots whose event has ended (BullMQ job `auction.close`, wf-12).
   *  Runs as the system; settles each via closeLot (sold / below_reserve). */
  async closeEndedAuctions(): Promise<Row> {
    const lots = await this.db.worker((tx) =>
      tx.execute(sql`select l.code from listings l join auction_events ae on ae.id = l.event_id where l.status = 'live' and ae.ends_at < now()`).then(rows),
    );
    const results: Row[] = [];
    for (const l of lots) {
      try {
        results.push(await this.closeLot(String(l.code)));
      } catch {
        /* skip a lot that can't be closed; the sweep continues */
      }
    }
    return { closed: results.length, outcomes: results };
  }

  /** Sales for the auction house (AuctionSales). RLS-scoped (the bidder_profiles
   *  policy recursion is fixed in migration 0008). */
  sales(): Promise<Row[]> {
    return this.db.app((tx) =>
      tx
        .execute(sql`
          select l.code as lot_code, s.hammer_minor, s.buyer_commission_minor, s.seller_commission_minor, s.platform_fee_minor, s.stage, s.due_at,
                 coalesce(v.make_text, b.name_ar) as make, mo.name_ar as model, v.year
          from sales s join listings l on l.id = s.listing_id
          join vehicles v on v.id = l.vehicle_id
          left join trims t on t.id = v.trim_id left join models mo on mo.id = t.model_id left join brands b on b.id = mo.brand_id
          where l.tenant_id = app.current_tenant() order by s.created_at desc`)
        .then(rows),
    );
  }
}
