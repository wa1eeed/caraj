import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { sql, type Transaction } from '@caraj/db';
import { divRoundHalfUp } from '@caraj/domain';
import { DatabaseService } from '../database/database.service';
import { currentCtx } from '../database/context';
import { AuditService } from '../tenancy/audit.service';
import { NotificationService } from '../notifications/notification.service';
import { LedgerService } from '../money/ledger.service';

type Row = Record<string, unknown>;
const rows = (r: unknown): Row[] => r as Row[];

const GRACE_DAYS = 3; // wf-24: 3-day grace after a failed auto-renew
const DAILY_LATE_BP = 100; // then a daily late rate: 1% of the period amount per day

/** Storage auto-renew + dunning (wf-24). On the renewal date the saved method is
 *  charged; on failure the order enters a 3-day grace, then a daily late rate, with
 *  reminders. Permanent exit stays blocked (ExitService) until arrears are settled. */
@Injectable()
export class RenewalService {
  constructor(
    private readonly db: DatabaseService,
    private readonly audit: AuditService,
    private readonly notifications: NotificationService,
    private readonly ledger: LedgerService,
  ) {}

  /** Try to collect a renewal from the customer's wallet (the saved method, mocked).
   *  Returns true if collected. */
  private async collect(tx: Transaction, renewal: Row, customerUserId: string): Promise<boolean> {
    const amount = Number(renewal.amount_minor);
    const balance = await this.ledger.walletBalance(customerUserId);
    if (balance < amount) return false;
    await this.ledger.post(tx, {
      kind: 'storage.renewal',
      idempotencyKey: `renewal:${String(renewal.id)}`,
      refType: 'storage_renewal',
      refId: String(renewal.id),
      postings: [
        { account: { ownerType: 'user', ownerId: customerUserId, kind: 'wallet' }, debitMinor: amount },
        { account: { ownerType: 'tenant', ownerId: String(renewal.provider_tenant_id), kind: 'payable' }, creditMinor: amount },
      ],
    });
    return true;
  }

  private dueRenewals(tx: Transaction, today: string): Promise<Row[]> {
    return tx.execute(sql`
      select sr.*, o.customer_user_id, o.provider_tenant_id, o.code as order_code
      from storage_renewals sr join orders o on o.id = sr.order_id
      where (sr.status = 'scheduled' and sr.period_start <= ${today})
         or sr.status in ('failed', 'grace', 'daily_rate')
      order by sr.period_start`).then(rows);
  }

  /** Dunning sweep (BullMQ/cron job logic; platform-guarded endpoint). Pass `today`
   *  to simulate day N; defaults to the current date. */
  async runRenewals(today?: string): Promise<Row> {
    const day = today ?? new Date().toISOString().slice(0, 10);
    const summary = { paid: 0, grace: 0, daily_rate: 0, reminded: 0 };
    await this.db.worker(async (tx) => {
      const due = await this.dueRenewals(tx, day);
      for (const r of due) {
        const custId = r.customer_user_id ? String(r.customer_user_id) : null;
        if (!custId) continue;
        // always attempt (auto-retry the method) if there is anything owed or a scheduled charge
        const collected = await this.collect(tx, r, custId);
        if (collected) {
          await tx.execute(sql`update storage_renewals set status = 'paid', updated_at = now() where id = ${String(r.id)}`);
          await this.notifications.emit(tx, custId, 'storage.renewed', 'تم تجديد تخزين سيارتك', `سُدّد تجديد الفترة بمبلغ ${(Number(r.amount_minor) / 100).toLocaleString('en-US')} ر.س.`, undefined, String(r.order_code));
          summary.paid++;
          continue;
        }
        if (r.status === 'scheduled') {
          const graceUntil = new Date(new Date(day).getTime() + GRACE_DAYS * 864e5).toISOString().slice(0, 10);
          await tx.execute(sql`update storage_renewals set status = 'grace', attempts = attempts + 1, last_error = 'insufficient_funds', grace_until = ${graceUntil}, updated_at = now() where id = ${String(r.id)}`);
          await this.notifications.emit(tx, custId, 'storage.renewal_failed', 'تعذّر تجديد التخزين', `فشل خصم تجديد التخزين. أمامك مهلة حتى ${graceUntil} قبل احتساب رسوم يومية. لا يمكن إخراج السيارة قبل السداد.`, undefined, String(r.order_code));
          summary.grace++;
        } else if (r.status === 'grace' && r.grace_until && String(r.grace_until) < day) {
          const daily = divRoundHalfUp(Number(r.amount_minor) * DAILY_LATE_BP, 10_000);
          await tx.execute(sql`update storage_renewals set status = 'daily_rate', daily_rate_minor = ${daily}, amount_minor = amount_minor + ${daily}, attempts = attempts + 1, updated_at = now() where id = ${String(r.id)}`);
          await this.notifications.emit(tx, custId, 'storage.renewal_overdue', 'بدأ احتساب رسوم يومية', `انتهت المهلة وبدأ احتساب رسم يومي ${(daily / 100).toLocaleString('en-US')} ر.س على تأخّر تجديد التخزين.`, undefined, String(r.order_code));
          summary.daily_rate++;
        } else if (r.status === 'daily_rate') {
          const daily = Number(r.daily_rate_minor ?? 0);
          await tx.execute(sql`update storage_renewals set amount_minor = amount_minor + ${daily}, attempts = attempts + 1, updated_at = now() where id = ${String(r.id)}`);
          await this.notifications.emit(tx, custId, 'storage.renewal_overdue', 'تذكير سداد', `ما زال تجديد التخزين غير مسدّد. الرسم اليومي مستمر ولا يمكن إخراج السيارة قبل السداد.`, undefined, String(r.order_code));
          summary.reminded++;
        }
      }
    });
    await this.audit.record({ category: 'finance', action: 'storage.run_renewals', objectType: 'job', objectRef: day, result: 'ok' });
    return { day, ...summary };
  }

  /** The current arrears state for a storage order (powers the exit block + banner). */
  async outstanding(orderCode: string): Promise<Row> {
    return this.db.worker(async (tx) => {
      const o = rows(await tx.execute(sql`select id, code from orders where code = ${orderCode} and service = 'storage' limit 1`))[0];
      if (!o) throw new NotFoundException({ error: 'order_not_found' });
      const r = rows(await tx.execute(sql`select status, amount_minor, grace_until, daily_rate_minor from storage_renewals where order_id = ${String(o.id)} and status in ('failed', 'grace', 'daily_rate', 'collections') order by period_start limit 1`))[0];
      return { orderCode, inArrears: !!r, status: r?.status ?? null, amountDueMinor: r ? Number(r.amount_minor) : 0, graceUntil: r?.grace_until ?? null, dailyRateMinor: r?.daily_rate_minor ? Number(r.daily_rate_minor) : 0 };
    });
  }

  /** Settle the outstanding renewal now (customer paid / topped up) → paid, unblocks exit. */
  async settle(orderCode: string): Promise<Row> {
    const ctx = currentCtx();
    if (!ctx.userId) throw new ForbiddenException({ error: 'no_session' });
    const result = await this.db.worker(async (tx) => {
      const o = rows(await tx.execute(sql`select id, code, customer_user_id, provider_tenant_id from orders where code = ${orderCode} and service = 'storage' limit 1`))[0];
      if (!o) throw new NotFoundException({ error: 'order_not_found' });
      const r = rows(await tx.execute(sql`select sr.*, o.provider_tenant_id from storage_renewals sr join orders o on o.id = sr.order_id where sr.order_id = ${String(o.id)} and sr.status in ('failed', 'grace', 'daily_rate', 'collections') order by sr.period_start limit 1`))[0];
      if (!r) throw new BadRequestException({ error: 'nothing_due' });
      const custId = o.customer_user_id ? String(o.customer_user_id) : null;
      if (!custId) throw new BadRequestException({ error: 'no_customer' });
      const collected = await this.collect(tx, r, custId);
      if (!collected) throw new BadRequestException({ error: 'insufficient_funds', amountDueMinor: Number(r.amount_minor) });
      await tx.execute(sql`update storage_renewals set status = 'paid', updated_at = now() where id = ${String(r.id)}`);
      return { code: orderCode, paidMinor: Number(r.amount_minor) };
    });
    await this.audit.record({ category: 'finance', action: 'storage.renewal_settle', objectType: 'order', objectRef: orderCode, result: 'ok', tenantId: ctx.tenantId ?? undefined });
    return { orderCode: result.code, status: 'paid', paidMinor: result.paidMinor };
  }
}
