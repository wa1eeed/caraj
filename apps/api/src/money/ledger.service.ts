import { Injectable } from '@nestjs/common';
import { sql, type Transaction } from '@caraj/db';
import { DatabaseService } from '../database/database.service';
import { currentCtx } from '../database/context';

type Row = Record<string, unknown>;
const rows = (r: unknown): Row[] => r as Row[];

export type AccountKind =
  | 'wallet' | 'escrow' | 'receivable' | 'payable' | 'revenue' | 'vat_output' | 'vat_input'
  | 'claims_hold' | 'credit_receivable' | 'gateway_clearing' | 'refunds_payable' | 'deposits_held' | 'bank';
export type OwnerType = 'platform' | 'tenant' | 'user' | 'provider_customer';

export interface AccountRef {
  ownerType: OwnerType;
  ownerId?: string | null; // tenant/user/provider_customer id; null for platform
  kind: AccountKind;
}
export interface Posting {
  account: AccountRef;
  debitMinor?: number;
  creditMinor?: number;
}

/** Double-entry ledger (docs/04-money.md). Transactions are append-only and must
 *  balance (enforced by a deferred DB constraint). Callers compose postings inside
 *  their own transaction so money moves atomically with the domain change. */
@Injectable()
export class LedgerService {
  constructor(private readonly db: DatabaseService) {}

  /** Resolve (or create) a ledger account for an owner + kind. */
  async account(tx: Transaction, ref: AccountRef): Promise<string> {
    const col = ref.ownerType === 'tenant' ? 'tenant_id' : ref.ownerType === 'user' ? 'user_id' : ref.ownerType === 'provider_customer' ? 'provider_customer_id' : null;
    const idFilter = col ? sql`and ${sql.raw(col)} = ${ref.ownerId ?? null}` : sql`and tenant_id is null and user_id is null and provider_customer_id is null`;
    const existing = rows(await tx.execute(sql`select id from ledger_accounts where owner_type = ${ref.ownerType} and kind = ${ref.kind} ${idFilter} limit 1`))[0];
    if (existing) return String(existing.id);
    const created = rows(
      await tx.execute(sql`
        insert into ledger_accounts (owner_type, ${sql.raw(col ?? 'tenant_id')}, kind)
        values (${ref.ownerType}, ${col ? (ref.ownerId ?? null) : null}, ${ref.kind})
        on conflict do nothing returning id`),
    )[0];
    if (created) return String(created.id);
    // race: re-select
    return String(rows(await tx.execute(sql`select id from ledger_accounts where owner_type = ${ref.ownerType} and kind = ${ref.kind} ${idFilter} limit 1`))[0]!.id);
  }

  /** Post a balanced transaction. Idempotent on idempotencyKey (returns the prior tx). */
  async post(
    tx: Transaction,
    opts: { kind: string; postings: Posting[]; idempotencyKey?: string; refType?: string; refId?: string; refCode?: string; memo?: string },
  ): Promise<{ transactionId: string; reused: boolean }> {
    if (opts.idempotencyKey) {
      const prior = rows(await tx.execute(sql`select id from ledger_transactions where idempotency_key = ${opts.idempotencyKey} limit 1`))[0];
      if (prior) return { transactionId: String(prior.id), reused: true };
    }
    const txRow = rows(
      await tx.execute(sql`
        insert into ledger_transactions (kind, ref_type, ref_id, ref_code, memo, idempotency_key, created_by)
        values (${opts.kind}, ${opts.refType ?? null}, ${opts.refId ?? null}, ${opts.refCode ?? null}, ${opts.memo ?? null}, ${opts.idempotencyKey ?? null}, ${currentCtx().userId ?? null})
        returning id`),
    )[0]!;
    const transactionId = String(txRow.id);
    for (const p of opts.postings) {
      const accId = await this.account(tx, p.account);
      await tx.execute(sql`insert into ledger_entries (transaction_id, account_id, debit_minor, credit_minor) values (${transactionId}, ${accId}, ${p.debitMinor ?? 0}, ${p.creditMinor ?? 0})`);
    }
    return { transactionId, reused: false };
  }

  /** Credit balance (credit − debit) within an existing transaction. */
  async balanceInTx(tx: Transaction, ref: AccountRef): Promise<number> {
    const id = await this.account(tx, ref);
    const r = rows(await tx.execute(sql`select coalesce(sum(credit_minor - debit_minor),0) as bal from ledger_entries where account_id = ${id}`))[0];
    return Number(r?.bal ?? 0);
  }

  /** Credit balance (credit − debit) for an account kind + owner. Positive = liability/asset per kind. */
  async balance(ref: AccountRef): Promise<number> {
    return this.db.worker((tx) => this.balanceInTx(tx, ref));
  }

  /** A user's wallet balance (SAR minor). */
  walletBalance(userId: string): Promise<number> {
    return this.balance({ ownerType: 'user', ownerId: userId, kind: 'wallet' });
  }
}
