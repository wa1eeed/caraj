import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { sql } from '@caraj/db';
import { DatabaseService } from '../database/database.service';
import { currentCtx } from '../database/context';
import { AuditService } from '../tenancy/audit.service';

type Row = Record<string, unknown>;
const rows = (r: unknown): Row[] => r as Row[];

/** Company account statements (STM, wf-28). Aggregates the period's invoices and
 *  credits into opening/closing with aging + per-cost-centre breakdown. */
@Injectable()
export class StatementService {
  constructor(
    private readonly db: DatabaseService,
    private readonly audit: AuditService,
  ) {}

  private tenant(): string {
    const t = currentCtx().tenantId;
    if (!t) throw new ForbiddenException({ error: 'no_company_context' });
    return t;
  }

  /** Generate (or reuse) the statement for a company + month (STM-<code>-<YYMM>). */
  async generate(periodStart: string, periodEnd: string): Promise<Row> {
    const t = this.tenant();
    const result = await this.db.worker(async (tx) => {
      const tenant = rows(await tx.execute(sql`select code from tenants where id = ${t} limit 1`))[0]!;
      const ref = `STM-${String(tenant.code)}-${periodStart.slice(2, 4)}${periodStart.slice(5, 7)}`;
      const existing = rows(await tx.execute(sql`select ref from statements where ref = ${ref} limit 1`))[0];
      if (existing) return { ref: String(existing.ref), reused: true };

      const invoices = Number(rows(await tx.execute(sql`select coalesce(sum(total_minor),0) as s from invoices where buyer_tenant_id = ${t} and issued_at >= ${periodStart} and issued_at < (${periodEnd}::date + 1) and kind <> 'credit_note'`))[0]?.s ?? 0);
      const credits = Number(rows(await tx.execute(sql`select coalesce(sum(p.amount_minor),0) as s from payments p where p.payer_tenant_id = ${t} and p.status = 'captured' and p.created_at >= ${periodStart} and p.created_at < (${periodEnd}::date + 1)`))[0]?.s ?? 0);
      const opening = Number(rows(await tx.execute(sql`select coalesce(closing_minor,0) as c from statements where tenant_id = ${t} and period_end < ${periodStart} order by period_end desc limit 1`))[0]?.c ?? 0);
      const closing = opening + invoices - credits;

      const byCc = rows(await tx.execute(sql`
        select cc.name, coalesce(sum(i.total_minor),0) as total_minor
        from cost_centres cc left join invoices i on i.cost_centre_id = cc.id and i.issued_at >= ${periodStart} and i.issued_at < (${periodEnd}::date + 1)
        where cc.tenant_id = ${t} group by cc.name`));
      const aging = { '0_30': Math.max(0, closing), '31_60': 0, '61_90': 0, '90p': 0 };

      await tx.execute(sql`
        insert into statements (ref, tenant_id, period_start, period_end, opening_minor, invoices_minor, credits_minor, closing_minor, aging, by_cost_centre)
        values (${ref}, ${t}, ${periodStart}, ${periodEnd}, ${opening}, ${invoices}, ${credits}, ${closing}, ${JSON.stringify(aging)}::jsonb, ${JSON.stringify(Object.fromEntries(byCc.map((c) => [String(c.name), Number(c.total_minor)])))}::jsonb)`);
      return { ref, closing };
    });
    if (!result.reused) await this.audit.record({ category: 'finance', action: 'statement.generate', objectType: 'statement', objectRef: result.ref, result: 'ok', tenantId: t });
    return { ref: result.ref, status: 'generated', ...(result.reused ? { reused: true } : {}) };
  }

  /** The company's statements (RLS). */
  list(): Promise<Row[]> {
    return this.db.app((tx) =>
      tx.execute(sql`select ref, period_start, period_end, opening_minor, invoices_minor, credits_minor, closing_minor, aging, by_cost_centre from statements where tenant_id = app.current_tenant() order by period_start desc`).then(rows),
    );
  }

  async statement(ref: string): Promise<Row> {
    return this.db.app(async (tx) => {
      const s = rows(await tx.execute(sql`select ref, period_start, period_end, opening_minor, invoices_minor, credits_minor, closing_minor, aging, by_cost_centre from statements where ref = ${ref} and tenant_id = app.current_tenant() limit 1`))[0];
      if (!s) throw new NotFoundException({ error: 'statement_not_found' });
      return s;
    });
  }
}
