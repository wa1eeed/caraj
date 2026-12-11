import { Injectable, NotFoundException } from '@nestjs/common';
import { sql } from '@caraj/db';
import { DatabaseService } from '../database/database.service';
import { currentCtx } from '../database/context';
import { AuditService } from '../tenancy/audit.service';
import { LedgerService } from './ledger.service';
import { NotificationService } from '../notifications/notification.service';

type Row = Record<string, unknown>;
const rows = (r: unknown): Row[] => r as Row[];

/** Weekly provider settlements (SE, wf-17). Nets the provider's payable (orders
 *  completed in the period) minus platform fees minus claim holds, and pays out. */
@Injectable()
export class SettlementService {
  constructor(
    private readonly db: DatabaseService,
    private readonly ledger: LedgerService,
    private readonly audit: AuditService,
    private readonly notifications: NotificationService,
  ) {}

  /** Provider's own settlements (ProviderFinance). */
  settlements(): Promise<Row[]> {
    return this.db.app((tx) =>
      tx.execute(sql`select code, period_start, period_end, gross_minor, fees_minor, claims_held_minor, net_minor, status, iban_last4 from settlements where provider_tenant_id = app.current_tenant() order by period_start desc`).then(rows),
    );
  }

  /** All settlements across providers (AdminFinance). */
  adminSettlements(): Promise<Row[]> {
    return this.db.admin((tx) =>
      tx
        .execute(sql`
          select s.code, s.period_start, s.period_end, s.gross_minor, s.fees_minor, s.claims_held_minor,
                 s.net_minor, s.status, s.iban_last4, t.name as provider_name
          from settlements s join tenants t on t.id = s.provider_tenant_id
          order by (s.status = 'approved') desc, s.period_start desc`)
        .then(rows),
    );
  }

  /** Build (or reuse) a draft settlement for a provider + week from the ledger.
   *  Admin/worker scope. gross = payable credited in period, fees = revenue from the
   *  provider's orders, claims = active holds. */
  async build(providerCode: string, periodStart: string, periodEnd: string): Promise<Row> {
    const result = await this.db.worker(async (tx) => {
      const prov = rows(await tx.execute(sql`select id, name from tenants where code = ${providerCode} limit 1`))[0];
      if (!prov) throw new NotFoundException({ error: 'provider_not_found' });
      const existing = rows(await tx.execute(sql`select code from settlements where provider_tenant_id = ${String(prov.id)} and period_start = ${periodStart} limit 1`))[0];
      if (existing) return { code: String(existing.code), reused: true };

      // gross = service revenue, fees = platform fees (incl VAT), for paid orders completed in the period
      const agg = rows(
        await tx.execute(sql`
          select coalesce(sum(o.price_minor), 0) as gross,
                 coalesce(sum(o.platform_fee_minor + o.platform_fee_vat_minor), 0) as fees
          from orders o
          where o.provider_tenant_id = ${String(prov.id)} and o.status = 'completed'
            and o.completed_at >= ${periodStart} and o.completed_at < (${periodEnd}::date + 1)
            and exists (select 1 from payments p where p.order_id = o.id and p.status = 'captured')`),
      )[0]!;
      const gross = Number(agg.gross);
      const fees = Number(agg.fees);
      // claims still held on orders completed in this period
      const claimsHeld = Number(
        rows(
          await tx.execute(sql`
            select coalesce(sum(c.requested_minor), 0) as held from claims c join orders o on o.id = c.order_id
            where c.provider_tenant_id = ${String(prov.id)} and c.status in ('new','awaiting_provider','awaiting_decision','appealed')
              and o.completed_at >= ${periodStart} and o.completed_at < (${periodEnd}::date + 1)`),
        )[0]?.held ?? 0,
      );
      const net = gross - fees - claimsHeld;
      const settlement = rows(
        await tx.execute(sql`
          insert into settlements (provider_tenant_id, period_start, period_end, gross_minor, fees_minor, claims_held_minor, net_minor, status)
          values (${String(prov.id)}, ${periodStart}, ${periodEnd}, ${gross}, ${fees}, ${claimsHeld}, ${net}, 'draft')
          returning id, code`),
      )[0]!;
      await tx.execute(sql`insert into settlement_lines (settlement_id, kind, amount_minor) values (${String(settlement.id)}, 'order', ${gross})`);
      if (claimsHeld > 0) await tx.execute(sql`insert into settlement_lines (settlement_id, kind, amount_minor) values (${String(settlement.id)}, 'claim_hold', ${-claimsHeld})`);
      return { code: String(settlement.code), providerId: String(prov.id), net };
    });
    if (!result.reused) await this.audit.record({ category: 'finance', action: 'settlement.build', objectType: 'settlement', objectRef: result.code, result: 'ok' });
    return { code: result.code, status: 'draft', ...(result.reused ? { reused: true } : {}) };
  }

  /** Approve + pay out a settlement: Dr provider payable, Cr bank. */
  async payout(settlementCode: string, ibanLast4 = '0000'): Promise<Row> {
    const result = await this.db.worker(async (tx) => {
      const s = rows(await tx.execute(sql`select id, code, provider_tenant_id, net_minor, status from settlements where code = ${settlementCode} limit 1`))[0];
      if (!s) throw new NotFoundException({ error: 'settlement_not_found' });
      if (s.status === 'paid') return { code: String(s.code), reused: true };
      const net = Number(s.net_minor);
      if (net > 0) {
        await this.ledger.post(tx, {
          kind: 'payout',
          idempotencyKey: `payout:${s.code}`,
          refType: 'settlement',
          refId: String(s.id),
          refCode: String(s.code),
          postings: [
            { account: { ownerType: 'tenant', ownerId: String(s.provider_tenant_id), kind: 'payable' }, debitMinor: net },
            { account: { ownerType: 'platform', kind: 'bank' }, creditMinor: net },
          ],
        });
      }
      await tx.execute(sql`update settlements set status = 'paid', approved_by = ${currentCtx().userId ?? null}, approved_at = now(), iban_last4 = ${ibanLast4} where id = ${String(s.id)}`);
      const member = rows(await tx.execute(sql`select user_id from memberships where tenant_id = ${String(s.provider_tenant_id)} order by created_at limit 1`))[0];
      if (member?.user_id) await this.notifications.emit(tx, String(member.user_id), 'settlement.paid', 'تم تحويل تسويتك', `حُوّلت التسوية ${String(s.code)} بصافي ${(net / 100).toLocaleString('en-US')} ر.س إلى حسابك المنتهي بـ${ibanLast4}.`, `/p/finance`, String(s.code));
      return { code: String(s.code), net };
    });
    await this.audit.record({ category: 'finance', action: 'settlement.payout', objectType: 'settlement', objectRef: result.code, result: 'ok' });
    return { code: result.code, status: 'paid', ...(result.reused ? { reused: true } : {}) };
  }
}
