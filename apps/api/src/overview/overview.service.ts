import { Injectable } from '@nestjs/common';
import { sql } from '@caraj/db';
import { DatabaseService } from '../database/database.service';

type Row = Record<string, unknown>;
const rows = (r: unknown): Row[] => r as Row[];
const n = (v: unknown) => Number(v ?? 0);

/** Platform overview (AdminOverview → نظرة عامة على المنصة). Cross-tenant aggregates for
 *  super-admin: this-month orders/revenue, tenant counts, the providers-and-modules table,
 *  and the pending registration queue. Runs as db.admin (BYPASSRLS); platform-guarded. */
@Injectable()
export class OverviewService {
  constructor(private readonly db: DatabaseService) {}

  async overview(): Promise<Row> {
    return this.db.admin(async (tx) => {
      const byService = rows(await tx.execute(sql`
        select service::text as service, count(*)::int as n from orders where created_at >= date_trunc('month', now()) group by service`));
      const svc: Record<string, number> = { transport: 0, storage: 0, auction: 0, ownership: 0 };
      for (const r of byService) svc[String(r.service)] = n(r.n);
      const ordersMonth = Object.values(svc).reduce((a, b) => a + b, 0);

      const providersActive = n(rows(await tx.execute(sql`select count(*)::int as n from tenants where type = 'provider' and status = 'active'`))[0]?.n);
      const providersPending = n(rows(await tx.execute(sql`select count(*)::int as n from provider_applications where status in ('submitted','in_review','changes_requested')`))[0]?.n);
      const companies = n(rows(await tx.execute(sql`select count(*)::int as n from tenants where type = 'company'`))[0]?.n);
      const individuals = n(rows(await tx.execute(sql`
        select count(*)::int as n from users u where u.is_platform_staff = false and not exists (select 1 from memberships m where m.user_id = u.id)`))[0]?.n);
      const revenueMonth = n(rows(await tx.execute(sql`select coalesce(sum(platform_fee_minor),0)::bigint as s from orders where created_at >= date_trunc('month', now())`))[0]?.s);

      const providers = rows(await tx.execute(sql`
        select t.code, t.name, t.fee_model::text as fee_model, t.status::text as status,
               coalesce((select array_agg(ma.module::text order by ma.module) from module_activations ma where ma.tenant_id = t.id and ma.state = 'on'), '{}') as modules,
               (select count(*)::int from orders o where o.provider_tenant_id = t.id and o.created_at >= date_trunc('month', now())) as month_orders
        from tenants t where t.type = 'provider'
        order by t.status desc, month_orders desc, t.code`));

      const pending = rows(await tx.execute(sql`
        select a.id, a.modules, a.fee_model::text as fee_model, a.status, a.submitted_at, t.name as org_name, t.code as tenant_code
        from provider_applications a join tenants t on t.id = a.tenant_id
        where a.status in ('submitted','in_review','changes_requested')
        order by a.submitted_at nulls last limit 5`));

      return {
        kpis: { ordersMonth, byService: svc, providersActive, providersPending, companies, individuals, revenueMonth },
        providers,
        pending,
      };
    });
  }
}
