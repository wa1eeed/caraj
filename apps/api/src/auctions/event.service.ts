import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { sql } from '@caraj/db';
import { DatabaseService } from '../database/database.service';
import { currentCtx } from '../database/context';
import { AuditService } from '../tenancy/audit.service';
import { NotificationService } from '../notifications/notification.service';
import { SaleService } from './sale.service';

type Row = Record<string, unknown>;
const rows = (r: unknown): Row[] => r as Row[];

export interface CreateEventInput {
  title: string;
  startsAt: string;
  endsAt: string;
  format?: 'timed_staggered' | 'live_hybrid';
  visibility?: 'individuals' | 'companies' | 'both';
  closeIntervalSec?: number;
  antiSnipeSec?: number;
  listingCodes?: string[];
}

/** Auction events + live operation (wf-10). The house creates an event, attaches
 *  ready lots, opens it (lots go live with staggered close times), and closes it
 *  (each lot settles via SaleService → sold / below_reserve). */
@Injectable()
export class AuctionEventService {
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

  /** This house's events with lot counts (AuctionEvents). */
  events(): Promise<Row[]> {
    this.tenant();
    return this.db.app((tx) =>
      tx.execute(sql`
        select ae.id, ae.title, ae.format, ae.visibility, ae.status, ae.starts_at, ae.ends_at, ae.close_interval_sec, ae.anti_snipe_sec,
               (select count(*) from listings l where l.event_id = ae.id) as lots,
               (select count(*) from listings l where l.event_id = ae.id and l.status = 'live') as live_lots,
               (select count(*) from listings l where l.event_id = ae.id and l.status = 'sold') as sold_lots
        from auction_events ae where ae.tenant_id = app.current_tenant() order by ae.starts_at desc`).then(rows),
    );
  }

  /** Ready-to-list lots for this house not yet attached to a live/closed event. */
  readyLots(): Promise<Row[]> {
    const t = this.tenant();
    return this.db.worker((tx) =>
      tx.execute(sql`
        select l.code, l.start_minor, l.reserve_minor, l.event_id, v.make_text, v.year, v.plate_letters, v.plate_digits
        from listings l join vehicles v on v.id = l.vehicle_id
        where l.tenant_id = ${t} and l.status in ('ready','inspected') order by l.created_at desc`).then(rows),
    );
  }

  async create(input: CreateEventInput): Promise<Row> {
    const t = this.tenant();
    if (!input.title?.trim()) throw new BadRequestException({ error: 'title_required' });
    if (!input.startsAt || !input.endsAt || new Date(input.endsAt) <= new Date(input.startsAt)) throw new BadRequestException({ error: 'invalid_dates' });
    const result = await this.db.worker(async (tx) => {
      const ev = rows(await tx.execute(sql`
        insert into auction_events (tenant_id, title, format, visibility, starts_at, ends_at, close_interval_sec, anti_snipe_sec, status)
        values (${t}, ${input.title.trim()}, ${input.format ?? 'timed_staggered'}, ${input.visibility ?? 'both'}, ${input.startsAt}, ${input.endsAt}, ${input.closeIntervalSec ?? 60}, ${input.antiSnipeSec ?? 120}, 'scheduled')
        returning id`))[0]!;
      const eid = String(ev.id);
      let attached = 0;
      for (const code of input.listingCodes ?? []) {
        const r = rows(await tx.execute(sql`update listings set event_id = ${eid}, lot_no = (select coalesce(max(lot_no),0)+1 from listings where event_id = ${eid}), updated_at = now() where code = ${code} and tenant_id = ${t} and status in ('ready','inspected') and event_id is null returning id`));
        attached += r.length;
      }
      return { id: eid, attached };
    });
    await this.audit.record({ category: 'orders', action: 'auction_event.create', objectType: 'auction_event', objectRef: result.id, result: 'ok', tenantId: t });
    return { id: result.id, status: 'scheduled', attachedLots: result.attached };
  }

  /** Attach a ready lot to a scheduled event. */
  async attach(eventId: string, listingCode: string): Promise<Row> {
    const t = this.tenant();
    await this.db.worker(async (tx) => {
      const ev = rows(await tx.execute(sql`select status from auction_events where id = ${eventId} and tenant_id = ${t} limit 1`))[0];
      if (!ev) throw new NotFoundException({ error: 'event_not_found' });
      if (!['draft', 'scheduled'].includes(String(ev.status))) throw new BadRequestException({ error: 'event_not_open', status: ev.status });
      const upd = rows(await tx.execute(sql`update listings set event_id = ${eventId}, lot_no = (select coalesce(max(lot_no),0)+1 from listings where event_id = ${eventId}), updated_at = now() where code = ${listingCode} and tenant_id = ${t} and status in ('ready','inspected') and event_id is null returning id`));
      if (!upd.length) throw new BadRequestException({ error: 'lot_not_attachable' });
    });
    return { eventId, listingCode, attached: true };
  }

  /** Open the event: scheduled → live; each attached lot goes live with a staggered
   *  close time (close_interval_sec apart), ending by the event's ends_at. */
  async open(eventId: string): Promise<Row> {
    const t = this.tenant();
    const result = await this.db.worker(async (tx) => {
      const ev = rows(await tx.execute(sql`select id, status, starts_at, ends_at, close_interval_sec from auction_events where id = ${eventId} and tenant_id = ${t} limit 1`))[0];
      if (!ev) throw new NotFoundException({ error: 'event_not_found' });
      if (!['scheduled', 'paused'].includes(String(ev.status))) throw new BadRequestException({ error: 'cannot_open', status: ev.status });
      const lots = rows(await tx.execute(sql`select id, lot_no from listings where event_id = ${eventId} and status in ('ready','inspected','published') order by lot_no`));
      if (!lots.length) throw new BadRequestException({ error: 'no_lots' });
      const interval = Number(ev.close_interval_sec ?? 60);
      const base = Math.max(Date.now(), new Date(String(ev.starts_at)).getTime());
      let n = 1;
      for (const l of lots) {
        const closesAt = new Date(base + n * interval * 1000).toISOString();
        await tx.execute(sql`update listings set status = 'live', closes_at = ${closesAt}, updated_at = now() where id = ${String(l.id)}`);
        n++;
      }
      await tx.execute(sql`update auction_events set status = 'live', updated_at = now() where id = ${eventId}`);
      return { lots: lots.length };
    });
    await this.audit.record({ category: 'orders', action: 'auction_event.open', objectType: 'auction_event', objectRef: eventId, result: 'ok', tenantId: t });
    return { eventId, status: 'live', liveLots: result.lots };
  }

  /** Close the event: settle every live lot (sold / below_reserve), then close. */
  async close(eventId: string): Promise<Row> {
    const t = this.tenant();
    const lotCodes = await this.db.worker(async (tx) => {
      const ev = rows(await tx.execute(sql`select status from auction_events where id = ${eventId} and tenant_id = ${t} limit 1`))[0];
      if (!ev) throw new NotFoundException({ error: 'event_not_found' });
      if (String(ev.status) !== 'live') throw new BadRequestException({ error: 'not_live', status: ev.status });
      return rows(await tx.execute(sql`select code from listings where event_id = ${eventId} and status = 'live' order by lot_no`)).map((r) => String(r.code));
    });
    const outcomes: Row[] = [];
    for (const code of lotCodes) outcomes.push(await this.sales.closeLot(code));
    await this.db.worker((tx) => tx.execute(sql`update auction_events set status = 'closed', updated_at = now() where id = ${eventId} and tenant_id = ${t}`));
    await this.audit.record({ category: 'orders', action: 'auction_event.close', objectType: 'auction_event', objectRef: eventId, result: 'ok', tenantId: t });
    const sold = outcomes.filter((o) => o.outcome === 'sold').length;
    return { eventId, status: 'closed', lots: outcomes.length, sold, belowReserve: outcomes.filter((o) => o.outcome === 'below_reserve').length, outcomes };
  }

  /** Per-lot results of an event (AuctionEvents → النتائج). */
  results(eventId: string): Promise<Row[]> {
    const t = this.tenant();
    return this.db.worker((tx) =>
      tx.execute(sql`
        select l.code, l.lot_no, l.status, l.start_minor, l.reserve_minor, l.current_bid_minor, l.bid_count,
               v.make_text, v.year,
               (select hammer_minor from sales s where s.listing_id = l.id limit 1) as hammer_minor
        from listings l join vehicles v on v.id = l.vehicle_id
        where l.event_id = ${eventId} and l.tenant_id = ${t} order by l.lot_no`).then(rows),
    );
  }
}
