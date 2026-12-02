import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { sql } from '@caraj/db';
import { CANCELLABLE, vatMinor, type OrderStatus } from '@caraj/domain';
import { divRoundHalfUp } from '@caraj/domain';
import { DatabaseService } from '../database/database.service';
import { currentCtx } from '../database/context';
import { AuditService } from '../tenancy/audit.service';
import { PaymentService } from '../money/payment.service';

type Row = Record<string, unknown>;
const rows = (r: unknown): Row[] => r as Row[];

/** Cancellation fee policy (wf-20), basis points of the order price. Configurable;
 *  defaults: free before the provider accepts, 10% once accepted, 25% once assigned. */
const CANCEL_FEE_BP: Partial<Record<OrderStatus, number>> = {
  draft: 0,
  awaiting_approval: 0,
  awaiting_customer: 0,
  pending_provider: 0,
  accepted: 1000,
  assigned: 2500,
};

/** Customer order actions (wf-20): reschedule (free before assignment) and cancel
 *  (policy fee applies). Ownership is enforced by the order's customer. */
@Injectable()
export class CustomerOrderService {
  constructor(
    private readonly db: DatabaseService,
    private readonly audit: AuditService,
    private readonly payments: PaymentService,
  ) {}

  private async loadOwnedOrder(tx: Parameters<Parameters<DatabaseService['worker']>[0]>[0], code: string): Promise<Row> {
    const ctx = currentCtx();
    if (!ctx.userId) throw new ForbiddenException({ error: 'no_session' });
    const order = rows(await tx.execute(sql`select id, code, status, price_minor, client_tenant_id, customer_user_id from orders where code = ${code} limit 1`))[0];
    if (!order) throw new NotFoundException({ error: 'order_not_found' });
    const ownsAsCompany = ctx.tenantId && String(order.client_tenant_id) === ctx.tenantId;
    const ownsAsIndividual = !ctx.tenantId && String(order.customer_user_id) === ctx.userId;
    if (!ownsAsCompany && !ownsAsIndividual) throw new ForbiddenException({ error: 'not_your_order' });
    return order;
  }

  /** Quote the cancellation (fee + refund) without cancelling. */
  async cancelQuote(code: string): Promise<Row> {
    return this.db.app(async (tx) => {
      const order = await this.loadOwnedOrder(tx, code);
      const status = order.status as OrderStatus;
      if (!CANCELLABLE.has(status)) throw new BadRequestException({ error: 'not_cancellable', status });
      const price = Number(order.price_minor);
      const feeNet = divRoundHalfUp(price * (CANCEL_FEE_BP[status] ?? 0), 10_000);
      const feeMinor = feeNet + vatMinor(feeNet);
      const total = Number((rows(await tx.execute(sql`select total_minor from orders where id = ${String(order.id)}`))[0]?.total_minor ?? 0));
      return { cancellable: true, feeMinor, refundMinor: Math.max(0, total - feeMinor), status };
    });
  }

  async cancel(code: string, reason?: string): Promise<Row> {
    const result = await this.db.worker(async (tx) => {
      const order = await this.loadOwnedOrder(tx, code);
      const status = order.status as OrderStatus;
      if (!CANCELLABLE.has(status)) throw new BadRequestException({ error: 'not_cancellable', status });
      const price = Number(order.price_minor);
      const feeNet = divRoundHalfUp(price * (CANCEL_FEE_BP[status] ?? 0), 10_000);
      const feeMinor = feeNet + vatMinor(feeNet);

      await tx.execute(sql`update orders set status = 'cancelled', cancel_reason = ${reason ?? null}, cancel_fee_minor = ${feeMinor}, cancelled_at = now() where id = ${String(order.id)}`);
      await tx.execute(sql`insert into order_status_history (order_id, from_status, to_status, actor_user_id, note) values (${String(order.id)}, ${status}::order_status, 'cancelled', ${currentCtx().userId ?? null}, ${reason ?? 'customer cancelled'})`);
      await tx.execute(sql`update order_offers set status = 'withdrawn' where order_id = ${String(order.id)} and status = 'offered'`);
      await tx.execute(sql`update transport_assignments set released_at = now() where order_id = ${String(order.id)} and released_at is null`);

      // refund escrow minus the cancellation fee → wallet (only if the order was paid)
      const paid = rows(await tx.execute(sql`select 1 from payments where order_id = ${String(order.id)} and status = 'captured' limit 1`))[0];
      if (paid) {
        const total = Number((rows(await tx.execute(sql`select total_minor from orders where id = ${String(order.id)}`))[0]?.total_minor ?? 0));
        await this.payments.refundToWallet(tx, { id: String(order.id), code: String(order.code), customer_user_id: order.customer_user_id ? String(order.customer_user_id) : null }, Math.max(0, total - feeMinor), 'cancellation', `refund.cancel:${String(order.code)}`);
      }
      return { code: order.code, feeMinor };
    });
    // refund (escrow minus fee) → Phase 4 ledger.
    await this.audit.record({ category: 'orders', action: 'order.cancel', objectType: 'order', objectRef: code, result: 'ok', reason, tenantId: currentCtx().tenantId ?? undefined });
    return { code: result.code, status: 'cancelled', cancelFeeMinor: result.feeMinor };
  }

  /** Reschedule the pickup window. Free before a driver is assigned. */
  async reschedule(code: string, windowStart?: string, windowEnd?: string): Promise<Row> {
    const result = await this.db.worker(async (tx) => {
      const order = await this.loadOwnedOrder(tx, code);
      const status = order.status as OrderStatus;
      if (!['pending_provider', 'accepted', 'awaiting_customer', 'awaiting_approval', 'draft'].includes(status)) {
        throw new BadRequestException({ error: 'too_late_to_reschedule', status });
      }
      await tx.execute(sql`update transport_orders set window_start = ${windowStart ?? null}, window_end = ${windowEnd ?? null} where order_id = ${String(order.id)}`);
      await tx.execute(sql`update orders set scheduled_at = ${windowStart ?? null} where id = ${String(order.id)}`);
      return { code: order.code };
    });
    await this.audit.record({ category: 'orders', action: 'order.reschedule', objectType: 'order', objectRef: code, result: 'ok', tenantId: currentCtx().tenantId ?? undefined });
    return { code: result.code, status: 'rescheduled' };
  }
}
