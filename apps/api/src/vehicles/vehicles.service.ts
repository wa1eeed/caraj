import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { sql } from '@caraj/db';
import { DatabaseService } from '../database/database.service';
import { currentCtx } from '../database/context';

type Row = Record<string, unknown>;
const rows = (r: unknown): Row[] => r as Row[];

export interface VehicleInput {
  trimId?: string;
  makeText?: string;
  year?: number;
  color?: string;
  vin?: string;
  plateLetters?: string;
  plateDigits?: string;
  plateType?: 'private' | 'transport' | 'truck';
  odometerKm?: number;
}

const VEHICLE_SELECT = sql`
  select v.code, coalesce(v.make_text, b.name_ar) as make, m.name_ar as model, t.name as trim,
         v.year, v.color, v.vin, v.plate_letters, v.plate_digits, v.plate_type, v.status, v.odometer_km,
         v.estimated_value_minor, v.registration_expires_on, v.insurance_expires_on
  from vehicles v
  left join trims t on t.id = v.trim_id
  left join models m on m.id = t.model_id
  left join brands b on b.id = m.brand_id`;

/** Vehicle registry (wf-03). RLS scopes to the owner (company tenant or individual). */
@Injectable()
export class VehiclesService {
  constructor(private readonly db: DatabaseService) {}

  /** Owned vehicles (the garage/fleet). RLS also permits handler-visible vehicles
   *  during an order, so filter explicitly to ownership here. */
  list(): Promise<Row[]> {
    return this.db.app((tx) =>
      tx
        .execute(sql`${VEHICLE_SELECT} where (v.owner_tenant_id = app.current_tenant() or v.owner_user_id = app.current_user_id()) order by v.code desc`)
        .then(rows),
    );
  }

  async create(input: VehicleInput): Promise<Row> {
    const ctx = currentCtx();
    if (!ctx.userId) throw new ForbiddenException({ error: 'no_session' });
    // Company vehicle when an active tenant is set; otherwise an individual's.
    const ownerTenant = ctx.tenantId ?? null;
    const ownerUser = ctx.tenantId ? null : ctx.userId;
    return this.db.app(async (tx) => {
      const v = rows(
        await tx.execute(sql`
          insert into vehicles (owner_tenant_id, owner_user_id, trim_id, make_text, year, color, vin, plate_letters, plate_digits, plate_type, odometer_km, status)
          values (${ownerTenant}, ${ownerUser}, ${input.trimId ?? null}, ${input.makeText ?? null}, ${input.year ?? null}, ${input.color ?? null}, ${input.vin ?? null},
                  ${input.plateLetters ?? null}, ${input.plateDigits ?? null}, ${(input.plateType ?? 'private')}::plate_type, ${input.odometerKm ?? null}, 'with_owner')
          returning code`),
      )[0]!;
      return rows(await tx.execute(sql`${VEHICLE_SELECT} where v.code = ${String(v.code)}`))[0]!;
    });
  }

  /** Car file: the vehicle + its append-only timeline (vehicle_events). */
  async carFile(code: string): Promise<Row> {
    return this.db.app(async (tx) => {
      const v = rows(await tx.execute(sql`${VEHICLE_SELECT} where v.code = ${code} limit 1`))[0];
      if (!v) throw new NotFoundException({ error: 'vehicle_not_found' });
      const events = rows(
        await tx.execute(sql`
          select e.type, e.at, e.data, e.ref_code, e.actor_label from vehicle_events e
          join vehicles vv on vv.id = e.vehicle_id where vv.code = ${code} order by e.at desc limit 100`),
      );
      // The car record (سجل السيارة): this vehicle's orders, each with its status-history steps.
      const orders = rows(
        await tx.execute(sql`
          select o.code, o.service, o.status, o.total_minor, o.created_at,
                 coalesce(
                   (select coalesce(l.name, s.address) from transport_stops s left join locations l on l.id = s.location_id where s.order_id = o.id order by s.seq asc limit 1), '') as from_label,
                 coalesce(
                   (select coalesce(l.name, s.address) from transport_stops s left join locations l on l.id = s.location_id where s.order_id = o.id order by s.seq desc limit 1), '') as to_label
          from orders o join vehicles vv on vv.id = o.vehicle_id where vv.code = ${code} order by o.created_at desc`),
      );
      for (const o of orders) {
        o.steps = rows(await tx.execute(sql`
          select coalesce(note, to_status::text) as label, to_status::text as to_status, at
          from order_status_history where order_id = (select id from orders where code = ${String(o.code)}) order by at asc`));
      }
      return { ...v, timeline: events, orders };
    });
  }
}
