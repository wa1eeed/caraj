import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { sql } from '@caraj/db';
import { DatabaseService } from '../database/database.service';
import { currentCtx } from '../database/context';
import { AuditService } from '../tenancy/audit.service';
import { NotificationService } from '../notifications/notification.service';

type Row = Record<string, unknown>;
const rows = (r: unknown): Row[] => r as Row[];

export interface CreateRequestInput { vehicleCode: string; providerCode: string; reserveMinor?: number; km?: number; conditionNote?: string; needsTransport?: boolean }
export interface PublishInput { eventId: string; startMinor: number; reserveMinor?: number; incrementMinor?: number; locationId?: string; lotNo?: number }

/** Auction lot sourcing (wf-09). An individual (app) or company requests to list a
 *  vehicle (AR); the auction house inspects, accepts/declines, and publishes it as a
 *  lot (AU) under an event. */
@Injectable()
export class ListingRequestService {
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

  /** Create a listing request. Individual (no tenant ctx) → source individual_app. */
  async createRequest(input: CreateRequestInput): Promise<Row> {
    const ctx = currentCtx();
    if (!ctx.userId) throw new ForbiddenException({ error: 'no_session' });
    const result = await this.db.worker(async (tx) => {
      const prov = rows(await tx.execute(sql`select id from tenants where code = ${input.providerCode} and type = 'provider' limit 1`))[0];
      if (!prov) throw new BadRequestException({ error: 'provider_not_found' });
      const veh = rows(await tx.execute(sql`select id, owner_user_id, owner_tenant_id from vehicles where code = ${input.vehicleCode} limit 1`))[0];
      if (!veh) throw new NotFoundException({ error: 'vehicle_not_found' });
      const source = ctx.tenantId ? 'company_consignment' : 'individual_app';
      // ownership guard: the requester must own the vehicle
      const owns = ctx.tenantId ? String(veh.owner_tenant_id) === ctx.tenantId : String(veh.owner_user_id) === ctx.userId;
      if (!owns) throw new ForbiddenException({ error: 'not_your_vehicle' });
      const req = rows(await tx.execute(sql`
        insert into listing_requests (provider_tenant_id, source, seller_user_id, seller_tenant_id, vehicle_id, reserve_minor, km, condition_note, needs_transport, status)
        values (${String(prov.id)}, ${source}, ${ctx.tenantId ? null : ctx.userId}, ${ctx.tenantId ?? null}, ${String(veh.id)}, ${input.reserveMinor ?? null}, ${input.km ?? null}, ${input.conditionNote ?? null}, ${input.needsTransport ?? false}, 'new')
        returning code`))[0]!;
      const member = rows(await tx.execute(sql`select user_id from memberships where tenant_id = ${String(prov.id)} order by created_at limit 1`))[0];
      if (member?.user_id) await this.notifications.emit(tx, String(member.user_id), 'auction.request', 'طلب إدراج جديد', `وصل طلب إدراج مركبة في المزاد (${String(req.code)}).`, '/p/auctions/requests', String(req.code));
      return { code: String(req.code) };
    });
    await this.audit.record({ category: 'orders', action: 'listing_request.create', objectType: 'listing_request', objectRef: result.code, result: 'ok', tenantId: ctx.tenantId ?? undefined });
    return { code: result.code, status: 'new' };
  }

  /** The provider's incoming requests (runs as system with an explicit provider filter:
   *  the house must see the seller's vehicle, which vehicle RLS hides). */
  requests(): Promise<Row[]> {
    const t = this.tenant();
    return this.db.worker((tx) =>
      tx.execute(sql`
        select lr.code, lr.source, lr.status, lr.reserve_minor, lr.km, lr.condition_note, lr.needs_transport, lr.decline_reason, lr.created_at,
               v.code as vehicle_code, v.make_text, v.year, v.plate_letters, v.plate_digits, v.plate_type,
               coalesce(su.name, st.name) as seller_name
        from listing_requests lr join vehicles v on v.id = lr.vehicle_id
        left join users su on su.id = lr.seller_user_id
        left join tenants st on st.id = lr.seller_tenant_id
        where lr.provider_tenant_id = ${t} order by lr.created_at desc`).then(rows),
    );
  }

  private async load(tx: Parameters<Parameters<DatabaseService['worker']>[0]>[0], code: string): Promise<Row> {
    const lr = rows(await tx.execute(sql`select id, code, status, provider_tenant_id, seller_user_id, seller_tenant_id, vehicle_id, reserve_minor, source from listing_requests where code = ${code} limit 1`))[0];
    if (!lr) throw new NotFoundException({ error: 'request_not_found' });
    if (String(lr.provider_tenant_id) !== this.tenant()) throw new ForbiddenException({ error: 'not_your_request' });
    return lr;
  }

  private async notifySeller(tx: Parameters<Parameters<DatabaseService['worker']>[0]>[0], lr: Row, title: string, body: string): Promise<void> {
    if (lr.seller_user_id) await this.notifications.emit(tx, String(lr.seller_user_id), 'auction.request', title, body, undefined, String(lr.code));
    else if (lr.seller_tenant_id) {
      const m = rows(await tx.execute(sql`select user_id from memberships where tenant_id = ${String(lr.seller_tenant_id)} order by created_at limit 1`))[0];
      if (m?.user_id) await this.notifications.emit(tx, String(m.user_id), 'auction.request', title, body, undefined, String(lr.code));
    }
  }

  private async transition(code: string, allowed: string[], to: string, action: string, extra?: (tx: Parameters<Parameters<DatabaseService['worker']>[0]>[0], lr: Row) => Promise<void>, declineReason?: string): Promise<Row> {
    const t = this.tenant();
    await this.db.worker(async (tx) => {
      const lr = await this.load(tx, code);
      if (!allowed.includes(String(lr.status))) throw new BadRequestException({ error: 'bad_state', status: lr.status });
      await tx.execute(sql`update listing_requests set status = ${to}, decline_reason = ${declineReason ?? null}, updated_at = now() where id = ${String(lr.id)}`);
      if (extra) await extra(tx, lr);
    });
    await this.audit.record({ category: 'orders', action, objectType: 'listing_request', objectRef: code, result: 'ok', tenantId: t, reason: declineReason });
    return { code, status: to };
  }

  bookInspection(code: string, when?: string): Promise<Row> {
    return this.transition(code, ['new', 'need_more_photos'], 'inspection_booked', 'listing_request.inspect', (tx, lr) => this.notifySeller(tx, lr, 'تأكيد موعد الفحص', when ? `موعد فحص مركبتك: ${when}.` : 'حُجز موعد فحص لمركبتك.'));
  }
  requestMorePhotos(code: string): Promise<Row> {
    return this.transition(code, ['new', 'inspection_booked'], 'need_more_photos', 'listing_request.more_photos', (tx, lr) => this.notifySeller(tx, lr, 'مطلوب صور إضافية', 'نحتاج صوراً إضافية للمقصورة والإطارات لإكمال التقييم.'));
  }
  accept(code: string): Promise<Row> {
    return this.transition(code, ['new', 'inspection_booked', 'need_more_photos'], 'accepted', 'listing_request.accept', (tx, lr) => this.notifySeller(tx, lr, 'قُبلت مركبتك للمزاد', 'جاهزة للإدراج في أقرب فعالية.'));
  }
  decline(code: string, reason: string): Promise<Row> {
    if (!reason?.trim()) throw new BadRequestException({ error: 'reason_required' });
    return this.transition(code, ['new', 'inspection_booked', 'need_more_photos'], 'declined', 'listing_request.decline', (tx, lr) => this.notifySeller(tx, lr, 'تعذّر قبول مركبتك', reason), reason);
  }

  /** Publish an accepted request as a lot (AU) under an event (wf-09 → wf-10). */
  async publish(code: string, input: PublishInput): Promise<Row> {
    const t = this.tenant();
    if (!input.eventId) throw new BadRequestException({ error: 'event_required' });
    if (!Number.isInteger(input.startMinor) || input.startMinor <= 0) throw new BadRequestException({ error: 'invalid_start' });
    const result = await this.db.worker(async (tx) => {
      const lr = await this.load(tx, code);
      if (lr.status !== 'accepted') throw new BadRequestException({ error: 'not_accepted', status: lr.status });
      const ev = rows(await tx.execute(sql`select id, ends_at from auction_events where id = ${input.eventId} and tenant_id = ${t} limit 1`))[0];
      if (!ev) throw new BadRequestException({ error: 'event_not_found' });
      const loc = input.locationId
        ? rows(await tx.execute(sql`select id, type from locations where id = ${input.locationId} and owner_tenant_id = ${t} limit 1`))[0]
        : rows(await tx.execute(sql`select id, type from locations where owner_tenant_id = ${t} and status = 'active' order by case when type = 'auction_yard' then 0 else 1 end limit 1`))[0];
      if (!loc) throw new BadRequestException({ error: 'no_location' });
      const locationKind = String(loc.type) === 'warehouse' ? 'caraj_warehouse' : 'yard';
      const lotNo = input.lotNo ?? Number(rows(await tx.execute(sql`select coalesce(max(lot_no), 0) + 1 as n from listings where event_id = ${input.eventId}`))[0]?.n ?? 1);
      const listing = rows(await tx.execute(sql`
        insert into listings (tenant_id, event_id, lot_no, listing_request_id, vehicle_id, source, seller_user_id, seller_tenant_id,
                              start_minor, reserve_minor, increment_minor, location_kind, location_id, closes_at, status)
        values (${t}, ${input.eventId}, ${lotNo}, ${String(lr.id)}, ${String(lr.vehicle_id)}, ${String(lr.source)},
                ${lr.seller_user_id ? String(lr.seller_user_id) : null}, ${lr.seller_tenant_id ? String(lr.seller_tenant_id) : null},
                ${input.startMinor}, ${input.reserveMinor ?? (lr.reserve_minor ? Number(lr.reserve_minor) : null)}, ${input.incrementMinor ?? 50000}, ${locationKind}, ${String(loc.id)}, ${ev.ends_at ? String(ev.ends_at) : null}, 'ready')
        returning id, code, lot_no`))[0]!;
      await tx.execute(sql`update listing_requests set status = 'listed', proposed_event_id = ${input.eventId}, updated_at = now() where id = ${String(lr.id)}`);
      await tx.execute(sql`insert into vehicle_events (vehicle_id, type, ref_type, ref_id, ref_code, actor_user_id, data) values (${String(lr.vehicle_id)}, 'auction.listed', 'listing', ${String(listing.id)}, ${String(listing.code)}, ${currentCtx().userId ?? null}, '{}'::jsonb)`);
      await this.notifySeller(tx, lr, 'أُدرجت مركبتك في المزاد', `رقم اللوت ${String(listing.lot_no)} · الكود ${String(listing.code)}.`);
      return { code: String(listing.code), lotNo: Number(listing.lot_no) };
    });
    await this.audit.record({ category: 'orders', action: 'listing_request.publish', objectType: 'listing', objectRef: result.code, result: 'ok', tenantId: t });
    return { listingCode: result.code, lotNo: result.lotNo, requestStatus: 'listed' };
  }
}
