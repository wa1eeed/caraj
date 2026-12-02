import { Injectable, NotFoundException } from '@nestjs/common';
import { sql } from '@caraj/db';
import { DatabaseService } from '../database/database.service';
import { currentCtx } from '../database/context';
import { GatewayService } from '../gateway/gateway.service';
import { GatewayRoute } from '../gateway/routes';
import { AuditService } from '../tenancy/audit.service';
import { NotificationService } from '../notifications/notification.service';
import { createHash } from 'node:crypto';

// CARAJ platform VAT registration (config variable — awaiting legal confirmation, see NOTES).
const CARAJ_VAT_NUMBER = process.env.CARAJ_VAT_NUMBER ?? '300000000000003';

type Row = Record<string, unknown>;
const rows = (r: unknown): Row[] => r as Row[];

/** ZATCA Phase-2 simplified-invoice QR (TLV, base64): seller name, VAT number,
 *  timestamp, invoice total, VAT total. Mock clearance via the gateway. */
function zatcaQr(sellerName: string, vatNumber: string, isoTs: string, totalMinor: number, vatMinor: number): string {
  const tlv = (tag: number, value: string) => {
    const v = Buffer.from(value, 'utf8');
    return Buffer.concat([Buffer.from([tag, v.length]), v]);
  };
  const buf = Buffer.concat([
    tlv(1, sellerName),
    tlv(2, vatNumber),
    tlv(3, isoTs),
    tlv(4, (totalMinor / 100).toFixed(2)),
    tlv(5, (vatMinor / 100).toFixed(2)),
  ]);
  return buf.toString('base64');
}

/** Invoices (IN) + ZATCA (wf-28). The provider issues the service invoice to the
 *  customer; CARAJ issues provider-fee invoices (NOTES). VAT 15% per line. */
@Injectable()
export class InvoiceService {
  constructor(
    private readonly db: DatabaseService,
    private readonly gateway: GatewayService,
    private readonly audit: AuditService,
    private readonly notifications: NotificationService,
  ) {}

  /** Issue the customer tax invoice for a completed order (idempotent per order). */
  async issueForOrder(orderCode: string): Promise<Row> {
    const result = await this.db.worker(async (tx) => {
      const o = rows(
        await tx.execute(sql`
          select o.id, o.code, o.service, o.customer_kind, o.price_minor, o.vat_minor, o.total_minor,
                 o.client_tenant_id, o.customer_user_id, o.provider_tenant_id, o.completed_at, o.customer_name_snapshot,
                 p.name as provider_name, p.vat_number as provider_vat,
                 cb.name as buyer_tenant_name, cb.vat_number as buyer_vat, u.name as buyer_user_name
          from orders o
          join tenants p on p.id = o.provider_tenant_id
          left join tenants cb on cb.id = o.client_tenant_id
          left join users u on u.id = o.customer_user_id
          where o.code = ${orderCode} limit 1`),
      )[0];
      if (!o) throw new NotFoundException({ error: 'order_not_found' });
      const existing = rows(await tx.execute(sql`select code from invoices where order_id = ${String(o.id)} and kind in ('customer_b2b','customer_b2c') limit 1`))[0];
      if (existing) return { code: String(existing.code), reused: true };

      const kind = o.customer_kind === 'company' ? 'customer_b2b' : 'customer_b2c';
      const buyerName = String(o.buyer_tenant_name ?? o.buyer_user_name ?? o.customer_name_snapshot ?? 'عميل');
      const sellerVat = String(o.provider_vat ?? CARAJ_VAT_NUMBER);
      const subtotal = Number(o.price_minor);
      const vat = Number(o.vat_minor);
      const total = Number(o.total_minor);
      const icv = Number(rows(await tx.execute(sql`select count(*) + 1 as n from invoices where issuer_tenant_id = ${String(o.provider_tenant_id)}`))[0]?.n ?? 1);
      const pih = String(rows(await tx.execute(sql`select zatca_hash from invoices where issuer_tenant_id = ${String(o.provider_tenant_id)} and zatca_hash is not null order by issued_at desc limit 1`))[0]?.zatca_hash ?? '0');
      const issuedAt = new Date().toISOString();
      const qr = zatcaQr(String(o.provider_name), sellerVat, issuedAt, total, vat);
      const hash = createHash('sha256').update(`${pih}:${o.code}:${total}:${qr}`).digest('base64');

      const inv = rows(
        await tx.execute(sql`
          insert into invoices (kind, issuer_tenant_id, buyer_tenant_id, buyer_user_id, buyer_name, buyer_vat_number, order_id,
                                supply_date, subtotal_minor, vat_minor, total_minor, status, zatca_status, zatca_icv, zatca_pih, zatca_hash, zatca_qr)
          values (${kind}::invoice_kind, ${String(o.provider_tenant_id)}, ${o.client_tenant_id ?? null}, ${o.customer_user_id ?? null}, ${buyerName}, ${o.buyer_vat ?? null}, ${String(o.id)},
                  current_date, ${subtotal}, ${vat}, ${total}, 'issued', 'reported', ${icv}, ${pih}, ${hash}, ${qr})
          returning id, code`),
      )[0]!;
      await tx.execute(sql`
        insert into invoice_lines (invoice_id, line_no, description, order_id, quantity, unit_price_minor, taxable_minor, vat_minor, total_minor)
        values (${String(inv.id)}, 1, ${`${o.service} · ${o.code}`}, ${String(o.id)}, 1, ${subtotal}, ${subtotal}, ${vat}, ${total})`);
      if (o.customer_user_id) {
        await this.notifications.emit(tx, String(o.customer_user_id), 'invoice.issued', 'صدرت فاتورتك', `الفاتورة ${String(inv.code)} لطلبك ${String(o.code)} بإجمالي ${(total / 100).toLocaleString('en-US')} ر.س.`, `/c/invoices/${String(inv.code)}`, String(inv.code));
      }
      return { code: String(inv.code), id: String(inv.id), providerTenant: String(o.provider_tenant_id) };
    });
    if (!result.reused) {
      await this.gateway.call(GatewayRoute.einvoiceReport, { invoice: result.code });
      await this.audit.record({ category: 'finance', action: 'invoice.issue', objectType: 'invoice', objectRef: result.code, result: 'ok' });
    }
    return { code: result.code, status: 'issued', ...(result.reused ? { reused: true } : {}) };
  }

  /** Invoices where the current tenant/user is the buyer (ClientInvoices) or issuer. */
  invoices(role: 'buyer' | 'issuer' = 'buyer'): Promise<Row[]> {
    const ctx = currentCtx();
    const filter =
      role === 'issuer'
        ? sql`i.issuer_tenant_id = app.current_tenant()`
        : ctx.tenantId
          ? sql`i.buyer_tenant_id = app.current_tenant()`
          : sql`i.buyer_user_id = app.current_user_id()`;
    return this.db.app((tx) =>
      tx.execute(sql`select i.code, i.kind, i.buyer_name, i.subtotal_minor, i.vat_minor, i.total_minor, i.status, i.zatca_status, i.issued_at from invoices i where ${filter} order by i.issued_at desc`).then(rows),
    );
  }

  /** One invoice + lines (TaxInvoice). Readable by buyer or issuer (RLS). */
  async invoice(code: string): Promise<Row> {
    return this.db.app(async (tx) => {
      const i = rows(
        await tx.execute(sql`
          select i.code, i.kind, i.buyer_name, i.buyer_vat_number, i.buyer_address, i.subtotal_minor, i.vat_minor, i.total_minor,
                 i.status, i.zatca_status, i.zatca_uuid, i.zatca_qr, i.issued_at, i.supply_date, p.name as issuer_name, p.vat_number as issuer_vat
          from invoices i left join tenants p on p.id = i.issuer_tenant_id where i.code = ${code} limit 1`),
      )[0];
      if (!i) throw new NotFoundException({ error: 'invoice_not_found' });
      const lines = rows(await tx.execute(sql`select line_no, description, quantity, unit_price_minor, taxable_minor, vat_minor, total_minor from invoice_lines where invoice_id = (select id from invoices where code = ${code}) order by line_no`));
      return { ...i, lines };
    });
  }
}
