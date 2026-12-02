import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { sql } from '@caraj/db';
import { assertTransition, type OrderStatus } from '@caraj/domain';
import { DatabaseService } from '../database/database.service';
import { currentCtx } from '../database/context';
import { AuditService } from '../tenancy/audit.service';
import { NotificationService } from '../notifications/notification.service';

type Row = Record<string, unknown>;
const rows = (r: unknown): Row[] => r as Row[];

/** Provider-side order workflow (wf-04): accept/decline the 15-minute offer and
 *  assign a driver + truck. Transitions go through the domain state machine. */
@Injectable()
export class OrderWorkflowService {
  constructor(
    private readonly db: DatabaseService,
    private readonly audit: AuditService,
    private readonly notifications: NotificationService,
  ) {}

  /** Load the order for a provider action, enforcing provider ownership. */
  private async loadProviderOrder(tx: Parameters<Parameters<DatabaseService['worker']>[0]>[0], code: string): Promise<Row> {
    const tenantId = currentCtx().tenantId;
    if (!tenantId) throw new ForbiddenException({ error: 'no_provider_context' });
    const order = rows(await tx.execute(sql`select id, code, status, provider_tenant_id, vehicle_id from orders where code = ${code} limit 1`))[0];
    if (!order) throw new NotFoundException({ error: 'order_not_found' });
    if (String(order.provider_tenant_id) !== tenantId) throw new ForbiddenException({ error: 'not_your_order' });
    return order;
  }

  private async transition(tx: Parameters<Parameters<DatabaseService['worker']>[0]>[0], order: Row, to: OrderStatus, note: string): Promise<void> {
    assertTransition(order.status as OrderStatus, to);
    await tx.execute(sql`update orders set status = ${to}::order_status where id = ${String(order.id)}`);
    await tx.execute(sql`insert into order_status_history (order_id, from_status, to_status, actor_user_id, note) values (${String(order.id)}, ${order.status as string}::order_status, ${to}::order_status, ${currentCtx().userId ?? null}, ${note})`);
  }

  /** Accept the open 15-minute offer → order accepted. */
  async accept(code: string): Promise<Row> {
    const result = await this.db.worker(async (tx) => {
      const order = await this.loadProviderOrder(tx, code);
      const offer = rows(await tx.execute(sql`select id, expires_at from order_offers where order_id = ${String(order.id)} and provider_tenant_id = ${String(order.provider_tenant_id)} and status = 'offered' order by created_at desc limit 1`))[0];
      if (!offer) throw new BadRequestException({ error: 'no_open_offer' });
      if (new Date(String(offer.expires_at)).getTime() < Date.now()) {
        await tx.execute(sql`update order_offers set status = 'expired' where id = ${String(offer.id)}`);
        await this.transition(tx, order, 'expired', 'offer expired');
        throw new BadRequestException({ error: 'offer_expired' });
      }
      await tx.execute(sql`update order_offers set status = 'accepted', responded_at = now(), responded_by = ${currentCtx().userId ?? null} where id = ${String(offer.id)}`);
      await this.transition(tx, order, 'accepted', 'provider accepted');
      const cust = rows(await tx.execute(sql`select customer_user_id from orders where id = ${String(order.id)}`))[0];
      if (cust?.customer_user_id) await this.notifications.emit(tx, String(cust.customer_user_id), 'order.accepted', 'قُبل طلبك', `قبل المزوّد طلبك ${String(order.code)} — سيُسنَد سائق قريباً.`, `/orders/${String(order.code)}`, String(order.code));
      return { code: order.code };
    });
    await this.audit.record({ category: 'orders', action: 'order.accept', objectType: 'order', objectRef: code, result: 'ok', tenantId: currentCtx().tenantId ?? undefined });
    return { code: result.code, status: 'accepted' };
  }

  /** Decline the offer → order rejected (re-offer to next provider is a later job). */
  async decline(code: string, reason?: string): Promise<Row> {
    const result = await this.db.worker(async (tx) => {
      const order = await this.loadProviderOrder(tx, code);
      const offer = rows(await tx.execute(sql`select id from order_offers where order_id = ${String(order.id)} and status = 'offered' order by created_at desc limit 1`))[0];
      if (offer) await tx.execute(sql`update order_offers set status = 'declined', responded_at = now(), responded_by = ${currentCtx().userId ?? null} where id = ${String(offer.id)}`);
      await this.transition(tx, order, 'rejected', reason ?? 'provider declined');
      return { code: order.code };
    });
    await this.audit.record({ category: 'orders', action: 'order.decline', objectType: 'order', objectRef: code, result: 'ok', reason, tenantId: currentCtx().tenantId ?? undefined });
    return { code: result.code, status: 'rejected' };
  }

  /** Assign a driver + truck → order assigned. A driver may not hold two active
   *  single-car tasks (unless the truck is a multi-car carrier). */
  async assign(code: string, driverUserId: string, truckId?: string): Promise<Row> {
    const result = await this.db.worker(async (tx) => {
      const order = await this.loadProviderOrder(tx, code);
      const driver = rows(await tx.execute(sql`select user_id, truck_id, status from driver_profiles where tenant_id = ${String(order.provider_tenant_id)} and user_id = ${driverUserId} limit 1`))[0];
      if (!driver) throw new BadRequestException({ error: 'driver_not_in_fleet' });
      if (driver.status !== 'active') throw new BadRequestException({ error: 'driver_not_active' });

      const truck = truckId ?? (driver.truck_id ? String(driver.truck_id) : null);
      const carrier = truck
        ? Number((rows(await tx.execute(sql`select capacity from trucks where id = ${truck} and tenant_id = ${String(order.provider_tenant_id)} limit 1`))[0]?.capacity ?? 1)) > 1
        : false;
      if (!carrier) {
        const active = rows(await tx.execute(sql`select 1 from transport_assignments where driver_user_id = ${driverUserId} and released_at is null limit 1`))[0];
        if (active) throw new BadRequestException({ error: 'driver_has_active_task' });
      }

      await tx.execute(sql`insert into transport_assignments (order_id, driver_user_id, truck_id, assigned_by) values (${String(order.id)}, ${driverUserId}, ${truck}, ${currentCtx().userId ?? null})`);
      await this.transition(tx, order, 'assigned', 'driver assigned');
      return { code: order.code };
    });
    await this.audit.record({ category: 'orders', action: 'order.assign', objectType: 'order', objectRef: code, result: 'ok', tenantId: currentCtx().tenantId ?? undefined });
    return { code: result.code, status: 'assigned' };
  }

  /** Sweep: expire offers past their 15-minute window (BullMQ job `offer.expire`, wf-04).
   *  Each expired offer flips its order back for re-offer / to expired. Runs as the system. */
  async expireOverdueOffers(): Promise<Row> {
    const expired = await this.db.worker(async (tx) => {
      const offers = rows(await tx.execute(sql`select o.id as offer_id, ord.id as order_id, ord.status, ord.code from order_offers o join orders ord on ord.id = o.order_id where o.status = 'offered' and o.expires_at < now()`));
      for (const o of offers) {
        await tx.execute(sql`update order_offers set status = 'expired' where id = ${String(o.offer_id)}`);
        if (o.status === 'pending_provider') {
          await tx.execute(sql`update orders set status = 'expired' where id = ${String(o.order_id)}`);
          await tx.execute(sql`insert into order_status_history (order_id, from_status, to_status, note) values (${String(o.order_id)}, 'pending_provider', 'expired', 'offer window elapsed')`);
        }
      }
      return offers.length;
    });
    return { expired };
  }

  /** Provider fleet for the assignment picker. */
  drivers(): Promise<Row[]> {
    return this.db.app((tx) =>
      tx
        .execute(sql`
          select dp.user_id, u.name, dp.status, dp.online, dp.truck_id,
                 (select 1 from transport_assignments a where a.driver_user_id = dp.user_id and a.released_at is null limit 1) as busy
          from driver_profiles dp join users u on u.id = dp.user_id
          where dp.tenant_id = app.current_tenant() order by dp.status, u.name`)
        .then(rows),
    );
  }

  trucks(): Promise<Row[]> {
    return this.db.app((tx) =>
      tx.execute(sql`select id, plate_letters, plate_digits, kind, capacity, status from trucks where tenant_id = app.current_tenant() order by status, plate_letters`).then(rows),
    );
  }
}
