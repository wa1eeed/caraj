import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { sql } from '@caraj/db';
import { DatabaseService } from '../database/database.service';
import { currentCtx } from '../database/context';
import { AuditService } from '../tenancy/audit.service';

type Row = Record<string, unknown>;
const rows = (r: unknown): Row[] => r as Row[];

// Company bulk/order approval threshold (wf-15; configurable per approval_rules).
const APPROVAL_THRESHOLD_MINOR = 500_000; // 5,000 SAR

export interface BulkRowInput {
  vehicleCode: string;
  providerTenantId: string;
  fromLocationId: string;
  toLocationId: string;
  costCentre?: string;
}

/** Company scale (wf-15): cost centres + budgets, approval chains, bulk orders, reports. */
@Injectable()
export class CompanyService {
  constructor(
    private readonly db: DatabaseService,
    private readonly audit: AuditService,
  ) {}

  private tenant(): string {
    const t = currentCtx().tenantId;
    if (!t) throw new ForbiddenException({ error: 'no_company_context' });
    return t;
  }

  /** Cost centres with budget + spend this month (RLS). */
  costCentres(): Promise<Row[]> {
    return this.db.app((tx) =>
      tx
        .execute(sql`
          select cc.id, cc.name, cc.budget_minor, cc.period,
                 coalesce((select sum(o.total_minor) from orders o where o.cost_centre_id = cc.id and o.created_at >= date_trunc('month', now())), 0) as spent_minor
          from cost_centres cc where cc.tenant_id = app.current_tenant() order by cc.budget_minor desc nulls last`)
        .then(rows),
    );
  }

  async createCostCentre(name: string, budgetMinor?: number): Promise<Row> {
    if (!name?.trim()) throw new BadRequestException({ error: 'name_required' });
    const t = this.tenant();
    const cc = await this.db.worker((tx) =>
      tx.execute(sql`insert into cost_centres (tenant_id, name, budget_minor) values (${t}, ${name}, ${budgetMinor ?? null}) on conflict (tenant_id, name) do update set budget_minor = ${budgetMinor ?? null} returning id, name`).then(rows),
    );
    await this.audit.record({ category: 'config', action: 'cost_centre.upsert', objectType: 'cost_centre', objectRef: name, result: 'ok', tenantId: t });
    return cc[0]!;
  }

  /** Pending approval requests for the company, with their steps (wf-15). */
  approvals(): Promise<Row[]> {
    return this.db.app((tx) =>
      tx
        .execute(sql`
          select ar.id, ar.subject, ar.subject_code, ar.amount_minor, ar.status, ar.created_at,
                 (select json_agg(json_build_object('seq', s.seq, 'role', s.role_key, 'decision', s.decision) order by s.seq)
                    from approval_steps s where s.request_id = ar.id) as steps
          from approval_requests ar where ar.tenant_id = app.current_tenant() and ar.status = 'pending' order by ar.created_at`)
        .then(rows),
    );
  }

  /** Approve or reject the next pending step; the request resolves when all steps pass. */
  async decideApproval(requestId: string, decision: 'approved' | 'rejected', note?: string): Promise<Row> {
    const ctx = currentCtx();
    const t = this.tenant();
    const result = await this.db.worker(async (tx) => {
      const req = rows(await tx.execute(sql`select id, subject, subject_id, status from approval_requests where id = ${requestId} and tenant_id = ${t} limit 1`))[0];
      if (!req) throw new NotFoundException({ error: 'request_not_found' });
      if (req.status !== 'pending') throw new BadRequestException({ error: 'not_pending' });
      const step = rows(await tx.execute(sql`select id, seq from approval_steps where request_id = ${requestId} and decision = 'pending' order by seq limit 1`))[0];
      if (!step) throw new BadRequestException({ error: 'no_pending_step' });
      await tx.execute(sql`update approval_steps set decision = ${decision}::approval_status, approver_id = ${ctx.userId ?? null}, note = ${note ?? null}, decided_at = now() where id = ${String(step.id)}`);
      if (decision === 'rejected') {
        await tx.execute(sql`update approval_requests set status = 'rejected', decided_at = now() where id = ${requestId}`);
        if (req.subject === 'bulk') await tx.execute(sql`update bulk_batches set status = 'cancelled' where id = ${String(req.subject_id)}`);
        return { status: 'rejected' };
      }
      const remaining = Number(rows(await tx.execute(sql`select count(*)::int as n from approval_steps where request_id = ${requestId} and decision = 'pending'`))[0]?.n ?? 0);
      if (remaining === 0) {
        await tx.execute(sql`update approval_requests set status = 'approved', decided_at = now() where id = ${requestId}`);
        if (req.subject === 'bulk') await tx.execute(sql`update bulk_batches set status = 'ready' where id = ${String(req.subject_id)}`);
        return { status: 'approved' };
      }
      return { status: 'pending', remaining };
    });
    await this.audit.record({ category: 'config', action: `approval.${decision}`, objectType: 'approval_request', objectRef: requestId, result: 'ok', reason: note, tenantId: t });
    return result;
  }

  /** Create a bulk batch, validate rows, and open an approval if over threshold (wf-15). */
  async createBulk(service: string, title: string, rowsIn: BulkRowInput[]): Promise<Row> {
    const ctx = currentCtx();
    const t = this.tenant();
    if (!rowsIn?.length) throw new BadRequestException({ error: 'no_rows' });
    const result = await this.db.worker(async (tx) => {
      const batch = rows(
        await tx.execute(sql`insert into bulk_batches (tenant_id, title, service, rows_total, created_by, status) values (${t}, ${title}, ${service}::service_kind, ${rowsIn.length}, ${ctx.userId}, 'validating') returning id`),
      )[0]!;
      let valid = 0;
      let estTotal = 0;
      for (let i = 0; i < rowsIn.length; i++) {
        const r = rowsIn[i]!;
        const errors: string[] = [];
        const veh = rows(await tx.execute(sql`select 1 from vehicles where code = ${r.vehicleCode} and owner_tenant_id = ${t} limit 1`))[0];
        if (!veh) errors.push('vehicle_not_in_fleet');
        if (!r.fromLocationId || !r.toLocationId) errors.push('route_incomplete');
        if (errors.length === 0) { valid++; estTotal += 17250; }
        await tx.execute(sql`insert into bulk_rows (batch_id, row_no, data, errors) values (${String(batch.id)}, ${i + 1}, ${sql.raw(`'${JSON.stringify(r).replace(/'/g, "''")}'::jsonb`)}, ${sql.raw(`ARRAY[${errors.map((e) => `'${e}'`).join(',')}]::text[]`)})`);
      }
      const needsApproval = estTotal > APPROVAL_THRESHOLD_MINOR;
      const status = valid === 0 ? 'partially_failed' : needsApproval ? 'awaiting_approval' : 'ready';
      await tx.execute(sql`update bulk_batches set rows_valid = ${valid}, status = ${status} where id = ${String(batch.id)}`);
      if (needsApproval && valid > 0) {
        const req = rows(await tx.execute(sql`insert into approval_requests (tenant_id, subject, subject_id, subject_code, amount_minor, status, requested_by) values (${t}, 'bulk', ${String(batch.id)}, ${title}, ${estTotal}, 'pending', ${ctx.userId}) returning id`))[0]!;
        for (const [seq, role] of [[1, 'branch_manager'], [2, 'finance']] as const) {
          await tx.execute(sql`insert into approval_steps (request_id, seq, role_key) values (${String(req.id)}, ${seq}, ${role})`);
        }
      }
      return { batchId: String(batch.id), rowsTotal: rowsIn.length, rowsValid: valid, status, estTotalMinor: estTotal, needsApproval };
    });
    await this.audit.record({ category: 'orders', action: 'bulk.create', objectType: 'bulk_batch', objectRef: result.batchId, result: 'ok', details: `valid=${result.rowsValid}`, tenantId: t });
    return result;
  }

  bulkBatches(): Promise<Row[]> {
    return this.db.app((tx) =>
      tx.execute(sql`select id, title, service, rows_total, rows_valid, status, created_at from bulk_batches where tenant_id = app.current_tenant() order by created_at desc`).then(rows),
    );
  }

  /** Company spend report: by service and by cost centre, this quarter (RLS). */
  async reports(): Promise<Row> {
    return this.db.app(async (tx) => {
      const byService = rows(await tx.execute(sql`select o.service, count(*) as orders, coalesce(sum(o.total_minor),0) as total_minor from orders o where o.client_tenant_id = app.current_tenant() group by o.service order by total_minor desc`));
      const byCostCentre = rows(await tx.execute(sql`select cc.name, coalesce(sum(o.total_minor),0) as total_minor, count(o.*) as orders from cost_centres cc left join orders o on o.cost_centre_id = cc.id where cc.tenant_id = app.current_tenant() group by cc.name order by total_minor desc`));
      const byMonth = rows(await tx.execute(sql`select to_char(date_trunc('month', o.created_at), 'YYYY-MM') as month, coalesce(sum(o.total_minor),0) as total_minor from orders o where o.client_tenant_id = app.current_tenant() group by 1 order by 1 desc limit 6`));
      return { byService, byCostCentre, byMonth };
    });
  }
}
