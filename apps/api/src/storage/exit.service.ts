import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { sql } from '@caraj/db';
import { DatabaseService } from '../database/database.service';
import { currentCtx } from '../database/context';
import { GatewayService } from '../gateway/gateway.service';
import { GatewayRoute } from '../gateway/routes';
import { AuditService } from '../tenancy/audit.service';
import { loadConfig } from '../config/config';

type Row = Record<string, unknown>;
const rows = (r: unknown): Row[] => r as Row[];
const DEV_MODE = loadConfig().gatewayMode === 'mock';

export interface ExitRequestInput {
  type: 'temporary' | 'permanent';
  reason: 'assessment' | 'auction_sale' | 'owner_request' | 'package_end' | 'trip' | 'maintenance';
  recipientName?: string;
  recipientPhone?: string;
  scheduledAt?: string;
}

/** Warehouse exits + monthly billing (wf-07). Permanent exits close the storage
 *  clock, free the bay and complete the order. Exit is blocked while arrears
 *  (amount_due) are outstanding (wf-24). */
@Injectable()
export class ExitService {
  constructor(
    private readonly db: DatabaseService,
    private readonly gateway: GatewayService,
    private readonly audit: AuditService,
  ) {}

  /** Create an exit request for a storage order (owner/provider/customer). */
  async requestExit(storageOrderCode: string, input: ExitRequestInput): Promise<Row> {
    const ctx = currentCtx();
    if (!ctx.userId) throw new ForbiddenException({ error: 'no_session' });
    const result = await this.db.worker(async (tx) => {
      const order = rows(await tx.execute(sql`select id, code, status, provider_tenant_id from orders o where o.code = ${storageOrderCode} and o.service = 'storage' limit 1`))[0];
      if (!order) throw new NotFoundException({ error: 'storage_order_not_found' });
      // arrears block permanent exit (wf-24)
      const due = rows(await tx.execute(sql`select coalesce(sum(amount_minor),0) as due from storage_renewals where order_id = ${String(order.id)} and status in ('failed','grace','daily_rate','collections')`))[0];
      const amountDue = Number(due?.due ?? 0);
      if (input.type === 'permanent' && amountDue > 0) throw new BadRequestException({ error: 'arrears_block_exit', amountDueMinor: amountDue });

      const ex = rows(
        await tx.execute(sql`
          insert into exit_requests (order_id, type, reason, recipient_name, recipient_phone, scheduled_at, amount_due_minor, created_by)
          values (${String(order.id)}, ${input.type}, ${input.reason}, ${input.recipientName ?? null}, ${input.recipientPhone ?? null}, ${input.scheduledAt ?? null}, ${amountDue}, ${ctx.userId})
          returning id`),
      )[0]!;
      return { exitId: String(ex.id), orderCode: String(order.code) };
    });
    await this.audit.record({ category: 'orders', action: 'storage.exit_request', objectType: 'order', objectRef: result.orderCode, result: 'ok', tenantId: ctx.tenantId ?? undefined });
    return { exitId: result.exitId, status: 'requested' };
  }

  /** The warehouse's exit queue (WarehouseExits). */
  exits(): Promise<Row[]> {
    return this.db.app((tx) =>
      tx
        .execute(sql`
          select e.id, e.type, e.reason, e.status, e.recipient_name, e.scheduled_at, e.amount_due_minor,
                 o.code as order_code, coalesce(v.make_text, b.name_ar) as make, mo.name_ar as model, v.year,
                 v.plate_letters, v.plate_digits, v.plate_type, (select code from bays bb where bb.id = so.bay_id) as bay
          from exit_requests e
          join orders o on o.id = e.order_id
          join storage_orders so on so.order_id = o.id
          join vehicles v on v.id = o.vehicle_id
          left join trims t on t.id = v.trim_id
          left join models mo on mo.id = t.model_id
          left join brands b on b.id = mo.brand_id
          where o.provider_tenant_id = app.current_tenant() and e.status in ('requested','prepared','handed_over')
          order by e.scheduled_at nulls last, e.created_at`)
        .then(rows),
    );
  }

  async prepare(exitId: string): Promise<Row> {
    await this.db.worker((tx) => tx.execute(sql`update exit_requests set status = 'prepared' where id = ${exitId} and status = 'requested'`));
    return { exitId, status: 'prepared' };
  }

  /** OTP to the collector at the gate. */
  async exitOtp(exitId: string): Promise<Row> {
    return this.db.worker(async (tx) => {
      const ex = rows(await tx.execute(sql`select e.id, e.recipient_phone, e.order_id from exit_requests e where e.id = ${exitId} limit 1`))[0];
      if (!ex) throw new NotFoundException({ error: 'exit_not_found' });
      const phone = String(ex.recipient_phone ?? '+966500000000');
      const sent = await this.gateway.call(GatewayRoute.otpSend, { phone, purpose: 'exit' });
      const otpId = String((sent.data as Row).otpId);
      const ch = rows(await tx.execute(sql`insert into otp_challenges (phone, purpose, ref_type, ref_id, gateway_ref, max_attempts, expires_at) values (${phone}, 'exit'::otp_purpose, 'exit_request', ${exitId}, ${otpId}, 5, now() + interval '10 minutes') returning id`))[0]!;
      return { challengeId: String(ch.id), ...(DEV_MODE ? { devCode: String((sent.data as Row).devCode ?? '') } : {}) };
    });
  }

  /** Verify OTP → exited. Permanent: free the bay + complete the order. */
  async confirmExit(exitId: string, challengeId: string, otp: string, recipientName: string): Promise<Row> {
    const ctx = currentCtx();
    const result = await this.db.worker(async (tx) => {
      const ex = rows(await tx.execute(sql`select e.id, e.type, e.reason, e.order_id from exit_requests e where e.id = ${exitId} limit 1`))[0];
      if (!ex) throw new NotFoundException({ error: 'exit_not_found' });
      const ch = rows(await tx.execute(sql`select gateway_ref, expires_at from otp_challenges where id = ${challengeId} and purpose = 'exit' limit 1`))[0];
      if (!ch) throw new BadRequestException({ error: 'challenge_not_found' });
      if (new Date(String(ch.expires_at)).getTime() < Date.now()) throw new BadRequestException({ error: 'otp_expired' });
      const verify = await this.gateway.otpVerify(String(ch.gateway_ref), otp);
      if (!(verify.data as Row).verified) throw new BadRequestException({ error: 'otp_mismatch' });
      await tx.execute(sql`update otp_challenges set verified_at = now() where id = ${challengeId}`);

      const order = rows(await tx.execute(sql`select o.id, o.code, o.vehicle_id from orders o where o.id = ${String(ex.order_id)} limit 1`))[0]!;
      const handover = rows(await tx.execute(sql`insert into handovers (order_id, kind, otp_challenge_id, recipient_name, driver_user_id) values (${String(order.id)}, 'exit', ${challengeId}, ${recipientName}, ${ctx.userId ?? null}) returning id`))[0]!;
      const permanent = ex.type === 'permanent';
      await tx.execute(sql`update exit_requests set status = ${permanent ? 'exited' : 'handed_over'}, handover_id = ${String(handover.id)} where id = ${exitId}`);

      if (permanent) {
        const so = rows(await tx.execute(sql`select bay_id from storage_orders where order_id = ${String(order.id)}`))[0];
        if (so?.bay_id) await tx.execute(sql`update bays set status = 'free' where id = ${String(so.bay_id)}`);
        await tx.execute(sql`update storage_orders set end_date = current_date where order_id = ${String(order.id)}`);
        await tx.execute(sql`update orders set status = 'completed', completed_at = now() where id = ${String(order.id)}`);
        await tx.execute(sql`insert into order_status_history (order_id, from_status, to_status, actor_user_id, note) values (${String(order.id)}, 'in_progress', 'completed', ${ctx.userId ?? null}, 'permanent exit')`);
      } else {
        const so = rows(await tx.execute(sql`select bay_id from storage_orders where order_id = ${String(order.id)}`))[0];
        if (so?.bay_id) await tx.execute(sql`update bays set status = 'out_temporarily' where id = ${String(so.bay_id)}`);
      }
      await tx.execute(sql`insert into vehicle_events (vehicle_id, type, ref_type, ref_id, ref_code, actor_user_id, data) values (${String(order.vehicle_id)}, ${permanent ? 'exit.final' : 'exit.temporary'}, 'order', ${String(order.id)}, ${String(order.code)}, ${ctx.userId ?? null}, '{}'::jsonb)`);
      return { orderCode: String(order.code), type: ex.type as string };
    });
    await this.audit.record({ category: 'orders', action: 'storage.exit', objectType: 'order', objectRef: result.orderCode, result: 'ok', tenantId: ctx.tenantId ?? undefined });
    return { orderCode: result.orderCode, status: result.type === 'permanent' ? 'exited' : 'handed_over' };
  }

  /** Monthly billing: per-client aggregate (WarehouseExits billing tab). Runs as the
   *  system with an explicit provider filter so client (company) names resolve across
   *  tenants; individuals are grouped as «أفراد». */
  monthlyBilling(): Promise<Row[]> {
    const tenantId = currentCtx().tenantId;
    if (!tenantId) throw new ForbiddenException({ error: 'no_provider_context' });
    return this.db.worker((tx) =>
      tx
        .execute(sql`
          select case when o.customer_kind = 'individual' then 'أفراد' else coalesce(ct.name, 'عملاء خارجيون') end as client,
                 bool_or(o.customer_kind = 'individual') as individuals,
                 count(*) as vehicles,
                 sum(greatest(1, (coalesce(so.end_date, current_date) - so.start_date))) as storage_days,
                 sum(o.total_minor) as total_minor
          from orders o
          join storage_orders so on so.order_id = o.id
          left join tenants ct on ct.id = o.client_tenant_id
          where o.service = 'storage' and o.provider_tenant_id = ${tenantId}
          group by case when o.customer_kind = 'individual' then 'أفراد' else coalesce(ct.name, 'عملاء خارجيون') end
          order by total_minor desc`)
        .then(rows),
    );
  }
}
