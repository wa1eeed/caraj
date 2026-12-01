import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { sql } from '@caraj/db';
import { vatMinor } from '@caraj/domain';
import { DatabaseService } from '../database/database.service';
import { currentCtx } from '../database/context';
import { AuditService } from '../tenancy/audit.service';

type Row = Record<string, unknown>;
const rows = (r: unknown): Row[] => r as Row[];

/** The fixed 12-feature library for storage packages (StoragePackages design). */
export const FEATURE_LIBRARY = [
  'مظلّة مكشوفة الجوانب',
  'جرد بالصور عند الدخول',
  'حراسة على مدار الساعة',
  'مظلّة مغطاة بالكامل',
  'مستودع مغلق ومكيّف',
  'تشغيل المحرك أسبوعياً',
  'غسيل خفيف شهرياً',
  'غطاء سيارة',
  'بطارية على شاحن ذكي',
  'صور أسبوعية في التطبيق',
  'تقرير حالة شهري',
  'كاميرات مراقبة',
];

export interface StorageQuoteInput {
  packageId?: string;
  providerTenantId?: string;
  bodyType?: string;
  unit: 'day' | 'month';
  qty: number;
}
export interface StorageBookInput extends StorageQuoteInput {
  vehicleCode: string;
  startDate: string;
  autoRenew?: boolean;
}

/** Storage booking (wf-06): packages, the day/month quote, and order creation. */
@Injectable()
export class StorageService {
  constructor(
    private readonly db: DatabaseService,
    private readonly audit: AuditService,
  ) {}

  /** Visible packages (AppStorage). Runs as the system — packages cross tenants
   *  and are shown to customers choosing storage. */
  packages(providerCode?: string): Promise<Row[]> {
    return this.db.worker((tx) => {
      const filter = providerCode ? sql`and t.code = ${providerCode}` : sql``;
      return tx
        .execute(sql`
          select sp.id, sp.name, sp.price_day_minor, sp.price_month_minor, sp.features, t.code as provider_code, t.name as provider_name
          from storage_packages sp join tenants t on t.id = sp.tenant_id
          where sp.active ${filter} order by sp.price_month_minor`)
        .then(rows);
    });
  }

  /** Provider's own packages for StoragePackages (RLS-scoped). */
  myPackages(): Promise<Row[]> {
    return this.db.app((tx) => tx.execute(sql`select id, name, price_day_minor, price_month_minor, features, active from storage_packages where tenant_id = app.current_tenant() order by price_month_minor`).then(rows));
  }

  private async priceFor(tx: Parameters<Parameters<DatabaseService['worker']>[0]>[0], input: StorageQuoteInput): Promise<{ net: number; providerTenantId: string }> {
    if (input.qty <= 0) throw new BadRequestException({ error: 'qty_positive' });
    if (input.packageId) {
      const p = rows(await tx.execute(sql`select tenant_id, price_day_minor, price_month_minor from storage_packages where id = ${input.packageId} and active limit 1`))[0];
      if (!p) throw new NotFoundException({ error: 'package_not_found' });
      const unitPrice = Number(input.unit === 'month' ? p.price_month_minor : p.price_day_minor);
      return { net: unitPrice * input.qty, providerTenantId: String(p.tenant_id) };
    }
    // company: provider storage rate by body type
    if (!input.providerTenantId) throw new BadRequestException({ error: 'package_or_provider_required' });
    const body = input.bodyType ?? 'sedan';
    const r = rows(await tx.execute(sql`select price_day_minor, price_month_minor from storage_rates where tenant_id = ${input.providerTenantId} and body_type = ${body}::body_type limit 1`))[0];
    if (!r) throw new NotFoundException({ error: 'no_storage_rate' });
    const unitPrice = Number(input.unit === 'month' ? r.price_month_minor : r.price_day_minor);
    return { net: unitPrice * input.qty, providerTenantId: input.providerTenantId };
  }

  async quote(input: StorageQuoteInput): Promise<Row> {
    return this.db.worker(async (tx) => {
      const { net } = await this.priceFor(tx, input);
      const vat = vatMinor(net);
      return { unit: input.unit, qty: input.qty, netMinor: net, vatMinor: vat, totalMinor: net + vat };
    });
  }

  /** Active storage detail for AppStorageOrder (order + storage info + timeline). */
  async storageDetail(code: string): Promise<Row> {
    return this.db.app(async (tx) => {
      const o = rows(
        await tx.execute(sql`
          select o.id, o.code, o.status, o.total_minor,
                 coalesce(v.make_text, b.name_ar) as make, m.name_ar as model, v.year, v.plate_letters, v.plate_digits, v.plate_type,
                 so.unit, so.qty, so.start_date, so.end_date, so.auto_renew,
                 sp.name as package, l.name as warehouse, (select code from bays bb where bb.id = so.bay_id) as bay,
                 p.name as provider_name
          from orders o
          join storage_orders so on so.order_id = o.id
          join vehicles v on v.id = o.vehicle_id
          left join trims t on t.id = v.trim_id
          left join models m on m.id = t.model_id
          left join brands b on b.id = m.brand_id
          left join storage_packages sp on sp.id = so.package_id
          left join locations l on l.id = so.warehouse_location_id
          join tenants p on p.id = o.provider_tenant_id
          where o.code = ${code} and o.service = 'storage' limit 1`),
      )[0];
      if (!o) throw new NotFoundException({ error: 'storage_order_not_found' });
      const timeline = rows(await tx.execute(sql`select type, at, data from vehicle_events where ref_code = ${code} order by at desc limit 20`));
      return { ...o, timeline };
    });
  }

  /** Extend the storage by more units (adds to qty, end_date and total). */
  async extend(code: string, addQty: number): Promise<Row> {
    const ctx = currentCtx();
    if (!ctx.userId) throw new ForbiddenException({ error: 'no_session' });
    if (addQty <= 0) throw new BadRequestException({ error: 'qty_positive' });
    const result = await this.db.worker(async (tx) => {
      const so = rows(
        await tx.execute(sql`
          select o.id, o.code, o.price_minor, o.vat_minor, o.total_minor, so.unit, so.qty, so.package_id, o.provider_tenant_id
          from orders o join storage_orders so on so.order_id = o.id where o.code = ${code} and o.service = 'storage' limit 1`),
      )[0];
      if (!so) throw new NotFoundException({ error: 'storage_order_not_found' });
      const { net } = await this.priceFor(tx, { packageId: so.package_id ? String(so.package_id) : undefined, providerTenantId: String(so.provider_tenant_id), unit: so.unit as 'day' | 'month', qty: addQty });
      const addVat = vatMinor(net);
      await tx.execute(sql`
        update storage_orders set qty = qty + ${addQty},
          end_date = (coalesce(end_date, start_date) + (${addQty} * (case unit when 'month' then interval '1 month' else interval '1 day' end)))::date
        where order_id = ${String(so.id)}`);
      await tx.execute(sql`update orders set price_minor = price_minor + ${net}, vat_minor = vat_minor + ${addVat}, total_minor = total_minor + ${net + addVat} where id = ${String(so.id)}`);
      return { code: String(so.code), addedMinor: net + addVat };
    });
    await this.audit.record({ category: 'orders', action: 'storage.extend', objectType: 'order', objectRef: result.code, result: 'ok', tenantId: ctx.tenantId ?? undefined });
    return { code: result.code, addedMinor: result.addedMinor, status: 'extended' };
  }

  /** Create the storage order (booked → awaiting arrival/intake). */
  async book(input: StorageBookInput): Promise<Row> {
    const ctx = currentCtx();
    if (!ctx.userId) throw new ForbiddenException({ error: 'no_session' });
    if (!input.startDate) throw new BadRequestException({ error: 'start_date_required' });

    const result = await this.db.worker(async (tx) => {
      const vehicle = rows(await tx.execute(sql`select id, (select body_type from trims t where t.id = v.trim_id) as body_type from vehicles v where v.code = ${input.vehicleCode} limit 1`))[0];
      if (!vehicle) throw new NotFoundException({ error: 'vehicle_not_found' });
      const { net, providerTenantId } = await this.priceFor(tx, { ...input, bodyType: input.bodyType ?? (vehicle.body_type as string) });
      const vat = vatMinor(net);

      const warehouse = rows(await tx.execute(sql`select id from locations where owner_tenant_id = ${providerTenantId} and type = 'warehouse' and status = 'active' limit 1`))[0];
      if (!warehouse) throw new BadRequestException({ error: 'provider_has_no_warehouse' });

      const customerKind = ctx.tenantId ? 'company' : 'individual';
      const order = rows(
        await tx.execute(sql`
          insert into orders (service, source, customer_kind, client_tenant_id, customer_user_id, provider_tenant_id, vehicle_id,
                              status, payment_mode, price_minor, vat_minor, total_minor, scheduled_at, created_by)
          values ('storage'::service_kind, 'web', ${customerKind}::customer_kind, ${ctx.tenantId ?? null}, ${ctx.tenantId ? null : ctx.userId}, ${providerTenantId}, ${String(vehicle.id)},
                  'accepted', 'escrow', ${net}, ${vat}, ${net + vat}, ${input.startDate}, ${ctx.userId})
          returning id, code`),
      )[0]!;
      const oid = String(order.id);
      await tx.execute(sql`
        insert into storage_orders (order_id, warehouse_location_id, package_id, unit, qty, start_date, auto_renew)
        values (${oid}, ${String(warehouse.id)}, ${input.packageId ?? null}, ${input.unit}, ${input.qty}, ${input.startDate}, ${input.autoRenew ?? false})`);
      await tx.execute(sql`insert into order_status_history (order_id, from_status, to_status, actor_user_id, note) values (${oid}, 'draft', 'accepted', ${ctx.userId}, 'storage booked — awaiting arrival')`);
      await tx.execute(sql`insert into vehicle_events (vehicle_id, type, ref_type, ref_id, ref_code, actor_user_id, data) values (${String(vehicle.id)}, 'storage.booked', 'order', ${oid}, ${String(order.code)}, ${ctx.userId}, '{}'::jsonb)`);
      return { code: String(order.code), total: net + vat };
    });
    await this.audit.record({ category: 'orders', action: 'storage.book', objectType: 'order', objectRef: result.code, result: 'ok', tenantId: ctx.tenantId ?? undefined });
    return { code: result.code, totalMinor: result.total, status: 'accepted' };
  }
}
