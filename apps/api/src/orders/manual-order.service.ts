import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { sql, type Transaction } from '@caraj/db';
import { vatMinor } from '@caraj/domain';
import { DatabaseService } from '../database/database.service';
import { currentCtx } from '../database/context';
import { AuditService } from '../tenancy/audit.service';
import { NotificationService } from '../notifications/notification.service';
import { GatewayService } from '../gateway/gateway.service';
import { GatewayRoute } from '../gateway/routes';

type Row = Record<string, unknown>;
const rows = (r: unknown): Row[] => r as Row[];
const DEV_MODE = process.env.NODE_ENV !== 'production';
const mask = (p: string) => p.replace(/(\+?\d{3})\d+(\d{2})/, '$1•••$2');

export type ManualCustomerType = 'registered_company' | 'external_company' | 'individual';
export interface ManualCustomerInput {
  name?: string;
  crNumber?: string;
  vatNumber?: string;
  contactName?: string;
  phone?: string;
  email?: string;
  nationalId?: string;
}
export interface ManualOrderInput {
  service: 'storage' | 'transport' | 'ownership';
  customerType: ManualCustomerType;
  linkedTenantCode?: string;
  customerRef?: string;
  customer?: ManualCustomerInput;
  consentChallengeId?: string;
  vehicle: { vin?: string; makeText?: string; year?: number; color?: string; plateLetters: string; plateDigits: string; plateType?: 'private' | 'transport' | 'truck' };
  priceMinor: number;
  paymentMode?: 'escrow' | 'credit' | 'pay_at_exit' | 'offline_recorded';
  notes?: string;
  invite?: boolean;
  // storage
  unit?: 'day' | 'month' | 'pkg';
  qty?: number;
  startDate?: string;
  packageId?: string;
  // transport
  fromText?: string;
  toText?: string;
  scheduledAt?: string;
  // ownership
  otType?: 'company_to_individual' | 'company_to_company' | 'mortgaged';
  sellerName?: string;
  buyerName?: string;
  contractPriceMinor?: number;
}

const OWNERSHIP_DOCS = ['buyer_id', 'seller_id', 'vehicle_registration', 'sale_contract', 'insurance', 'authorization'] as const;

/** Manual orders (wf-19): a provider creates an order for a walk-in individual
 *  (consent OTP), an unregistered company (CR verified via Wathq), or a registered
 *  company (which must confirm). The order is treated like any platform order. */
@Injectable()
export class ManualOrderService {
  constructor(
    private readonly db: DatabaseService,
    private readonly audit: AuditService,
    private readonly notifications: NotificationService,
    private readonly gateway: GatewayService,
  ) {}

  private providerTenant(): string {
    const t = currentCtx().tenantId;
    if (!t) throw new ForbiddenException({ error: 'no_provider_context' });
    return t;
  }

  /** Send the walk-in individual a consent OTP (Authentica) confirming phone + terms. */
  async requestConsent(phone: string): Promise<Row> {
    this.providerTenant();
    if (!phone?.trim()) throw new BadRequestException({ error: 'phone_required' });
    return this.db.worker(async (tx) => {
      const sent = await this.gateway.call(GatewayRoute.otpSend, { phone, purpose: 'consent' });
      const otpId = String((sent.data as Row).otpId ?? (sent.data as Row).stub ?? 'stub');
      const ch = rows(await tx.execute(sql`
        insert into otp_challenges (phone, purpose, gateway_ref, max_attempts, expires_at)
        values (${phone}, 'consent'::otp_purpose, ${otpId}, 5, now() + interval '10 minutes')
        returning id`))[0]!;
      return { challengeId: String(ch.id), maskedPhone: mask(phone), ...(DEV_MODE ? { devCode: String((sent.data as Row).devCode ?? '000000') } : {}) };
    });
  }

  /** Verify the consent OTP; the verified challenge gates individual manual orders. */
  async verifyConsent(challengeId: string, code: string): Promise<Row> {
    this.providerTenant();
    return this.db.worker(async (tx) => {
      const ch = rows(await tx.execute(sql`select id, gateway_ref, verified_at, expires_at from otp_challenges where id = ${challengeId} and purpose = 'consent' limit 1`))[0];
      if (!ch) throw new BadRequestException({ error: 'challenge_not_found' });
      if (new Date(String(ch.expires_at)).getTime() < Date.now()) throw new BadRequestException({ error: 'otp_expired' });
      const verify = await this.gateway.otpVerify(String(ch.gateway_ref), code);
      if (!(verify.data as Row).verified) {
        await tx.execute(sql`update otp_challenges set attempts = attempts + 1 where id = ${challengeId}`);
        throw new BadRequestException({ error: 'otp_mismatch' });
      }
      await tx.execute(sql`update otp_challenges set verified_at = now() where id = ${challengeId}`);
      return { challengeId, verified: true };
    });
  }

  /** Verify an external company's CR via Wathq (sets cr_verified_at on the directory row). */
  async verifyCr(customerRef: string): Promise<Row> {
    const t = this.providerTenant();
    const result = await this.db.worker(async (tx) => {
      const c = rows(await tx.execute(sql`select id, cr_number from provider_customers where ref = ${customerRef} and tenant_id = ${t} limit 1`))[0];
      if (!c) throw new NotFoundException({ error: 'customer_not_found' });
      const res = await this.gateway.call(GatewayRoute.kybCr, { cr: String(c.cr_number ?? '') });
      if (!(res.data as Row).ok) throw new BadRequestException({ error: 'cr_not_verified' });
      await tx.execute(sql`update provider_customers set cr_verified_at = now(), updated_at = now() where id = ${String(c.id)}`);
      return { ref: customerRef };
    });
    await this.audit.record({ category: 'orders', action: 'customer.cr_verify', objectType: 'provider_customer', objectRef: customerRef, result: 'ok', tenantId: t });
    return { ref: result.ref, crVerified: true };
  }

  /** Resolve the vehicle by VIN/plate. Reject if it belongs to a different owner on
   *  the platform; reuse a row already owned by this customer; otherwise create one.
   *  Exactly one of owner_customer_id / owner_tenant_id is set (vehicles_check). */
  private async resolveVehicle(tx: Transaction, v: ManualOrderInput['vehicle'], owner: { customerId?: string | null; tenantId?: string | null }): Promise<string> {
    const year = Number(v.year);
    if (!Number.isInteger(year) || year < 1980 || year > 2100) throw new BadRequestException({ error: 'vehicle_year_required' });
    const existing = rows(await tx.execute(sql`
      select id, owner_user_id, owner_tenant_id, owner_customer_id from vehicles
      where (${v.vin ?? null}::text is not null and vin = ${v.vin ?? null})
         or (plate_letters = ${v.plateLetters} and plate_digits = ${v.plateDigits})
      limit 1`))[0];
    if (existing) {
      const sameOwner =
        (owner.customerId && String(existing.owner_customer_id) === owner.customerId) ||
        (owner.tenantId && String(existing.owner_tenant_id) === owner.tenantId);
      if (!sameOwner) throw new BadRequestException({ error: 'vehicle_owned_by_other', hint: 'transfer_required' });
      return String(existing.id);
    }
    const created = rows(await tx.execute(sql`
      insert into vehicles (owner_tenant_id, owner_customer_id, make_text, year, color, vin, plate_letters, plate_digits, plate_type, status)
      values (${owner.tenantId ?? null}, ${owner.customerId ?? null}, ${v.makeText ?? null}, ${year}, ${v.color ?? null}, ${v.vin ?? null}, ${v.plateLetters}, ${v.plateDigits}, ${(v.plateType ?? 'private')}::plate_type, 'with_owner')
      returning id`))[0]!;
    return String(created.id);
  }

  /** Resolve/create the provider_customer directory row for ext/individual customers. */
  private async resolveCustomer(tx: Transaction, t: string, input: ManualOrderInput): Promise<Row> {
    if (input.customerRef) {
      const c = rows(await tx.execute(sql`select id, ref, kind, name, phone, cr_verified_at, phone_verified_at from provider_customers where ref = ${input.customerRef} and tenant_id = ${t} limit 1`))[0];
      if (!c) throw new NotFoundException({ error: 'customer_not_found' });
      return c;
    }
    const kind = input.customerType === 'external_company' ? 'external_company' : 'individual';
    const cust = input.customer ?? {};
    if (!cust.name?.trim()) throw new BadRequestException({ error: 'customer_name_required' });
    // provider-scoped EX-#### directory code (CLAUDE.md §5)
    const nextN = Number(rows(await tx.execute(sql`select coalesce(max((regexp_replace(ref, '\\D', '', 'g'))::int), 0) + 1 as n from provider_customers where tenant_id = ${t} and ref like 'EX-%'`))[0]?.n ?? 1);
    const ref = `EX-${String(nextN).padStart(4, '0')}`;
    const created = rows(await tx.execute(sql`
      insert into provider_customers (tenant_id, ref, kind, name, cr_number, vat_number, national_id_last4, contact_name, phone, invite_status)
      values (${t}, ${ref}, ${kind}, ${cust.name}, ${cust.crNumber ?? null}, ${cust.vatNumber ?? null}, ${cust.nationalId ? cust.nationalId.replace(/\D/g, '').slice(-4) : null}, ${cust.contactName ?? cust.name}, ${cust.phone ?? null}, 'none')
      returning id, ref, kind, name, phone, cr_verified_at, phone_verified_at`))[0]!;
    return created;
  }

  async create(input: ManualOrderInput): Promise<Row> {
    const t = this.providerTenant();
    const userId = currentCtx().userId ?? null;
    const net = Number(input.priceMinor);
    if (!Number.isInteger(net) || net < 0) throw new BadRequestException({ error: 'invalid_price' });
    const vat = vatMinor(net);

    const result = await this.db.worker(async (tx) => {
      // ---- customer gating ----
      let customerKind: 'company' | 'external';
      let clientTenantId: string | null = null;
      let providerCustomerId: string | null = null;
      let confirmation: 'not_required' | 'pending' = 'not_required';
      let nameSnapshot: string | null = null;
      let phoneMasked: string | null = null;
      let notifyUser: string | null = null;

      if (input.customerType === 'registered_company') {
        const tn = rows(await tx.execute(sql`select id, name from tenants where code = ${input.linkedTenantCode ?? ''} and type = 'company' limit 1`))[0];
        if (!tn) throw new BadRequestException({ error: 'registered_company_not_found' });
        customerKind = 'company';
        clientTenantId = String(tn.id);
        confirmation = 'pending';
        nameSnapshot = String(tn.name);
        notifyUser = String(rows(await tx.execute(sql`select user_id from memberships where tenant_id = ${String(tn.id)} order by created_at limit 1`))[0]?.user_id ?? '') || null;
      } else {
        const c = await this.resolveCustomer(tx, t, input);
        providerCustomerId = String(c.id);
        customerKind = 'external';
        nameSnapshot = String(c.name);
        phoneMasked = c.phone ? mask(String(c.phone)) : null;
        if (input.customerType === 'external_company' && !c.cr_verified_at) throw new BadRequestException({ error: 'cr_verification_required' });
        if (input.customerType === 'individual') {
          const ch = input.consentChallengeId
            ? rows(await tx.execute(sql`select verified_at from otp_challenges where id = ${input.consentChallengeId} and purpose = 'consent' limit 1`))[0]
            : undefined;
          if (!ch?.verified_at) throw new BadRequestException({ error: 'consent_required' });
          if (!c.phone_verified_at) await tx.execute(sql`update provider_customers set phone_verified_at = now() where id = ${providerCustomerId}`);
        }
      }

      const vehicleId = await this.resolveVehicle(tx, input.vehicle, { customerId: providerCustomerId, tenantId: clientTenantId });
      const paymentMode = input.paymentMode ?? (input.customerType === 'registered_company' ? 'credit' : input.service === 'storage' ? 'pay_at_exit' : 'escrow');
      // registered company must confirm first → awaiting_customer; else provider has accepted it
      const status = confirmation === 'pending' ? 'awaiting_customer' : 'accepted';

      const order = rows(await tx.execute(sql`
        insert into orders (service, source, customer_kind, client_tenant_id, provider_tenant_id, provider_customer_id, vehicle_id,
                            status, payment_mode, customer_confirmation, created_by_provider, customer_name_snapshot, customer_phone_masked,
                            price_minor, vat_minor, total_minor, scheduled_at, created_by)
        values (${input.service}::service_kind, 'provider_manual', ${customerKind}::customer_kind, ${clientTenantId}, ${t}, ${providerCustomerId}, ${vehicleId},
                ${status}::order_status, ${paymentMode}::payment_mode, ${confirmation}::customer_confirmation, true, ${nameSnapshot}, ${phoneMasked},
                ${net}, ${vat}, ${net + vat}, ${input.scheduledAt ?? input.startDate ?? null}, ${userId})
        returning id, code`))[0]!;
      const oid = String(order.id);

      // ---- service-specific child rows ----
      if (input.service === 'storage') {
        const wh = rows(await tx.execute(sql`select id from locations where owner_tenant_id = ${t} and type = 'warehouse' and status = 'active' limit 1`))[0];
        if (!wh) throw new BadRequestException({ error: 'provider_has_no_warehouse' });
        await tx.execute(sql`
          insert into storage_orders (order_id, warehouse_location_id, package_id, unit, qty, start_date, auto_renew)
          values (${oid}, ${String(wh.id)}, ${input.packageId ?? null}, ${input.unit ?? 'month'}, ${input.qty ?? 1}, ${input.startDate ?? sql`current_date`}, false)`);
      } else if (input.service === 'transport') {
        await tx.execute(sql`insert into transport_orders (order_id, vehicle_condition, notes) values (${oid}, 'runs', ${input.notes ?? null})`);
        const wh = rows(await tx.execute(sql`select id, lat, lng from locations where owner_tenant_id = ${t} and type = 'warehouse' and status = 'active' limit 1`))[0];
        const lat = wh?.lat ?? 24.7136;
        const lng = wh?.lng ?? 46.6753;
        await tx.execute(sql`insert into transport_stops (order_id, seq, role, kind, address, lat, lng, otp_required) values (${oid}, 1, 'pickup', 'address', ${input.fromText ?? null}, ${lat}, ${lng}, false)`);
        await tx.execute(sql`insert into transport_stops (order_id, seq, role, kind, location_id, address, lat, lng, otp_required) values (${oid}, 2, 'final', ${wh ? 'warehouse' : 'address'}, ${wh ? String(wh.id) : null}, ${input.toText ?? null}, ${lat}, ${lng}, true)`);
      } else {
        await tx.execute(sql`
          insert into ownership_transfers (order_id, type, seller_name, buyer_name, contract_price_minor, status)
          values (${oid}, ${input.otType ?? 'company_to_individual'}, ${input.sellerName ?? nameSnapshot}, ${input.buyerName ?? null}, ${input.contractPriceMinor ?? null}, 'documents')`);
        for (const d of OWNERSHIP_DOCS) {
          await tx.execute(sql`insert into ownership_documents (order_id, doc_key, status) values (${oid}, ${d}, 'missing')`);
        }
      }

      await tx.execute(sql`insert into order_status_history (order_id, from_status, to_status, actor_user_id, note) values (${oid}, 'draft', ${status}::order_status, ${userId}, ${`manual order (${input.customerType})`})`);
      await tx.execute(sql`insert into vehicle_events (vehicle_id, type, ref_type, ref_id, ref_code, actor_user_id, data) values (${vehicleId}, ${`${input.service}.manual`}, 'order', ${oid}, ${String(order.code)}, ${userId}, '{}'::jsonb)`);

      // notify the registered company that an order awaits its confirmation
      if (notifyUser) {
        await this.notifications.emit(tx, notifyUser, 'order.placed', 'طلب بانتظار تأكيدكم', `أنشأ المزوّد طلباً (${String(order.code)}) لحسابكم ويحتاج تأكيدكم قبل بدء الاحتساب.`, `/c/orders/${String(order.code)}`, String(order.code));
      }
      if (input.invite && providerCustomerId) {
        await tx.execute(sql`update provider_customers set invite_status = 'sent', invited_at = now() where id = ${providerCustomerId} and invite_status = 'none'`);
      }
      return { code: String(order.code), status, confirmation };
    });

    await this.audit.record({ category: 'orders', action: 'order.manual_create', objectType: 'order', objectRef: result.code, result: 'ok', tenantId: t, details: input.customerType });
    return { code: result.code, status: result.status, customerConfirmation: result.confirmation, totalMinor: net + vat };
  }

  /** The registered company confirms (or rejects) a provider-created manual order
   *  before billing starts (wf-19). Runs as the company (client_tenant). */
  async respond(code: string, accept: boolean): Promise<Row> {
    const t = currentCtx().tenantId;
    const userId = currentCtx().userId ?? null;
    if (!t) throw new ForbiddenException({ error: 'no_company_context' });
    const result = await this.db.worker(async (tx) => {
      const o = rows(await tx.execute(sql`select id, code, status, client_tenant_id, customer_confirmation from orders where code = ${code} limit 1`))[0];
      if (!o) throw new NotFoundException({ error: 'order_not_found' });
      if (String(o.client_tenant_id) !== t) throw new ForbiddenException({ error: 'not_your_order' });
      if (o.customer_confirmation !== 'pending') throw new BadRequestException({ error: 'not_pending_confirmation', state: o.customer_confirmation });
      const to = accept ? 'accepted' : 'rejected';
      await tx.execute(sql`update orders set customer_confirmation = ${accept ? 'confirmed' : 'rejected'}::customer_confirmation, status = ${to}::order_status where id = ${String(o.id)}`);
      await tx.execute(sql`insert into order_status_history (order_id, from_status, to_status, actor_user_id, note) values (${String(o.id)}, ${String(o.status)}::order_status, ${to}::order_status, ${userId}, ${accept ? 'company confirmed manual order' : 'company rejected manual order'})`);
      return { code: String(o.code), to };
    });
    await this.audit.record({ category: 'orders', action: accept ? 'order.manual_confirm' : 'order.manual_reject', objectType: 'order', objectRef: code, result: 'ok', tenantId: t });
    return { code: result.code, status: result.to };
  }
}
