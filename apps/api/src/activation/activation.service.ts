import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { sql } from '@caraj/db';
import { DatabaseService } from '../database/database.service';
import { currentCtx } from '../database/context';
import { AuditService } from '../tenancy/audit.service';
import { NotificationService } from '../notifications/notification.service';

type Row = Record<string, unknown>;
const rows = (r: unknown): Row[] => r as Row[];

export type Module = 'auction' | 'ownership';
/** Required checklist keys per licensed module (wf-08, AuctionActivation). */
const REQUIRED: Record<Module, string[]> = {
  auction: ['lic', 'yard', 'iban', 'terms', 'price', 'team'],
  ownership: ['lic', 'link', 'iban', 'terms', 'price', 'team'],
};

/** Licensed-module activation (wf-08). A provider completes a checklist and submits
 *  an activation request; platform staff review and approve/reject. Approval flips
 *  module_activations to 'on'; submission moves it to 'review'. */
@Injectable()
export class ActivationService {
  constructor(
    private readonly db: DatabaseService,
    private readonly audit: AuditService,
    private readonly notifications: NotificationService,
  ) {}

  private tenant(): string {
    const t = currentCtx().tenantId;
    if (!t) throw new ForbiddenException({ error: 'no_provider_context' });
    return t;
  }
  private assertModule(m: string): Module {
    if (m !== 'auction' && m !== 'ownership') throw new BadRequestException({ error: 'invalid_module' });
    return m;
  }

  /** Current activation state + request + checklist for a module. */
  async get(moduleRaw: string): Promise<Row> {
    const m = this.assertModule(moduleRaw);
    this.tenant();
    return this.db.app(async (tx) => {
      const state = String(rows(await tx.execute(sql`select state from module_activations where tenant_id = app.current_tenant() and module = ${m}::module_key limit 1`))[0]?.state ?? 'off');
      const req = rows(await tx.execute(sql`select id, status, items, review_note, submitted_at, reviewed_at from module_activation_requests where tenant_id = app.current_tenant() and module = ${m}::module_key order by created_at desc limit 1`))[0];
      const items = (req?.items as Record<string, boolean>) ?? {};
      const required = REQUIRED[m];
      return { module: m, state, required, items, done: required.filter((k) => items[k]).length, status: req?.status ?? 'draft', reviewNote: req?.review_note ?? null, requestId: req?.id ?? null };
    });
  }

  /** Save the checklist as a draft request (upsert the latest non-final request). */
  async saveChecklist(moduleRaw: string, items: Record<string, boolean>): Promise<Row> {
    const m = this.assertModule(moduleRaw);
    const t = this.tenant();
    await this.db.worker(async (tx) => {
      const existing = rows(await tx.execute(sql`select id, status from module_activation_requests where tenant_id = ${t} and module = ${m}::module_key order by created_at desc limit 1`))[0];
      if (existing && ['draft', 'changes_requested'].includes(String(existing.status))) {
        await tx.execute(sql`update module_activation_requests set items = ${JSON.stringify(items)}::jsonb, status = 'draft', updated_at = now() where id = ${String(existing.id)}`);
      } else if (!existing || ['rejected'].includes(String(existing.status))) {
        await tx.execute(sql`insert into module_activation_requests (tenant_id, module, items, status) values (${t}, ${m}::module_key, ${JSON.stringify(items)}::jsonb, 'draft')`);
      } else {
        throw new BadRequestException({ error: 'request_locked', status: existing.status });
      }
    });
    return { module: m, saved: true, done: REQUIRED[m].filter((k) => items[k]).length, total: REQUIRED[m].length };
  }

  /** Submit the activation request (all required items complete → state 'review'). */
  async submit(moduleRaw: string): Promise<Row> {
    const m = this.assertModule(moduleRaw);
    const t = this.tenant();
    const result = await this.db.worker(async (tx) => {
      const req = rows(await tx.execute(sql`select id, items, status from module_activation_requests where tenant_id = ${t} and module = ${m}::module_key order by created_at desc limit 1`))[0];
      if (!req) throw new BadRequestException({ error: 'no_draft' });
      if (!['draft', 'changes_requested'].includes(String(req.status))) throw new BadRequestException({ error: 'already_submitted', status: req.status });
      const items = (req.items as Record<string, boolean>) ?? {};
      const missing = REQUIRED[m].filter((k) => !items[k]);
      if (missing.length) throw new BadRequestException({ error: 'incomplete', missing });
      await tx.execute(sql`update module_activation_requests set status = 'submitted', submitted_at = now(), updated_at = now() where id = ${String(req.id)}`);
      await tx.execute(sql`
        insert into module_activations (tenant_id, module, state, changed_by, changed_at) values (${t}, ${m}::module_key, 'review', ${currentCtx().userId ?? null}, now())
        on conflict (tenant_id, module) do update set state = 'review', changed_by = excluded.changed_by, changed_at = now()`);
      return { id: String(req.id) };
    });
    await this.audit.record({ category: 'entitlement', action: 'activation.submit', objectType: 'module_activation_request', objectRef: result.id, result: 'ok', tenantId: t, details: m });
    return { module: m, status: 'submitted', state: 'review' };
  }

  // ---- platform staff ----

  /** Submitted activation requests awaiting review (AdminAuctions → طلبات التفعيل). */
  adminPending(): Promise<Row[]> {
    return this.db.admin((tx) =>
      tx.execute(sql`
        select r.id, r.module, r.items, r.status, r.submitted_at, t.name as provider_name, t.code as provider_code
        from module_activation_requests r join tenants t on t.id = r.tenant_id
        where r.status in ('submitted', 'changes_requested') order by r.submitted_at nulls last`).then(rows),
    );
  }

  /** Review a request: approve (-> on), request changes, or reject (-> off). */
  async review(requestId: string, decision: 'approve' | 'changes' | 'reject', note?: string): Promise<Row> {
    const userId = currentCtx().userId ?? null;
    if ((decision === 'changes' || decision === 'reject') && !note?.trim()) throw new BadRequestException({ error: 'reason_required' });
    const result = await this.db.admin(async (tx) => {
      const req = rows(await tx.execute(sql`select id, tenant_id, module, status from module_activation_requests where id = ${requestId} limit 1`))[0];
      if (!req) throw new NotFoundException({ error: 'request_not_found' });
      if (!['submitted', 'changes_requested'].includes(String(req.status))) throw new BadRequestException({ error: 'not_reviewable', status: req.status });
      const status = decision === 'approve' ? 'approved' : decision === 'changes' ? 'changes_requested' : 'rejected';
      const state = decision === 'approve' ? 'on' : decision === 'reject' ? 'off' : 'review';
      await tx.execute(sql`update module_activation_requests set status = ${status}, reviewed_by = ${userId}, reviewed_at = now(), review_note = ${note ?? null}, updated_at = now() where id = ${requestId}`);
      await tx.execute(sql`
        insert into module_activations (tenant_id, module, state, changed_by, changed_at) values (${String(req.tenant_id)}, ${String(req.module)}::module_key, ${state}::module_state, ${userId}, now())
        on conflict (tenant_id, module) do update set state = ${state}::module_state, changed_by = ${userId}, changed_at = now()`);
      const member = rows(await tx.execute(sql`select user_id from memberships where tenant_id = ${String(req.tenant_id)} order by created_at limit 1`))[0];
      if (member?.user_id) {
        const title = decision === 'approve' ? 'فُعّلت وحدتك' : decision === 'changes' ? 'طلب تعديلات على التفعيل' : 'رُفض طلب التفعيل';
        await this.notifications.emit(tx, String(member.user_id), 'entitlement.activation', title, note ?? (decision === 'approve' ? 'تم تفعيل الوحدة وتظهر قوائمها الآن.' : ''), '/p/services');
      }
      return { module: String(req.module), status, state };
    });
    await this.audit.record({ category: 'entitlement', action: `activation.${decision}`, objectType: 'module_activation_request', objectRef: requestId, result: 'ok', reason: note });
    return { requestId, status: result.status, state: result.state, module: result.module };
  }
}
