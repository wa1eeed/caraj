import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { sql, type Transaction } from '@caraj/db';
import { vatMinor } from '@caraj/domain';
import { DatabaseService } from '../database/database.service';
import { currentCtx } from '../database/context';
import { AuditService } from '../tenancy/audit.service';
import { NotificationService } from '../notifications/notification.service';
import { LedgerService, type AccountRef } from '../money/ledger.service';

type Row = Record<string, unknown>;
const rows = (r: unknown): Row[] => r as Row[];

const STAGE_NEXT: Record<string, string> = { payment: 'ownership', ownership: 'delivery', delivery: 'seller_payout', seller_payout: 'done' };

/** Auction after-sale chain (wf-12). A sold lot moves payment → ownership →
 *  delivery → seller_payout → done. Buyer payment and seller payout post to the
 *  ledger; default (no payment by due_at) can re-offer to the second-highest bidder. */
@Injectable()
export class SaleChainService {
  constructor(
    private readonly db: DatabaseService,
    private readonly audit: AuditService,
    private readonly notifications: NotificationService,
    private readonly ledger: LedgerService,
  ) {}

  private tenant(): string {
    const t = currentCtx().tenantId;
    if (!t) throw new ForbiddenException({ error: 'no_provider_context' });
    return t;
  }

  /** The house's sales with stage + lot/vehicle/parties (AuctionSales). */
  sales(): Promise<Row[]> {
    const t = this.tenant();
    return this.db.worker((tx) =>
      tx.execute(sql`
        select l.code as lot_code, l.lot_no, s.stage, s.hammer_minor, s.buyer_commission_minor, s.seller_commission_minor,
               s.due_at, v.make_text, v.year,
               bw.name as buyer_name, coalesce(su.name, st.name) as seller_name,
               (select user_id from bidder_profiles bp where bp.id = s.second_offer_bidder_id) is not null as has_second
        from sales s join listings l on l.id = s.listing_id and l.tenant_id = ${t}
        join vehicles v on v.id = l.vehicle_id
        left join bidder_profiles wb on wb.id = s.winner_bidder_id
        left join users bw on bw.id = wb.user_id
        left join users su on su.id = l.seller_user_id
        left join tenants st on st.id = l.seller_tenant_id
        order by s.created_at desc`).then(rows),
    );
  }

  private async loadSale(tx: Transaction, lotCode: string): Promise<Row> {
    const t = this.tenant();
    const s = rows(await tx.execute(sql`
      select s.*, l.code as lot_code, l.vehicle_id, l.seller_user_id, l.seller_tenant_id, l.tenant_id as house_tenant_id,
             (select user_id from bidder_profiles bp where bp.id = s.winner_bidder_id) as buyer_user_id,
             (select bidder_tenant_id from bidder_profiles bp where bp.id = s.winner_bidder_id) as buyer_tenant_id
      from sales s join listings l on l.id = s.listing_id
      where l.code = ${lotCode} and l.tenant_id = ${t} limit 1`))[0];
    if (!s) throw new NotFoundException({ error: 'sale_not_found' });
    return s;
  }

  /** Collect the buyer's payment (hammer + buyer commission + VAT) → ownership. */
  async collectPayment(lotCode: string): Promise<Row> {
    const t = this.tenant();
    const result = await this.db.worker(async (tx) => {
      const s = await this.loadSale(tx, lotCode);
      if (s.stage !== 'payment') throw new BadRequestException({ error: 'not_in_payment', stage: s.stage });
      const buyerTotal = Number(s.hammer_minor) + Number(s.buyer_commission_minor) + vatMinor(Number(s.buyer_commission_minor));
      const source: AccountRef = s.buyer_user_id
        ? { ownerType: 'user' as const, ownerId: String(s.buyer_user_id), kind: 'wallet' }
        : { ownerType: 'tenant' as const, ownerId: String(s.buyer_tenant_id), kind: 'payable' };
      await this.ledger.post(tx, {
        kind: 'auction.buyer_payment', idempotencyKey: `sale.pay:${String(s.id)}`, refType: 'sale', refId: String(s.id), refCode: lotCode,
        postings: [{ account: source, debitMinor: buyerTotal }, { account: { ownerType: 'platform', kind: 'bank' }, creditMinor: buyerTotal }],
      });
      await tx.execute(sql`update sales set stage = 'ownership', updated_at = now() where id = ${String(s.id)}`);
      if (s.buyer_user_id) await this.notifications.emit(tx, String(s.buyer_user_id), 'auction.won', 'استلمنا دفعتك', `اكتمل دفع ${lotCode}. نبدأ إجراءات نقل الملكية.`, `/auctions/${lotCode}`, lotCode);
      return { buyerTotal };
    });
    await this.audit.record({ category: 'finance', action: 'sale.payment', objectType: 'sale', objectRef: lotCode, result: 'ok', tenantId: t });
    return { lotCode, stage: 'ownership', buyerPaidMinor: result.buyerTotal };
  }

  /** Advance the operational stages: ownership (opens an OT) and delivery. */
  async advance(lotCode: string): Promise<Row> {
    const t = this.tenant();
    const result = await this.db.worker(async (tx) => {
      const s = await this.loadSale(tx, lotCode);
      const stage = String(s.stage);
      if (!['ownership', 'delivery'].includes(stage)) throw new BadRequestException({ error: 'not_advanceable', stage });
      const next = STAGE_NEXT[stage];
      if (stage === 'ownership' && !s.ownership_transfer_id) {
        const fee = Number(rows(await tx.execute(sql`select fixed_minor from platform_fees where service = 'ownership' and effective_from <= now() order by effective_from desc limit 1`))[0]?.fixed_minor ?? 0);
        const vat = vatMinor(fee);
        const ot = rows(await tx.execute(sql`
          insert into orders (service, source, customer_kind, provider_tenant_id, vehicle_id, status, payment_mode, price_minor, vat_minor, total_minor, created_by)
          values ('ownership'::service_kind, 'auction', 'external', ${t}, ${String(s.vehicle_id)}, 'accepted', 'offline_recorded', ${fee}, ${vat}, ${fee + vat}, ${currentCtx().userId ?? null})
          returning id`))[0]!;
        await tx.execute(sql`insert into ownership_transfers (order_id, type, status, sale_id) values (${String(ot.id)}, 'post_auction', 'documents', ${String(s.id)})`);
        await tx.execute(sql`update sales set ownership_transfer_id = ${String(ot.id)}, stage = ${next}, updated_at = now() where id = ${String(s.id)}`);
      } else {
        await tx.execute(sql`update sales set stage = ${next}, updated_at = now() where id = ${String(s.id)}`);
      }
      await tx.execute(sql`insert into vehicle_events (vehicle_id, type, ref_type, ref_id, ref_code, actor_user_id, data) values (${String(s.vehicle_id)}, ${`auction.${next}`}, 'sale', ${String(s.id)}, ${lotCode}, ${currentCtx().userId ?? null}, '{}'::jsonb)`);
      return { stage: next };
    });
    await this.audit.record({ category: 'orders', action: `sale.advance.${result.stage}`, objectType: 'sale', objectRef: lotCode, result: 'ok', tenantId: t });
    return { lotCode, stage: result.stage };
  }

  /** Pay the seller their net (hammer − seller commission − VAT) → done. */
  async payout(lotCode: string): Promise<Row> {
    const t = this.tenant();
    const result = await this.db.worker(async (tx) => {
      const s = await this.loadSale(tx, lotCode);
      if (s.stage !== 'seller_payout') throw new BadRequestException({ error: 'not_in_payout', stage: s.stage });
      const sellerNet = Number(s.hammer_minor) - Number(s.seller_commission_minor) - vatMinor(Number(s.seller_commission_minor));
      const dest: AccountRef = s.seller_user_id
        ? { ownerType: 'user' as const, ownerId: String(s.seller_user_id), kind: 'wallet' }
        : { ownerType: 'tenant' as const, ownerId: String(s.seller_tenant_id), kind: 'payable' };
      await this.ledger.post(tx, {
        kind: 'auction.seller_payout', idempotencyKey: `sale.payout:${String(s.id)}`, refType: 'sale', refId: String(s.id), refCode: lotCode,
        postings: [{ account: { ownerType: 'platform', kind: 'bank' }, debitMinor: sellerNet }, { account: dest, creditMinor: sellerNet }],
      });
      await tx.execute(sql`update sales set stage = 'done', updated_at = now() where id = ${String(s.id)}`);
      if (s.seller_user_id) await this.notifications.emit(tx, String(s.seller_user_id), 'settlement.paid', 'حُوّلت حصيلة بيع سيارتك', `صافي بيع ${lotCode}: ${(sellerNet / 100).toLocaleString('en-US')} ر.س.`, undefined, lotCode);
      return { sellerNet };
    });
    await this.audit.record({ category: 'finance', action: 'sale.payout', objectType: 'sale', objectRef: lotCode, result: 'ok', tenantId: t });
    return { lotCode, stage: 'done', sellerNetMinor: result.sellerNet };
  }

  /** Buyer defaulted (no payment by due_at): seize deposit and re-offer to the
   *  second-highest counted bidder (wf-12 second offer). */
  async reofferSecond(lotCode: string): Promise<Row> {
    const t = this.tenant();
    const result = await this.db.worker(async (tx) => {
      const s = await this.loadSale(tx, lotCode);
      if (!['payment'].includes(String(s.stage))) throw new BadRequestException({ error: 'not_defaultable', stage: s.stage });
      // seize the winner's deposit
      await tx.execute(sql`update deposits set status = 'forfeited' where bidder_id = ${String(s.winner_bidder_id)} and status = 'applied'`);
      const second = rows(await tx.execute(sql`
        select bidder_id, amount_minor from bids where listing_id = ${String(s.listing_id)} and counted and retracted_at is null and bidder_id <> ${String(s.winner_bidder_id)}
        order by amount_minor desc limit 1`))[0];
      if (!second) {
        await tx.execute(sql`update sales set stage = 'defaulted', updated_at = now() where id = ${String(s.id)}`);
        await tx.execute(sql`update listings set status = 'relisted' where id = ${String(s.listing_id)}`);
        return { reoffered: false };
      }
      await tx.execute(sql`update sales set second_offer_bidder_id = ${String(second.bidder_id)}, winner_bidder_id = ${String(second.bidder_id)}, hammer_minor = ${Number(second.amount_minor)}, stage = 'payment', seller_decision_due_at = now() + interval '24 hours', updated_at = now() where id = ${String(s.id)}`);
      const su = rows(await tx.execute(sql`select user_id from bidder_profiles where id = ${String(second.bidder_id)} limit 1`))[0];
      if (su?.user_id) await this.notifications.emit(tx, String(su.user_id), 'auction.won', 'عرض ثانٍ على سيارة', `تخلّف الفائز الأول عن السداد. عُرض عليك ${lotCode} بسعر مزايدتك.`, `/auctions/${lotCode}`, lotCode);
      return { reoffered: true, hammerMinor: Number(second.amount_minor) };
    });
    await this.audit.record({ category: 'orders', action: 'sale.reoffer_second', objectType: 'sale', objectRef: lotCode, result: 'ok', tenantId: t });
    return { lotCode, ...result };
  }
}
