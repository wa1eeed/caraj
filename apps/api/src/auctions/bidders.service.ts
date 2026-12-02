import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { sql } from '@caraj/db';
import { DatabaseService } from '../database/database.service';
import { currentCtx } from '../database/context';
import { AuditService } from '../tenancy/audit.service';
import { NotificationService } from '../notifications/notification.service';

type Row = Record<string, unknown>;
const rows = (r: unknown): Row[] => r as Row[];

/** The auction house's bidder roster (AuctionBidders): identity verification, held deposits,
 *  bid/win history, and block/unblock. Scoped to bidders who have engaged with this house —
 *  anyone who bid on its lots or holds a deposit with it. */
@Injectable()
export class BiddersService {
  constructor(
    private readonly db: DatabaseService,
    private readonly audit: AuditService,
    private readonly notifications: NotificationService,
  ) {}

  private tenant(): string {
    const t = currentCtx().tenantId;
    if (!t) throw new ForbiddenException({ error: 'no_provider_context' });
    return t;
  }

  /** The roster + the four KPI tiles. */
  async list(): Promise<Row> {
    const t = this.tenant();
    return this.db.worker(async (tx) => {
      const roster = rows(await tx.execute(sql`
        with engaged as (
          select distinct bp.id as bidder_id
          from bidder_profiles bp
          where exists (select 1 from bids b join listings l on l.id = b.listing_id where b.bidder_id = bp.id and l.tenant_id = ${t})
             or exists (select 1 from deposits d where d.bidder_id = bp.id and d.auction_tenant_id = ${t})
        )
        select bp.id, bp.kyc, bp.kyc_verified_at, bp.status,
               coalesce(u.name, ct.name) as name, coalesce(u.code, ct.code) as ref,
               case when bp.bidder_tenant_id is not null then 'company' else 'individual' end as kind,
               coalesce((select sum(d.amount_minor) from deposits d where d.bidder_id = bp.id and d.auction_tenant_id = ${t} and d.status = 'held'), 0) as deposit_minor,
               (select count(*) from bids b join listings l on l.id = b.listing_id where b.bidder_id = bp.id and l.tenant_id = ${t} and b.retracted_at is null) as bids,
               (select count(*) from sales s join listings l on l.id = s.listing_id where s.winner_bidder_id = bp.id and l.tenant_id = ${t}) as wins
        from engaged e
        join bidder_profiles bp on bp.id = e.bidder_id
        left join users u on u.id = bp.user_id
        left join tenants ct on ct.id = bp.bidder_tenant_id
        order by (bp.status = 'unpaid') desc, (bp.status = 'pending') desc, bids desc`));
      const kpis = {
        verified: roster.filter((r) => r.kyc_verified_at).length,
        depositsMinor: roster.reduce((a, r) => a + Number(r.deposit_minor ?? 0), 0),
        pending: roster.filter((r) => r.status === 'pending').length,
        unpaid: roster.filter((r) => r.status === 'unpaid').length,
      };
      return { bidders: roster, kpis };
    });
  }

  /** One bidder's recent activity on this house's lots (for the detail aside). */
  async activity(bidderId: string): Promise<Row[]> {
    const t = this.tenant();
    return this.db.worker((tx) =>
      tx.execute(sql`
        select b.amount_minor, b.at, l.code as lot_code, coalesce(v.make_text, br.name_ar) as make, v.year
        from bids b
        join listings l on l.id = b.listing_id and l.tenant_id = ${t}
        join vehicles v on v.id = l.vehicle_id
        left join trims tr on tr.id = v.trim_id left join models m on m.id = tr.model_id left join brands br on br.id = m.brand_id
        where b.bidder_id = ${bidderId} and b.retracted_at is null
        order by b.at desc limit 8`).then(rows),
    );
  }

  /** Block a bidder (written reason) or lift the block. */
  async setBlocked(bidderId: string, blocked: boolean, reason?: string): Promise<Row> {
    const t = this.tenant();
    if (blocked && !reason?.trim()) throw new BadRequestException({ error: 'reason_required' });
    const result = await this.db.worker(async (tx) => {
      // the house may only act on a bidder that has engaged with it
      const bp = rows(await tx.execute(sql`
        select bp.id, bp.status, bp.user_id,
               (select user_id from memberships where tenant_id = bp.bidder_tenant_id order by created_at limit 1) as company_user
        from bidder_profiles bp
        where bp.id = ${bidderId}
          and (exists (select 1 from bids b join listings l on l.id = b.listing_id where b.bidder_id = bp.id and l.tenant_id = ${t})
            or exists (select 1 from deposits d where d.bidder_id = bp.id and d.auction_tenant_id = ${t})) limit 1`))[0];
      if (!bp) throw new NotFoundException({ error: 'bidder_not_found' });
      const next = blocked ? 'blocked' : 'active';
      if (!blocked && String(bp.status) !== 'blocked') throw new BadRequestException({ error: 'not_blocked', status: bp.status });
      await tx.execute(sql`update bidder_profiles set status = ${next}, blocked_reason = ${blocked ? reason! : null} where id = ${bidderId}`);
      const notifyUser = (bp.user_id ?? bp.company_user) as string | undefined;
      if (notifyUser && blocked) await this.notifications.emit(tx, notifyUser, 'auction.bidder_blocked', 'أُوقف حسابك للمزايدة', reason!, '/auctions');
      return { status: next };
    });
    await this.audit.record({ category: 'orders', action: blocked ? 'bidder.block' : 'bidder.unblock', objectType: 'bidder_profile', objectRef: bidderId, result: 'ok', reason, tenantId: t });
    return { bidderId, status: result.status };
  }
}
