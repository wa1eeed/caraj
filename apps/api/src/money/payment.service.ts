import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { sql, type Transaction } from '@caraj/db';
import { DatabaseService } from '../database/database.service';
import { currentCtx } from '../database/context';
import { AuditService } from '../tenancy/audit.service';
import { LedgerService } from './ledger.service';

type Row = Record<string, unknown>;
const rows = (r: unknown): Row[] => r as Row[];

/** Payments, escrow and refunds (wf-14, docs/04-money.md). Money flows:
 *  checkout → escrow (platform holds); handover → provider payable + platform revenue + VAT;
 *  cancel/claim → refund to wallet. All postings are balanced double-entry. */
@Injectable()
export class PaymentService {
  constructor(
    private readonly db: DatabaseService,
    private readonly ledger: LedgerService,
    private readonly audit: AuditService,
  ) {}

  /** Public bank-transfer instructions (platform_settings). Shown at checkout so the
   *  client can transfer the total, then staff confirm it manually from the dashboard. */
  async bankDetails(): Promise<Row> {
    const s = await this.db
      .worker((tx) => tx.execute(sql`select key, value from platform_settings where key in ('bank_name','bank_account_name','bank_iban','bank_account_number')`))
      .then(rows);
    const get = (k: string) => String(s.find((r) => r.key === k)?.value ?? '');
    return { bankName: get('bank_name'), accountName: get('bank_account_name'), iban: get('bank_iban'), accountNumber: get('bank_account_number') };
  }

  /** Pay for an order into escrow (AppCheckout). Optionally spend part from the wallet.
   *  method 'bank_transfer' records a pending payment and returns the bank instructions;
   *  the funds reach escrow only when staff confirm the transfer (confirmTransfer). */
  async checkout(orderCode: string, method: 'card' | 'wallet' | 'applepay' | 'bank_transfer' = 'card', walletPartMinor = 0): Promise<Row> {
    const ctx = currentCtx();
    if (!ctx.userId) throw new ForbiddenException({ error: 'no_session' });
    if (method === 'bank_transfer') return this.initBankTransfer(orderCode);
    const result = await this.db.worker(async (tx) => {
      const order = rows(await tx.execute(sql`select id, code, total_minor, customer_user_id, client_tenant_id, provider_tenant_id, status from orders where code = ${orderCode} limit 1`))[0];
      if (!order) throw new NotFoundException({ error: 'order_not_found' });
      const total = Number(order.total_minor);
      const already = rows(await tx.execute(sql`select 1 from payments where order_id = ${String(order.id)} and status = 'captured' limit 1`))[0];
      if (already) return { code: String(order.code), reused: true };

      const walletAvail = order.customer_user_id ? await this.ledger.balanceInTx(tx, { ownerType: 'user', ownerId: String(order.customer_user_id), kind: 'wallet' }) : 0;
      const walletPart = Math.min(walletPartMinor, walletAvail, total);
      const cardPart = total - walletPart;

      const payment = rows(
        await tx.execute(sql`
          insert into payments (order_id, purpose, payer_user_id, payer_tenant_id, method, amount_minor, wallet_part_minor, status, captured_at, idempotency_key, gateway_ref)
          values (${String(order.id)}, 'order', ${order.customer_user_id ?? null}, ${order.client_tenant_id ?? null}, ${method}::pay_method, ${total}, ${walletPart}, 'captured', now(), ${`chk:${order.code}`}, ${`pay_${order.code}`})
          returning id`),
      )[0]!;

      // Dr gateway_clearing (card) + Dr wallet (wallet part); Cr escrow (platform)
      const postings = [];
      if (cardPart > 0) postings.push({ account: { ownerType: 'platform' as const, kind: 'gateway_clearing' as const }, debitMinor: cardPart });
      if (walletPart > 0 && order.customer_user_id) postings.push({ account: { ownerType: 'user' as const, ownerId: String(order.customer_user_id), kind: 'wallet' as const }, debitMinor: walletPart });
      postings.push({ account: { ownerType: 'platform' as const, kind: 'escrow' as const }, creditMinor: total });
      await this.ledger.post(tx, { kind: 'payment.captured', postings, idempotencyKey: `payment.captured:${order.code}`, refType: 'order', refId: String(order.id), refCode: String(order.code), memo: 'checkout' });

      await tx.execute(sql`insert into order_status_history (order_id, from_status, to_status, actor_user_id, note) values (${String(order.id)}, ${order.status as string}::order_status, ${order.status as string}::order_status, ${ctx.userId}, 'payment captured')`);
      return { code: String(order.code), paymentId: String(payment.id), total };
    });
    await this.audit.record({ category: 'finance', action: 'payment.capture', objectType: 'order', objectRef: orderCode, result: 'ok', tenantId: ctx.tenantId ?? undefined });
    return { code: result.code, status: 'captured', ...(result.reused ? { reused: true } : {}) };
  }

  /** Record a pending bank-transfer payment for an order (interim, until the online
   *  gateway). No ledger posting yet — the money is not in escrow until staff confirm. */
  async initBankTransfer(orderCode: string): Promise<Row> {
    const ctx = currentCtx();
    if (!ctx.userId) throw new ForbiddenException({ error: 'no_session' });
    const result = await this.db.worker(async (tx) => {
      const order = rows(await tx.execute(sql`select id, code, total_minor, customer_user_id, client_tenant_id, status from orders where code = ${orderCode} limit 1`))[0];
      if (!order) throw new NotFoundException({ error: 'order_not_found' });
      const captured = rows(await tx.execute(sql`select 1 from payments where order_id = ${String(order.id)} and status = 'captured' limit 1`))[0];
      if (captured) return { total: Number(order.total_minor), reused: true };
      const pending = rows(await tx.execute(sql`select id from payments where order_id = ${String(order.id)} and method = 'bank_transfer' and status = 'initiated' limit 1`))[0];
      if (!pending) {
        await tx.execute(sql`
          insert into payments (order_id, purpose, payer_user_id, payer_tenant_id, method, amount_minor, status, idempotency_key, gateway_ref)
          values (${String(order.id)}, 'order', ${order.customer_user_id ?? null}, ${order.client_tenant_id ?? null}, 'bank_transfer', ${Number(order.total_minor)}, 'initiated', ${`chk_bt:${order.code}`}, ${`pay_bt_${order.code}`})`);
        await tx.execute(sql`insert into order_status_history (order_id, from_status, to_status, actor_user_id, note) values (${String(order.id)}, ${order.status as string}::order_status, ${order.status as string}::order_status, ${ctx.userId}, 'bank transfer requested')`);
      }
      return { total: Number(order.total_minor) };
    });
    if (!result.reused) await this.audit.record({ category: 'finance', action: 'payment.bank_transfer.request', objectType: 'order', objectRef: orderCode, result: 'ok', tenantId: ctx.tenantId ?? undefined });
    return { code: orderCode, status: result.reused ? 'captured' : 'awaiting_transfer', amountMinor: result.total, reference: orderCode, bank: await this.bankDetails() };
  }

  /** Platform staff confirm a received bank transfer → capture into escrow (like a card
   *  payment) so the order proceeds. Idempotent per order. */
  async confirmTransfer(orderCode: string): Promise<Row> {
    const ctx = currentCtx();
    const result = await this.db.worker(async (tx) => {
      const order = rows(await tx.execute(sql`select id, code, total_minor, status from orders where code = ${orderCode} limit 1`))[0];
      if (!order) throw new NotFoundException({ error: 'order_not_found' });
      const already = rows(await tx.execute(sql`select 1 from payments where order_id = ${String(order.id)} and status = 'captured' limit 1`))[0];
      if (already) return { total: Number(order.total_minor), reused: true };
      const pay = rows(await tx.execute(sql`select id from payments where order_id = ${String(order.id)} and method = 'bank_transfer' and status = 'initiated' limit 1`))[0];
      if (!pay) throw new BadRequestException({ error: 'no_pending_transfer' });
      const total = Number(order.total_minor);
      await tx.execute(sql`update payments set status = 'captured', captured_at = now() where id = ${String(pay.id)}`);
      await this.ledger.post(tx, {
        kind: 'payment.captured',
        idempotencyKey: `payment.captured:${order.code}`,
        refType: 'order',
        refId: String(order.id),
        refCode: String(order.code),
        memo: 'bank transfer confirmed',
        postings: [
          { account: { ownerType: 'platform', kind: 'gateway_clearing' }, debitMinor: total },
          { account: { ownerType: 'platform', kind: 'escrow' }, creditMinor: total },
        ],
      });
      await tx.execute(sql`insert into order_status_history (order_id, from_status, to_status, actor_user_id, note) values (${String(order.id)}, ${order.status as string}::order_status, ${order.status as string}::order_status, ${ctx.userId ?? null}, 'bank transfer confirmed')`);
      return { total, reused: false };
    });
    if (!result.reused) await this.audit.record({ category: 'finance', action: 'payment.bank_transfer.confirm', objectType: 'order', objectRef: orderCode, result: 'ok' });
    return { code: orderCode, status: 'captured', ...(result.reused ? { reused: true } : {}) };
  }

  /** Bank transfers awaiting manual confirmation (AdminFinance). */
  pendingTransfers(): Promise<Row[]> {
    return this.db
      .admin((tx) =>
        tx.execute(sql`
          select p.amount_minor, p.created_at, o.code as order_code, o.service,
                 coalesce(ct.name, cu.name) as payer_name, pt.name as provider_name
          from payments p
          join orders o on o.id = p.order_id
          left join tenants ct on ct.id = p.payer_tenant_id
          left join users cu on cu.id = p.payer_user_id
          left join tenants pt on pt.id = o.provider_tenant_id
          where p.method = 'bank_transfer' and p.status = 'initiated'
          order by p.created_at asc`),
      )
      .then(rows);
  }

  /** Release escrow at handover: provider payable (net of fee) + platform revenue + VAT output.
   *  Called inside the handover transaction. Idempotent per order. */
  async releaseEscrow(tx: Transaction, order: { id: string; code: string; total_minor: number; price_minor: number; vat_minor: number; platform_fee_minor: number; platform_fee_vat_minor: number; provider_tenant_id: string }): Promise<void> {
    const total = Number(order.total_minor);
    const vat = Number(order.vat_minor);
    const fee = Number(order.platform_fee_minor);
    const feeVat = Number(order.platform_fee_vat_minor);
    const providerNet = Number(order.price_minor) - fee - feeVat; // provider keeps service price minus platform fee (incl its VAT)
    await this.ledger.post(tx, {
      kind: 'escrow.release',
      idempotencyKey: `escrow.release:${order.code}`,
      refType: 'order',
      refId: order.id,
      refCode: order.code,
      memo: 'handover',
      postings: [
        { account: { ownerType: 'platform', kind: 'escrow' }, debitMinor: total },
        { account: { ownerType: 'tenant', ownerId: order.provider_tenant_id, kind: 'payable' }, creditMinor: providerNet },
        { account: { ownerType: 'platform', kind: 'revenue' }, creditMinor: fee },
        { account: { ownerType: 'platform', kind: 'vat_output' }, creditMinor: vat + feeVat },
      ],
    });
  }

  /** Refund (cancel/claim) to the customer's wallet. Idempotent per key. */
  async refundToWallet(tx: Transaction, order: { id: string; code: string; customer_user_id: string | null }, amountMinor: number, reason: string, key: string): Promise<void> {
    if (amountMinor <= 0 || !order.customer_user_id) return;
    await this.ledger.post(tx, {
      kind: 'refund',
      idempotencyKey: key,
      refType: 'order',
      refId: order.id,
      refCode: order.code,
      memo: reason,
      postings: [
        { account: { ownerType: 'platform', kind: 'escrow' }, debitMinor: amountMinor },
        { account: { ownerType: 'user', ownerId: order.customer_user_id, kind: 'wallet' }, creditMinor: amountMinor },
      ],
    });
    await tx.execute(sql`insert into refunds (order_id, user_id, amount_minor, destination, reason, status, completed_at) values (${order.id}, ${order.customer_user_id}, ${amountMinor}, 'wallet', ${reason}, 'succeeded', now())`);
  }

  /** Top up the wallet (deposit). */
  async topUp(amountMinor: number, method: 'card' | 'applepay' = 'card'): Promise<Row> {
    const ctx = currentCtx();
    if (!ctx.userId) throw new ForbiddenException({ error: 'no_session' });
    if (amountMinor <= 0) throw new BadRequestException({ error: 'amount_positive' });
    const userId = ctx.userId;
    await this.db.worker((tx) =>
      this.ledger.post(tx, {
        kind: 'wallet.topup',
        postings: [
          { account: { ownerType: 'platform', kind: 'gateway_clearing' }, debitMinor: amountMinor },
          { account: { ownerType: 'user', ownerId: userId, kind: 'wallet' }, creditMinor: amountMinor },
        ],
        memo: `topup via ${method}`,
      }),
    );
    const balance = await this.ledger.walletBalance(userId);
    await this.audit.record({ category: 'finance', action: 'wallet.topup', objectType: 'user', objectRef: userId, result: 'ok' });
    return { balanceMinor: balance };
  }

  /** Request that the stored balance be returned to the original card (wf-22, AppWallet).
   *  The balance is NOT a prepaid wallet: it holds the current balance out of the
   *  spendable wallet into refunds_payable and records a `requested` refund (processed
   *  by the payment adapter in 3–5 days). Returns the new balance (0) + the request. */
  async requestCardRefund(): Promise<Row> {
    const ctx = currentCtx();
    if (!ctx.userId) throw new ForbiddenException({ error: 'no_session' });
    const userId = ctx.userId;
    const result = await this.db.worker(async (tx) => {
      const avail = await this.ledger.balanceInTx(tx, { ownerType: 'user', ownerId: userId, kind: 'wallet' });
      if (avail <= 0) throw new BadRequestException({ error: 'no_balance' });
      // hold the balance out of the spendable wallet until the adapter pays it out
      await this.ledger.post(tx, {
        kind: 'wallet.refund_request',
        postings: [
          { account: { ownerType: 'user', ownerId: userId, kind: 'wallet' }, debitMinor: avail },
          { account: { ownerType: 'platform', kind: 'refunds_payable' }, creditMinor: avail },
        ],
        memo: 'wallet_to_card',
      });
      await tx.execute(sql`
        insert into refunds (user_id, amount_minor, destination, reason, status, requested_by)
        values (${userId}, ${avail}, 'original_method', 'wallet_to_card', 'requested', ${userId})`);
      return { amountMinor: avail };
    });
    await this.audit.record({ category: 'finance', action: 'wallet.refund_request', objectType: 'user', objectRef: userId, result: 'ok' });
    return { balanceMinor: 0, requestedMinor: result.amountMinor, status: 'requested' };
  }

  /** The signed-in user's wallet balance + recent movements. */
  async wallet(): Promise<Row> {
    const ctx = currentCtx();
    if (!ctx.userId) throw new ForbiddenException({ error: 'no_session' });
    const balance = await this.ledger.walletBalance(ctx.userId);
    const moves = await this.db.worker((tx) =>
      tx
        .execute(sql`
          select lt.kind, lt.ref_code, lt.memo, lt.created_at, (e.credit_minor - e.debit_minor) as delta_minor
          from ledger_entries e
          join ledger_accounts a on a.id = e.account_id
          join ledger_transactions lt on lt.id = e.transaction_id
          where a.owner_type = 'user' and a.user_id = ${ctx.userId} and a.kind = 'wallet'
          order by lt.created_at desc limit 20`)
        .then(rows),
    );
    return { balanceMinor: balance, movements: moves };
  }
}
