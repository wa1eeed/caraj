import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { sql } from '@caraj/db';
import { DatabaseService } from '../database/database.service';
import { currentCtx } from '../database/context';
import { AuditService } from '../tenancy/audit.service';
import { NotificationService } from '../notifications/notification.service';

type Row = Record<string, unknown>;
const rows = (r: unknown): Row[] => r as Row[];

/** 6 inspection sections, as stored in listings.inspection (AuctionLot → تقرير الفحص). */
export const INSPECTION_SECTIONS = ['eng', 'gear', 'body', 'int', 'tyres', 'elec'] as const;
type SectionKey = (typeof INSPECTION_SECTIONS)[number];
interface InspectionSection { status: 'ok' | 'note' | 'defect'; note?: string }

/** Score out of 10: a note costs 0.45, a defect 1.5 (matches the design's AuctionLot formula). */
function scoreOf(sections: Record<string, InspectionSection>): number {
  const penalty = Object.values(sections).reduce((a, s) => a + (s.status === 'note' ? 0.45 : s.status === 'defect' ? 1.5 : 0), 0);
  return Number((10 - penalty).toFixed(1));
}

/** The auction house's own lot management (AuctionLots list + AuctionLot file). Provider-scoped:
 *  every lot the house holds from any source (company deposit, individual request, own stock),
 *  its inspection report, pricing, viewing location and timeline, and the publish action. */
@Injectable()
export class HouseLotsService {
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

  /** The house's lots (all statuses) + the five KPI tiles. */
  async lots(): Promise<Row> {
    const t = this.tenant();
    return this.db.worker(async (tx) => {
      const list = rows(await tx.execute(sql`
        select l.code, l.source, l.status, l.reserve_minor, l.start_minor, l.current_bid_minor, l.bid_count,
               l.location_kind, l.viewing_hours,
               (l.inspection->>'score') as insp_score,
               coalesce(v.make_text, b.name_ar) as make, m.name_ar as model, v.year, v.odometer_km as km,
               v.plate_letters, v.plate_digits,
               ae.title as event_title,
               coalesce(bay.code, loc.name) as location_label
        from listings l
        join vehicles v on v.id = l.vehicle_id
        left join trims tr on tr.id = v.trim_id left join models m on m.id = tr.model_id left join brands b on b.id = m.brand_id
        left join auction_events ae on ae.id = l.event_id
        left join locations loc on loc.id = l.location_id
        left join bays bay on bay.id = l.bay_id
        where l.tenant_id = ${t}
        order by case l.status when 'live' then 0 when 'ready' then 1 when 'published' then 1 when 'inspected' then 2
                 when 'requested' then 3 when 'inspection_booked' then 3 when 'below_reserve' then 4 else 5 end,
                 l.created_at desc`));
      const k = rows(await tx.execute(sql`
        select
          count(*) filter (where status in ('ready','published','live')) as active,
          count(*) filter (where status = 'live') as live,
          count(*) filter (where source = 'company_consignment') as company,
          count(*) filter (where source = 'individual_app') as individual,
          count(*) filter (where location_kind = 'caraj_warehouse') as in_warehouse,
          count(*) filter (where status in ('requested','inspection_booked')) as awaiting_inspection,
          coalesce(sum(current_bid_minor) filter (where status in ('live','ready','published')), 0) as top_bids_minor,
          (select count(distinct b.bidder_id) from bids b join listings l2 on l2.id = b.listing_id where l2.tenant_id = ${t}) as bidders
        from listings where tenant_id = ${t}`))[0] ?? {};
      return { lots: list, kpis: k };
    });
  }

  /** One lot's full file: vehicle, inspection, pricing, location, seller, event, timeline. */
  async lot(code: string): Promise<Row> {
    const t = this.tenant();
    return this.db.worker(async (tx) => {
      const l = rows(await tx.execute(sql`
        select l.id, l.code, l.lot_no, l.source, l.status, l.start_minor, l.reserve_minor, l.increment_minor,
               l.location_kind, l.viewing_hours, l.inspection, l.current_bid_minor, l.bid_count, l.vehicle_id,
               coalesce(v.make_text, b.name_ar) as make, m.name_ar as model, v.year, v.vin, v.odometer_km, v.color,
               v.plate_letters, v.plate_digits, v.plate_type,
               ae.id as event_id, ae.title as event_title, ae.status as event_status,
               coalesce(bay.code, loc.name) as location_label, loc.name as location_name,
               seller_u.name as seller_user_name, seller_t.name as seller_tenant_name, seller_t.code as seller_tenant_code,
               lr.code as request_code
        from listings l
        join vehicles v on v.id = l.vehicle_id
        left join trims tr on tr.id = v.trim_id left join models m on m.id = tr.model_id left join brands b on b.id = m.brand_id
        left join auction_events ae on ae.id = l.event_id
        left join locations loc on loc.id = l.location_id
        left join bays bay on bay.id = l.bay_id
        left join users seller_u on seller_u.id = l.seller_user_id
        left join tenants seller_t on seller_t.id = l.seller_tenant_id
        left join listing_requests lr on lr.id = l.listing_request_id
        where l.code = ${code} and l.tenant_id = ${t} limit 1`))[0];
      if (!l) throw new NotFoundException({ error: 'lot_not_found' });
      const log = rows(await tx.execute(sql`
        select type, ref_code, actor_label, at from vehicle_events where vehicle_id = ${String(l.vehicle_id)} order by at`));
      const events = rows(await tx.execute(sql`
        select id, title, status from auction_events where tenant_id = ${t} and status in ('draft','scheduled','live') order by starts_at nulls last`));
      delete l.vehicle_id;
      return { ...l, log, events };
    });
  }

  /** Save the inspection report (6 sections → score); readies the lot for publishing. */
  async saveInspection(code: string, sections: Record<string, InspectionSection>, inspector?: string): Promise<Row> {
    const t = this.tenant();
    for (const key of Object.keys(sections)) {
      if (!INSPECTION_SECTIONS.includes(key as SectionKey)) throw new BadRequestException({ error: 'bad_section', key });
      if (!['ok', 'note', 'defect'].includes(sections[key]!.status)) throw new BadRequestException({ error: 'bad_status', key });
    }
    const score = scoreOf(sections);
    const result = await this.db.worker(async (tx) => {
      const l = rows(await tx.execute(sql`select id, status from listings where code = ${code} and tenant_id = ${t} limit 1`))[0];
      if (!l) throw new NotFoundException({ error: 'lot_not_found' });
      if (['sold', 'closed', 'withdrawn'].includes(String(l.status))) throw new BadRequestException({ error: 'lot_closed', status: l.status });
      const payload = { sections, score, inspector: inspector ?? null, at: new Date().toISOString() };
      // an inspected lot that isn't yet in an event becomes 'ready'; live/published lots keep their status
      const nextStatus = ['requested', 'inspection_booked', 'inspected'].includes(String(l.status)) ? 'ready' : String(l.status);
      await tx.execute(sql`update listings set inspection = ${JSON.stringify(payload)}::jsonb, status = ${nextStatus}, updated_at = now() where id = ${String(l.id)}`);
      return { score, status: nextStatus };
    });
    await this.audit.record({ category: 'orders', action: 'lot.inspection.save', objectType: 'listing', objectRef: code, result: 'ok', details: `score=${score}`, tenantId: t });
    return { code, score: result.score, status: result.status };
  }

  /** Publish a ready lot into an event (its lots go live when the event opens). */
  async publish(code: string, eventId: string): Promise<Row> {
    const t = this.tenant();
    const result = await this.db.worker(async (tx) => {
      const l = rows(await tx.execute(sql`select id, status, inspection from listings where code = ${code} and tenant_id = ${t} limit 1`))[0];
      if (!l) throw new NotFoundException({ error: 'lot_not_found' });
      if (!['ready', 'inspected'].includes(String(l.status))) throw new BadRequestException({ error: 'not_publishable', status: l.status });
      if (!l.inspection) throw new BadRequestException({ error: 'inspection_required' });
      const ev = rows(await tx.execute(sql`select id, status from auction_events where id = ${eventId} and tenant_id = ${t} limit 1`))[0];
      if (!ev) throw new NotFoundException({ error: 'event_not_found' });
      if (!['draft', 'scheduled', 'live'].includes(String(ev.status))) throw new BadRequestException({ error: 'event_not_open', status: ev.status });
      await tx.execute(sql`update listings set event_id = ${eventId}, status = 'published',
        lot_no = coalesce(lot_no, (select coalesce(max(lot_no),0)+1 from listings where event_id = ${eventId})), updated_at = now() where id = ${String(l.id)}`);
      // notify the seller their lot was published
      const seller = rows(await tx.execute(sql`select seller_user_id, (select user_id from memberships where tenant_id = seller_tenant_id order by created_at limit 1) as t_user from listings where id = ${String(l.id)}`))[0];
      const sellerUser = (seller?.seller_user_id ?? seller?.t_user) as string | undefined;
      if (sellerUser) await this.notifications.emit(tx, sellerUser, 'auction.listed', 'نُشرت سيارتك في المزاد', `اللوت ${code} في فعالية المزاد.`, `/auctions/${code}`, code);
      return { status: 'published' };
    });
    await this.audit.record({ category: 'orders', action: 'lot.publish', objectType: 'listing', objectRef: code, result: 'ok', tenantId: t });
    return { code, status: result.status, eventId };
  }

  /** Pull a published (not yet live) lot back out of its event. */
  async unpublish(code: string): Promise<Row> {
    const t = this.tenant();
    const result = await this.db.worker(async (tx) => {
      const l = rows(await tx.execute(sql`select id, status from listings where code = ${code} and tenant_id = ${t} limit 1`))[0];
      if (!l) throw new NotFoundException({ error: 'lot_not_found' });
      if (String(l.status) !== 'published') throw new BadRequestException({ error: 'not_withdrawable', status: l.status });
      await tx.execute(sql`update listings set event_id = null, lot_no = null, status = 'ready', updated_at = now() where id = ${String(l.id)}`);
      return { status: 'ready' };
    });
    await this.audit.record({ category: 'orders', action: 'lot.unpublish', objectType: 'listing', objectRef: code, result: 'ok', tenantId: t });
    return { code, status: result.status };
  }
}
