import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { sql } from '@caraj/db';
import { assertTransition } from '@caraj/domain';
import { DatabaseService } from '../database/database.service';
import { currentCtx } from '../database/context';
import { AuditService } from '../tenancy/audit.service';
import { NotificationService } from '../notifications/notification.service';

type Row = Record<string, unknown>;
const rows = (r: unknown): Row[] => r as Row[];

/** The 6 geo/time-stamped pickup photos (wf-04). */
export const PICKUP_ANGLES = ['front', 'back', 'left', 'right', 'odometer', 'fuel'] as const;
export interface PhotoInput {
  angle: string;
  lat?: number;
  lng?: number;
}

/** Driver app (wf-04): the driver's tasks, starting a trip, pickup proof (6 photos)
 *  and live tracking points. */
@Injectable()
export class DriverService {
  constructor(
    private readonly db: DatabaseService,
    private readonly audit: AuditService,
    private readonly notifications: NotificationService,
  ) {}

  /** Tasks assigned to the signed-in driver (active assignment, assigned/in_progress). */
  tasks(): Promise<Row[]> {
    return this.db.app((tx) =>
      tx
        .execute(sql`
          select o.code, o.status, o.customer_kind, o.customer_name_snapshot,
                 coalesce(v.make_text, b.name_ar) as make, m.name_ar as model, v.year,
                 v.plate_letters, v.plate_digits, v.plate_type,
                 (select coalesce(l.name, s.address, 'موقع على الخريطة') from transport_stops s left join locations l on l.id = s.location_id where s.order_id = o.id order by s.seq asc limit 1) as from_label,
                 (select coalesce(l.name, s.address, 'موقع على الخريطة') from transport_stops s left join locations l on l.id = s.location_id where s.order_id = o.id order by s.seq desc limit 1) as to_label,
                 to_.window_start, to_.window_end
          from transport_assignments a
          join orders o on o.id = a.order_id
          join vehicles v on v.id = o.vehicle_id
          left join trims t on t.id = v.trim_id
          left join models m on m.id = t.model_id
          left join brands b on b.id = m.brand_id
          left join transport_orders to_ on to_.order_id = o.id
          where a.driver_user_id = app.current_user_id() and a.released_at is null
            and o.status in ('assigned','in_progress','delivered')
          order by o.scheduled_at nulls last, o.created_at`)
        .then(rows),
    );
  }

  private async loadDriverOrder(tx: Parameters<Parameters<DatabaseService['worker']>[0]>[0], code: string): Promise<Row> {
    const userId = currentCtx().userId;
    if (!userId) throw new ForbiddenException({ error: 'no_session' });
    const order = rows(
      await tx.execute(sql`
        select o.id, o.code, o.status, o.vehicle_id, o.provider_tenant_id
        from orders o join transport_assignments a on a.order_id = o.id and a.released_at is null
        where o.code = ${code} and a.driver_user_id = ${userId} limit 1`),
    )[0];
    if (!order) throw new NotFoundException({ error: 'task_not_found' });
    return order;
  }

  /** Start the trip: assigned → in_progress. */
  async start(code: string): Promise<Row> {
    const r = await this.db.worker(async (tx) => {
      const order = await this.loadDriverOrder(tx, code);
      assertTransition(order.status as 'assigned', 'in_progress');
      await tx.execute(sql`update orders set status = 'in_progress' where id = ${String(order.id)}`);
      await tx.execute(sql`insert into order_status_history (order_id, from_status, to_status, actor_user_id, note) values (${String(order.id)}, ${order.status as string}::order_status, 'in_progress', ${currentCtx().userId ?? null}, 'driver started')`);
      const cust0 = rows(await tx.execute(sql`select customer_user_id from orders where id = ${String(order.id)}`))[0];
      if (cust0?.customer_user_id) await this.notifications.emit(tx, String(cust0.customer_user_id), 'order.en_route', 'سيارتك في الطريق', `بدأ السائق رحلة طلبك ${String(order.code)} — تابعها مباشرةً.`, `/track/${String(order.code)}`, String(order.code));
      await tx.execute(sql`update transport_stops set arrived_at = now() where order_id = ${String(order.id)} and role = 'pickup' and arrived_at is null`);
      return { code: order.code };
    });
    await this.audit.record({ category: 'orders', action: 'order.start', objectType: 'order', objectRef: code, result: 'ok', tenantId: currentCtx().tenantId ?? undefined });
    return { code: r.code, status: 'in_progress' };
  }

  /** Record the 6 pickup photos (geo/time-stamped) and mark the pickup stop departed. */
  async pickup(code: string, photos: PhotoInput[]): Promise<Row> {
    const angles = new Set(photos.map((p) => p.angle));
    for (const a of PICKUP_ANGLES) if (!angles.has(a)) throw new BadRequestException({ error: 'missing_photo', angle: a });

    const r = await this.db.worker(async (tx) => {
      const order = await this.loadDriverOrder(tx, code);
      if (order.status !== 'in_progress') throw new BadRequestException({ error: 'start_trip_first' });
      const pickupStop = rows(await tx.execute(sql`select id from transport_stops where order_id = ${String(order.id)} and role = 'pickup' limit 1`))[0];

      for (const p of photos) {
        const file = rows(
          await tx.execute(sql`
            insert into files (tenant_id, bucket, object_key, kind, content_type, status, taken_at, lat, lng, owner_user_id)
            values (${String(order.provider_tenant_id)}, 'caraj-private', ${`dev/${order.code}/pickup/${p.angle}.jpg`}, 'vehicle_photo', 'image/jpeg', 'ready', now(), ${p.lat ?? null}, ${p.lng ?? null}, ${currentCtx().userId ?? null})
            returning id`),
        )[0]!;
        await tx.execute(sql`
          insert into photos (vehicle_id, order_id, stop_id, stage, angle, file_id, taken_at, lat, lng, taken_by)
          values (${String(order.vehicle_id)}, ${String(order.id)}, ${pickupStop ? String(pickupStop.id) : null}, 'pickup', ${p.angle}::photo_angle, ${String(file.id)}, now(), ${p.lat ?? null}, ${p.lng ?? null}, ${currentCtx().userId ?? null})`);
      }
      if (pickupStop) await tx.execute(sql`update transport_stops set departed_at = now() where id = ${String(pickupStop.id)}`);
      await tx.execute(sql`insert into vehicle_events (vehicle_id, type, ref_type, ref_id, ref_code, actor_user_id, data) values (${String(order.vehicle_id)}, 'pickup.done', 'order', ${String(order.id)}, ${String(order.code)}, ${currentCtx().userId ?? null}, '{"photos":6}'::jsonb)`);
      return { code: order.code };
    });
    await this.audit.record({ category: 'orders', action: 'order.pickup', objectType: 'order', objectRef: code, result: 'ok', tenantId: currentCtx().tenantId ?? undefined });
    return { code: r.code, photos: photos.length, pickedUp: true };
  }

  /** Append a live tracking point (WebSocket in production; REST here). */
  async track(code: string, lat: number, lng: number, speedKmh?: number, heading?: number): Promise<Row> {
    return this.db.worker(async (tx) => {
      const order = await this.loadDriverOrder(tx, code);
      await tx.execute(sql`insert into tracking_points (order_id, driver_user_id, lat, lng, speed_kmh, heading) values (${String(order.id)}, ${currentCtx().userId ?? null}, ${lat}, ${lng}, ${speedKmh ?? null}, ${heading ?? null})`);
      return { ok: true };
    });
  }
}
