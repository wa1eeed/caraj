import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { sql } from '@caraj/db';
import { DatabaseService } from '../database/database.service';
import { currentCtx } from '../database/context';
import { AuditService } from '../tenancy/audit.service';

type Row = Record<string, unknown>;
const rows = (r: unknown): Row[] => r as Row[];

/** The 10-point intake checklist (wf-06 step 2). */
export const CHECKLIST = ['odometer', 'fuel', 'keys', 'registration_card', 'spare_tyre', 'jack', 'accessories', 'exterior_clean', 'warning_triangle', 'documents'] as const;
/** The 8 required intake photos (wf-06 step 4). */
export const INTAKE_ANGLES = ['front', 'back', 'left', 'right', 'front_left', 'rear_right', 'odometer', 'interior'] as const;

export interface DamageMarkInput { zone: string; kind: string; severity?: string; note?: string }
export interface IntakeInput {
  vinMatched: boolean;
  plateMatched: boolean;
  odometerKm?: number;
  fuelLevel?: number;
  checklist: Record<string, boolean>;
  damageMarks?: DamageMarkInput[];
  photos: { angle: string }[];
  bayId: string;
}

/** Warehouse intake (wf-06): match → checklist → damage → 8 photos → bay. */
@Injectable()
export class IntakeService {
  constructor(
    private readonly db: DatabaseService,
    private readonly audit: AuditService,
  ) {}

  /** Storage orders awaiting arrival at the provider's warehouse (no intake yet). */
  pending(): Promise<Row[]> {
    return this.db.app((tx) =>
      tx
        .execute(sql`
          select o.code, o.status, o.scheduled_at,
                 v.code as vehicle_code, v.plate_letters, v.plate_digits, v.plate_type, v.vin,
                 coalesce(v.make_text, b.name_ar) as make, m.name_ar as model, v.year,
                 so.unit, so.qty, sp.name as package
          from orders o
          join storage_orders so on so.order_id = o.id
          join vehicles v on v.id = o.vehicle_id
          left join trims t on t.id = v.trim_id
          left join models m on m.id = t.model_id
          left join brands b on b.id = m.brand_id
          left join storage_packages sp on sp.id = so.package_id
          where o.service = 'storage' and o.status = 'accepted'
            and not exists (select 1 from intake_inspections ii where ii.order_id = o.id)
          order by o.scheduled_at nulls last, o.created_at`)
        .then(rows),
    );
  }

  /** The warehouse's bays with status (WarehouseBays + bay suggestion). */
  bays(): Promise<Row[]> {
    return this.db.app((tx) =>
      tx.execute(sql`select id, code, zone, covered, status, suits from bays where tenant_id = app.current_tenant() order by zone, code`).then(rows),
    );
  }

  /** Add a storage bay to this warehouse's location map. */
  async createBay(input: { code?: string; zone?: string; covered?: boolean }): Promise<Row> {
    const ctx = currentCtx();
    if (!ctx.tenantId) throw new ForbiddenException({ error: 'no_provider_context' });
    const code = (input.code ?? '').trim();
    const zone = (input.zone ?? '').trim();
    if (!code) throw new BadRequestException({ error: 'code_required' });
    if (!zone) throw new BadRequestException({ error: 'zone_required' });
    return this.db.worker(async (tx) => {
      const loc =
        rows(await tx.execute(sql`select location_id from bays where tenant_id = ${ctx.tenantId} limit 1`))[0] ??
        rows(await tx.execute(sql`select id as location_id from locations where tenant_id = ${ctx.tenantId} limit 1`))[0];
      if (!loc) throw new BadRequestException({ error: 'no_warehouse_location' });
      const dup = rows(await tx.execute(sql`select 1 from bays where tenant_id = ${ctx.tenantId} and code = ${code} limit 1`))[0];
      if (dup) throw new BadRequestException({ error: 'duplicate_code' });
      const bay = rows(
        await tx.execute(sql`
          insert into bays (tenant_id, location_id, code, zone, covered, status)
          values (${ctx.tenantId}, ${String(loc.location_id)}, ${code}, ${zone}, ${input.covered ?? true}, 'free')
          returning id, code, zone, covered, status, suits`),
      )[0]!;
      return bay;
    });
  }

  /** Vehicles currently stored in this warehouse (WarehouseVehicle list). */
  stored(): Promise<Row[]> {
    return this.db.app((tx) =>
      tx
        .execute(sql`
          select o.code, o.status,
                 coalesce(v.make_text, b.name_ar) as make, m.name_ar as model, v.year,
                 v.plate_letters, v.plate_digits, v.odometer_km as km,
                 bay.code as bay, bay.zone, bay.covered,
                 coalesce(ct.name, cu.name) as customer_name,
                 so.start_date, so.end_date, so.auto_renew
          from storage_orders so
          join orders o on o.id = so.order_id
          join vehicles v on v.id = o.vehicle_id
          left join trims tr on tr.id = v.trim_id left join models m on m.id = tr.model_id left join brands b on b.id = m.brand_id
          left join bays bay on bay.id = so.bay_id
          left join tenants ct on ct.id = o.client_tenant_id
          left join users cu on cu.id = o.customer_user_id
          where o.provider_tenant_id = app.current_tenant() and o.service = 'storage'
          order by o.created_at desc`)
        .then(rows),
    );
  }

  /** Record the intake, assign the bay, start the storage clock (→ in_progress). */
  async intake(orderCode: string, input: IntakeInput): Promise<Row> {
    const ctx = currentCtx();
    if (!ctx.userId || !ctx.tenantId) throw new ForbiddenException({ error: 'no_provider_context' });
    const angles = new Set(input.photos?.map((p) => p.angle) ?? []);
    for (const a of INTAKE_ANGLES) if (!angles.has(a)) throw new BadRequestException({ error: 'missing_photo', angle: a });
    if (!input.bayId) throw new BadRequestException({ error: 'bay_required' });

    const result = await this.db.worker(async (tx) => {
      const order = rows(
        await tx.execute(sql`select o.id, o.code, o.status, o.vehicle_id, o.provider_tenant_id from orders o where o.code = ${orderCode} and o.service = 'storage' limit 1`),
      )[0];
      if (!order) throw new NotFoundException({ error: 'order_not_found' });
      if (String(order.provider_tenant_id) !== ctx.tenantId) throw new ForbiddenException({ error: 'not_your_order' });
      if (order.status !== 'accepted') throw new BadRequestException({ error: 'not_awaiting_arrival', status: order.status });

      const bay = rows(await tx.execute(sql`select id, status from bays where id = ${input.bayId} and tenant_id = ${ctx.tenantId} limit 1`))[0];
      if (!bay) throw new BadRequestException({ error: 'bay_not_found' });
      if (bay.status !== 'free') throw new BadRequestException({ error: 'bay_not_free', status: bay.status });

      await tx.execute(sql`
        insert into intake_inspections (order_id, vin_matched, plate_matched, odometer_km, fuel_level, checklist, bay_id, inspected_by)
        values (${String(order.id)}, ${input.vinMatched}, ${input.plateMatched}, ${input.odometerKm ?? null}, ${input.fuelLevel ?? null}, ${JSON.stringify(input.checklist ?? {})}::jsonb, ${input.bayId}, ${ctx.userId})`);

      for (const p of input.photos) {
        const file = rows(await tx.execute(sql`insert into files (tenant_id, bucket, object_key, kind, content_type, status, taken_at, owner_user_id) values (${ctx.tenantId}, 'caraj-private', ${`dev/${order.code}/intake/${p.angle}.jpg`}, 'vehicle_photo', 'image/jpeg', 'ready', now(), ${ctx.userId}) returning id`))[0]!;
        await tx.execute(sql`insert into photos (vehicle_id, order_id, stage, angle, file_id, taken_at, taken_by) values (${String(order.vehicle_id)}, ${String(order.id)}, 'intake', ${p.angle}::photo_angle, ${String(file.id)}, now(), ${ctx.userId})`);
      }
      for (const d of input.damageMarks ?? []) {
        await tx.execute(sql`insert into damage_marks (vehicle_id, order_id, stage, zone, kind, severity, note, created_by) values (${String(order.vehicle_id)}, ${String(order.id)}, 'intake', ${d.zone}, ${d.kind}, ${d.severity ?? null}, ${d.note ?? null}, ${ctx.userId})`);
      }

      await tx.execute(sql`update bays set status = 'occupied' where id = ${input.bayId}`);
      await tx.execute(sql`update storage_orders set bay_id = ${input.bayId} where order_id = ${String(order.id)}`);
      await tx.execute(sql`update orders set status = 'in_progress' where id = ${String(order.id)}`);
      await tx.execute(sql`insert into order_status_history (order_id, from_status, to_status, actor_user_id, note) values (${String(order.id)}, 'accepted', 'in_progress', ${ctx.userId}, 'intake complete — in storage')`);
      await tx.execute(sql`insert into vehicle_events (vehicle_id, type, ref_type, ref_id, ref_code, actor_user_id, actor_label, data) values (${String(order.vehicle_id)}, 'intake.done', 'order', ${String(order.id)}, ${String(order.code)}, ${ctx.userId}, null, ${sql.raw(`'{"photos":8}'::jsonb`)})`);
      return { code: String(order.code), bayId: input.bayId };
    });
    await this.audit.record({ category: 'orders', action: 'storage.intake', objectType: 'order', objectRef: result.code, result: 'ok', tenantId: ctx.tenantId });
    return { code: result.code, status: 'in_progress', inStorage: true };
  }
}
