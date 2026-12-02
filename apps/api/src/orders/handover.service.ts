import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { sql } from '@caraj/db';
import { assertTransition } from '@caraj/domain';
import { DatabaseService } from '../database/database.service';
import { currentCtx } from '../database/context';
import { GatewayService } from '../gateway/gateway.service';
import { GatewayRoute } from '../gateway/routes';
import { AuditService } from '../tenancy/audit.service';
import { NotificationService } from '../notifications/notification.service';
import { PaymentService } from '../money/payment.service';
import { InvoiceService } from '../money/invoice.service';
import { loadConfig } from '../config/config';

type Row = Record<string, unknown>;
const rows = (r: unknown): Row[] => r as Row[];
const DEV_MODE = loadConfig().gatewayMode === 'mock';

/** OTP handover + certificate (wf-04). The recipient gets an SMS OTP; the driver
 *  enters it and captures the signature; on confirm the handover certificate (HC…)
 *  is issued, the order completes and a delivery event is written. The escrow→
 *  provider-payable ledger move is wired in Phase 4 (money). */
@Injectable()
export class HandoverService {
  constructor(
    private readonly db: DatabaseService,
    private readonly gateway: GatewayService,
    private readonly audit: AuditService,
    private readonly payments: PaymentService,
    private readonly invoices: InvoiceService,
    private readonly notifications: NotificationService,
  ) {}

  private async loadDriverOrder(tx: Parameters<Parameters<DatabaseService['worker']>[0]>[0], code: string): Promise<Row> {
    const userId = currentCtx().userId;
    if (!userId) throw new ForbiddenException({ error: 'no_session' });
    const order = rows(
      await tx.execute(sql`
        select o.id, o.code, o.status, o.vehicle_id, o.provider_tenant_id,
               (select id from transport_stops s where s.order_id = o.id order by s.seq desc limit 1) as final_stop_id,
               (select coalesce(s.contact_phone, o.customer_phone_masked) from transport_stops s where s.order_id = o.id order by s.seq desc limit 1) as recipient_phone
        from orders o join transport_assignments a on a.order_id = o.id and a.released_at is null
        where o.code = ${code} and a.driver_user_id = ${userId} limit 1`),
    )[0];
    if (!order) throw new NotFoundException({ error: 'task_not_found' });
    return order;
  }

  /** Send the recipient an OTP (wf-04 SMS template). */
  async requestOtp(code: string): Promise<Row> {
    return this.db.worker(async (tx) => {
      const order = await this.loadDriverOrder(tx, code);
      if (order.status !== 'in_progress') throw new BadRequestException({ error: 'not_in_progress' });
      const phone = String(order.recipient_phone ?? '+966500000000');
      const sent = await this.gateway.call(GatewayRoute.otpSend, { phone, purpose: 'handover' });
      const otpId = String((sent.data as Row).otpId);
      const challenge = rows(
        await tx.execute(sql`
          insert into otp_challenges (phone, purpose, ref_type, ref_id, gateway_ref, max_attempts, expires_at)
          values (${phone}, 'handover'::otp_purpose, 'transport_stop', ${order.final_stop_id ? String(order.final_stop_id) : null}, ${otpId}, 5, now() + interval '10 minutes')
          returning id`),
      )[0]!;
      return {
        challengeId: String(challenge.id),
        maskedPhone: phone.replace(/(\d{3})\d+(\d{2})/, '$1•••$2'),
        ...(DEV_MODE ? { devCode: String((sent.data as Row).devCode ?? '') } : {}),
      };
    });
  }

  /** Verify the OTP, capture the signature, issue the certificate and complete the order. */
  async confirm(code: string, challengeId: string, otp: string, recipientName: string, signatureFileId?: string): Promise<Row> {
    if (!recipientName?.trim()) throw new BadRequestException({ error: 'recipient_name_required' });
    const result = await this.db.worker(async (tx) => {
      const order = await this.loadDriverOrder(tx, code);
      if (order.status !== 'in_progress') throw new BadRequestException({ error: 'not_in_progress' });
      const ch = rows(await tx.execute(sql`select id, gateway_ref, verified_at, expires_at from otp_challenges where id = ${challengeId} and purpose = 'handover' limit 1`))[0];
      if (!ch) throw new BadRequestException({ error: 'challenge_not_found' });
      if (new Date(String(ch.expires_at)).getTime() < Date.now()) throw new BadRequestException({ error: 'otp_expired' });

      const verify = await this.gateway.otpVerify(String(ch.gateway_ref), otp);
      if (!(verify.data as Row).verified) {
        await tx.execute(sql`update otp_challenges set attempts = attempts + 1 where id = ${challengeId}`);
        throw new BadRequestException({ error: 'otp_mismatch' });
      }
      await tx.execute(sql`update otp_challenges set verified_at = now() where id = ${challengeId}`);

      const handover = rows(
        await tx.execute(sql`
          insert into handovers (order_id, stop_id, kind, otp_challenge_id, recipient_name, signature_file_id, driver_user_id)
          values (${String(order.id)}, ${order.final_stop_id ? String(order.final_stop_id) : null}, 'delivery', ${challengeId}, ${recipientName}, ${signatureFileId ?? null}, ${currentCtx().userId ?? null})
          returning id`),
      )[0]!;
      const cert = rows(
        await tx.execute(sql`insert into handover_certificates (handover_id, order_id) values (${String(handover.id)}, ${String(order.id)}) returning code, verify_token`),
      )[0]!;

      if (order.final_stop_id) await tx.execute(sql`update transport_stops set arrived_at = coalesce(arrived_at, now()), departed_at = now() where id = ${String(order.final_stop_id)}`);
      await tx.execute(sql`insert into vehicle_events (vehicle_id, type, ref_type, ref_id, ref_code, actor_user_id, data) values (${String(order.vehicle_id)}, 'delivery.done', 'order', ${String(order.id)}, ${String(order.code)}, ${currentCtx().userId ?? null}, ${sql.raw(`'{"certificate":"${String(cert.code)}"}'::jsonb`)})`);

      // in_progress → delivered → completed
      assertTransition('in_progress', 'delivered');
      await tx.execute(sql`update orders set status = 'delivered' where id = ${String(order.id)}`);
      await tx.execute(sql`insert into order_status_history (order_id, from_status, to_status, actor_user_id, note) values (${String(order.id)}, 'in_progress', 'delivered', ${currentCtx().userId ?? null}, 'recipient OTP + signature')`);
      assertTransition('delivered', 'completed');
      await tx.execute(sql`update orders set status = 'completed', completed_at = now() where id = ${String(order.id)}`);
      const custH = rows(await tx.execute(sql`select customer_user_id from orders where id = ${String(order.id)}`))[0];
      if (custH?.customer_user_id) await this.notifications.emit(tx, String(custH.customer_user_id), 'handover.done', 'تم تسليم سيارتك', `صدرت شهادة التسليم ${String(cert.code)} لطلبك ${String(order.code)}.`, `/orders/${String(order.code)}`, String(order.code));
      await tx.execute(sql`insert into order_status_history (order_id, from_status, to_status, actor_user_id, note) values (${String(order.id)}, 'delivered', 'completed', ${currentCtx().userId ?? null}, 'handover certificate issued')`);
      // release transport assignment
      await tx.execute(sql`update transport_assignments set released_at = now() where order_id = ${String(order.id)} and released_at is null`);

      // release escrow → provider payable + platform revenue + VAT (only if the order was paid)
      const paid = rows(await tx.execute(sql`select 1 from payments where order_id = ${String(order.id)} and status = 'captured' limit 1`))[0];
      if (paid) {
        const money = rows(await tx.execute(sql`select total_minor, price_minor, vat_minor, platform_fee_minor, platform_fee_vat_minor, provider_tenant_id from orders where id = ${String(order.id)}`))[0]!;
        await this.payments.releaseEscrow(tx, {
          id: String(order.id), code: String(order.code),
          total_minor: Number(money.total_minor), price_minor: Number(money.price_minor), vat_minor: Number(money.vat_minor),
          platform_fee_minor: Number(money.platform_fee_minor), platform_fee_vat_minor: Number(money.platform_fee_vat_minor),
          provider_tenant_id: String(money.provider_tenant_id),
        });
      }

      return { code: String(order.code), certificateCode: String(cert.code), verifyToken: String(cert.verify_token) };
    });

    // issue the customer tax invoice (IN + ZATCA) now the order is completed + paid
    await this.invoices.issueForOrder(result.code).catch(() => undefined);
    // notify customer (Resend mock).
    await this.gateway.emailSend('customer', 'handover_certificate', { orderCode: result.code, certificate: result.certificateCode });
    await this.audit.record({ category: 'orders', action: 'order.handover', objectType: 'order', objectRef: result.code, result: 'ok', tenantId: currentCtx().tenantId ?? undefined });
    return { code: result.code, status: 'completed', certificate: result.certificateCode };
  }

  /** Public certificate verification (QR → /certificates/:code?t=token). */
  certificate(code: string, token: string): Promise<Row> {
    return this.db.worker(async (tx) => {
      const cert = rows(
        await tx.execute(sql`
          select hc.code, hc.issued_at, o.code as order_code, o.service, o.total_minor,
                 coalesce(v.make_text, b.name_ar) as make, mo.name_ar as model, v.year, v.plate_letters, v.plate_digits, v.plate_type, v.vin,
                 h.recipient_name, p.name as provider_name,
                 (select coalesce(l.name, s.address, 'موقع على الخريطة') from transport_stops s left join locations l on l.id = s.location_id where s.order_id = o.id order by s.seq asc limit 1) as from_label,
                 (select coalesce(l.name, s.address, 'موقع على الخريطة') from transport_stops s left join locations l on l.id = s.location_id where s.order_id = o.id order by s.seq desc limit 1) as to_label
          from handover_certificates hc
          join orders o on o.id = hc.order_id
          join handovers h on h.id = hc.handover_id
          join vehicles v on v.id = o.vehicle_id
          left join trims t on t.id = v.trim_id
          left join models mo on mo.id = t.model_id
          left join brands b on b.id = mo.brand_id
          join tenants p on p.id = o.provider_tenant_id
          where hc.code = ${code} and hc.verify_token = ${token} limit 1`),
      )[0];
      if (!cert) throw new NotFoundException({ error: 'certificate_not_found' });
      return cert;
    });
  }
}
