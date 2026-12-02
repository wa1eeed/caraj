import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { sql } from '@caraj/db';
import { vatMinor } from '@caraj/domain';
import { DatabaseService } from '../database/database.service';
import { currentCtx } from '../database/context';
import { AuditService } from '../tenancy/audit.service';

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
      return { code: String(lot.code), outcome: 'sold', saleId: String(sale.id), hammerMinor: hammer, buyerComm, sellerComm, platformFee, buyerTotal: hammer + buyerComm + vatMinor(buyerComm) };
    });
    await this.audit.record({ category: 'orders', action: 'auction.close', objectType: 'listing', objectRef: lotCode, result: 'ok', details: result.outcome as string });
    return result;
  }

  /** Sales for the auction house (AuctionSales). Runs as the system with an explicit
   *  tenant filter — the `sales` RLS policy references `bidder_profiles`, whose seeded
   *  policy recurses (NOTES: DB RLS fix pending). */
  sales(): Promise<Row[]> {
    const tenantId = currentCtx().tenantId;
    if (!tenantId) throw new ForbiddenException({ error: 'no_provider_context' });
    return this.db.worker((tx) =>
      tx
        .execute(sql`
          select l.code as lot_code, s.hammer_minor, s.buyer_commission_minor, s.seller_commission_minor, s.platform_fee_minor, s.stage, s.due_at,
                 coalesce(v.make_text, b.name_ar) as make, mo.name_ar as model, v.year
          from sales s join listings l on l.id = s.listing_id
          join vehicles v on v.id = l.vehicle_id
          left join trims t on t.id = v.trim_id left join models mo on mo.id = t.model_id left join brands b on b.id = mo.brand_id
          where l.tenant_id = ${tenantId} order by s.created_at desc`)
        .then(rows),
    );
  }
}
