import { Injectable, NotFoundException } from '@nestjs/common';
import { sql } from '@caraj/db';
import { DatabaseService } from '../database/database.service';

type Row = Record<string, unknown>;
const rows = (r: unknown): Row[] => r as Row[];

const ORDER_SELECT = sql`
  select o.id, o.code, o.service, o.status, o.customer_kind, o.source,
         o.price_minor, o.vat_minor, o.total_minor, o.platform_fee_minor, o.platform_fee_vat_minor,
         o.scheduled_at, o.created_at, o.completed_at, o.cancel_reason,
         o.customer_name_snapshot, o.customer_phone_masked,
         v.code as vehicle_code, v.plate_letters, v.plate_digits, v.plate_type, v.vin,
         coalesce(v.make_text, b.name_ar) as make, m.name_ar as model, v.year,
         p.name as provider_name, p.code as provider_code,
         (select u.name from transport_assignments a join users u on u.id = a.driver_user_id
            where a.order_id = o.id and a.released_at is null limit 1) as driver_name,
         (select coalesce(l.name, s.address, 'موقع على الخريطة')
            from transport_stops s left join locations l on l.id = s.location_id
            where s.order_id = o.id order by s.seq asc limit 1) as from_label,
         (select coalesce(l.name, s.address, 'موقع على الخريطة')
            from transport_stops s left join locations l on l.id = s.location_id
            where s.order_id = o.id order by s.seq desc limit 1) as to_label
  from orders o
  join vehicles v on v.id = o.vehicle_id
  left join trims t on t.id = v.trim_id
  left join models m on m.id = t.model_id
  left join brands b on b.id = m.brand_id
  join tenants p on p.id = o.provider_tenant_id`;

/** Orders read model (wf-04). RLS scopes to the viewer: provider_tenant_id for
 *  providers, client_tenant_id for companies, customer_user_id for individuals. */
@Injectable()
export class OrdersService {
  constructor(private readonly db: DatabaseService) {}

  list(service?: string): Promise<Row[]> {
    return this.db.app((tx) => {
      const filter = service ? sql`where o.service = ${service}::service_kind` : sql``;
      return tx.execute(sql`${ORDER_SELECT} ${filter} order by o.created_at desc`).then(rows);
    });
  }

  /** Incoming offers awaiting the provider's response (ProviderHome → طلبات واردة). RLS
   *  scopes to the provider's own orders; each carries its 15-minute offer-window expiry. */
  incoming(): Promise<Row[]> {
    return this.db.app((tx) =>
      tx.execute(sql`
        select o.code, o.service, o.customer_kind, o.price_minor, o.scheduled_at,
               o.customer_name_snapshot,
               coalesce(v.make_text, b.name_ar) as make, m.name_ar as model, v.year,
               (select coalesce(l.name, s.address, 'موقع على الخريطة') from transport_stops s left join locations l on l.id = s.location_id where s.order_id = o.id order by s.seq asc limit 1) as from_label,
               (select coalesce(l.name, s.address, 'موقع على الخريطة') from transport_stops s left join locations l on l.id = s.location_id where s.order_id = o.id order by s.seq desc limit 1) as to_label,
               (select min(oo.expires_at) from order_offers oo where oo.order_id = o.id and oo.status = 'offered') as expires_at
        from orders o
        join vehicles v on v.id = o.vehicle_id
        left join trims t on t.id = v.trim_id left join models m on m.id = t.model_id left join brands b on b.id = m.brand_id
        where o.status = 'pending_provider'
        order by expires_at asc nulls last`).then(rows),
    );
  }

  /** All orders across tenants for AdminOrders (platform staff, BYPASSRLS). */
  adminList(service?: string): Promise<Row[]> {
    return this.db.admin((tx) => {
      const filter = service ? sql`where o.service = ${service}::service_kind` : sql``;
      return tx.execute(sql`${ORDER_SELECT} ${filter} order by o.created_at desc`).then(rows);
    });
  }

  adminDetail(code: string): Promise<Row> {
    return this.detailWith(code, 'admin');
  }

  async detail(code: string): Promise<Row> {
    return this.detailWith(code, 'app');
  }

  private async detailWith(code: string, scope: 'app' | 'admin'): Promise<Row> {
    const run = scope === 'admin' ? this.db.admin.bind(this.db) : this.db.app.bind(this.db);
    return run(async (tx) => {
      const order = rows(await tx.execute(sql`${ORDER_SELECT} where o.code = ${code} limit 1`))[0];
      if (!order) throw new NotFoundException({ error: 'order_not_found' });
      const oid = String(order.id);

      const transport = rows(
        await tx.execute(sql`select vehicle_condition, truck_kind, window_start, window_end, is_assessment_trip, insurance_addon, notes from transport_orders where order_id = ${oid}`),
      )[0];
      const stops = rows(
        await tx.execute(sql`
          select s.seq, s.role, s.kind, coalesce(l.name, s.address, 'موقع على الخريطة') as label,
                 s.contact_name, s.otp_required, s.arrived_at, s.departed_at
          from transport_stops s left join locations l on l.id = s.location_id
          where s.order_id = ${oid} order by s.seq asc`),
      );
      const history = rows(
        await tx.execute(sql`select from_status, to_status, note, at from order_status_history where order_id = ${oid} order by at asc`),
      );
      const photos = rows(
        await tx.execute(sql`select stage, angle, taken_at from photos where order_id = ${oid} order by taken_at asc`),
      );
      const assignment = rows(
        await tx.execute(sql`
          select u.name as driver_name, tr.plate_letters, tr.plate_digits, tr.kind as truck_kind
          from transport_assignments a join users u on u.id = a.driver_user_id
          left join trucks tr on tr.id = a.truck_id
          where a.order_id = ${oid} and a.released_at is null limit 1`),
      )[0];
      const certificate = rows(
        await tx.execute(sql`select hc.code, hc.verify_token, hc.issued_at from handover_certificates hc where hc.order_id = ${oid} order by hc.issued_at desc limit 1`),
      )[0];
      const offer = rows(
        await tx.execute(sql`select expires_at, eta_minutes from order_offers where order_id = ${oid} and status = 'offered' order by created_at desc limit 1`),
      )[0];

      return { ...order, transport: transport ?? null, stops, history, photos, assignment: assignment ?? null, certificate: certificate ?? null, offer: offer ?? null };
    });
  }
}
