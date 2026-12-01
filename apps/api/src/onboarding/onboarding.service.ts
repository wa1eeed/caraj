import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { sql } from '@caraj/db';
import { DatabaseService } from '../database/database.service';
import { GatewayService } from '../gateway/gateway.service';
import { GatewayRoute } from '../gateway/routes';
import { AuditService } from '../tenancy/audit.service';
import { EntitlementsService } from '../entitlements/entitlements.service';
import { currentCtx } from '../database/context';

type Row = Record<string, unknown>;
const rows = (r: unknown): Row[] => r as Row[];

/** Provider onboarding documents (wf-01). autoCheck → gateway verification. */
export const REQUIRED_DOCS: { type: string; label: string; autoCheck?: string; optional?: boolean }[] = [
  { type: 'cr', label: 'السجل التجاري', autoCheck: 'wathq' },
  { type: 'vat_cert', label: 'شهادة ضريبة القيمة المضافة' },
  { type: 'activity_licence', label: 'رخصة النشاط' },
  { type: 'national_address', label: 'العنوان الوطني', autoCheck: 'national_address' },
  { type: 'iban_letter', label: 'خطاب الآيبان البنكي' },
  { type: 'signatory_id', label: 'هوية المفوّض بالتوقيع', autoCheck: 'nafath' },
  { type: 'authorization_letter', label: 'خطاب التفويض' },
];
const FEE_MODELS = new Set(['per_order', 'monthly', 'both']);

export interface RegisterInput {
  orgName: string;
  legalName?: string;
  crNumber?: string;
  modules: string[];
  feeModel: string;
}

@Injectable()
export class OnboardingService {
  constructor(
    private readonly db: DatabaseService,
    private readonly gateway: GatewayService,
    private readonly audit: AuditService,
    private readonly entitlements: EntitlementsService,
  ) {}

  async register(input: RegisterInput): Promise<{ applicationId: string; tenantCode: string }> {
    if (!input.orgName) throw new BadRequestException({ error: 'org_name_required' });
    if (!FEE_MODELS.has(input.feeModel)) throw new BadRequestException({ error: 'invalid_fee_model' });
    const modules = (input.modules ?? []).filter((m) => ['transport', 'storage', 'auction', 'ownership'].includes(m));
    if (!modules.length) throw new BadRequestException({ error: 'select_at_least_one_module' });

    const result = await this.db.worker(async (tx) => {
      const basicPlan = rows(await tx.execute(sql`select id from plans where key = 'basic' limit 1`))[0];
      if (!basicPlan) throw new BadRequestException({ error: 'basic_plan_missing' });
      const tenant = rows(
        await tx.execute(sql`
          insert into tenants (code, type, name, legal_name, cr_number, status, fee_model, plan_id)
          values (app.next_code('PV'), 'provider', ${input.orgName}, ${input.legalName ?? null}, ${input.crNumber ?? null}, 'pending', ${input.feeModel}::fee_model, ${String(basicPlan.id)})
          returning id, code`),
      )[0]!;
      const appRow = rows(
        await tx.execute(sql`
          insert into provider_applications (tenant_id, modules, fee_model, status, submitted_at)
          values (${tenant.id}, ${sql.raw(`ARRAY[${modules.map((m) => `'${m}'`).join(',')}]::module_key[]`)}, ${input.feeModel}::fee_model, 'submitted', now())
          returning id`),
      )[0]!;
      for (const d of REQUIRED_DOCS) {
        await tx.execute(sql`insert into application_documents (application_id, type, status) values (${appRow.id}, ${d.type}, 'missing')`);
      }
      return { applicationId: String(appRow.id), tenantCode: String(tenant.code), tenantId: String(tenant.id) };
    });
    // audit after commit (the tenant FK must be visible)
    await this.audit.record({ category: 'config', action: 'application.submit', objectType: 'provider_application', objectRef: result.tenantCode, result: 'ok', tenantId: result.tenantId, actorType: 'anonymous' });
    return { applicationId: result.applicationId, tenantCode: result.tenantCode };
  }

  async getApplication(id: string): Promise<Row> {
    return this.db.worker(async (tx) => {
      const app = rows(
        await tx.execute(sql`
          select a.id, a.status, a.modules, a.fee_model, a.submitted_at, a.decision_note, t.code as tenant_code, t.name as org_name, t.cr_number
          from provider_applications a join tenants t on t.id = a.tenant_id where a.id = ${id} limit 1`),
      )[0];
      if (!app) throw new NotFoundException({ error: 'application_not_found' });
      const docs = rows(await tx.execute(sql`select type, status, reviewer_note from application_documents where application_id = ${id} order by created_at`));
      const labelled = REQUIRED_DOCS.map((d) => {
        const row = docs.find((x) => x.type === d.type);
        return { ...d, status: (row?.status as string) ?? 'missing', reviewerNote: row?.reviewer_note ?? null };
      });
      return { ...app, documents: labelled };
    });
  }

  // ───────────────── Admin review (wf-01, AdminProviderReview) ─────────────────

  /** The admin review inbox: provider applications awaiting a decision. */
  listApplications(): Promise<Row[]> {
    return this.db.admin((tx) =>
      tx
        .execute(sql`
          select a.id, a.status, a.modules, a.fee_model, a.submitted_at, t.code as tenant_code, t.name as org_name,
                 (select count(*) from application_documents d where d.application_id = a.id and d.status = 'ok') as docs_ok,
                 (select count(*) from application_documents d where d.application_id = a.id) as docs_total
          from provider_applications a join tenants t on t.id = a.tenant_id
          where a.status in ('submitted','in_review','changes_requested')
          order by a.submitted_at nulls last, a.created_at`)
        .then(rows),
    );
  }

  /** Approve or reject one uploaded document (معتمد / طُلب بديل). */
  async reviewDocument(applicationId: string, type: string, decision: 'ok' | 'rejected', note?: string): Promise<Row> {
    if (!REQUIRED_DOCS.some((d) => d.type === type)) throw new BadRequestException({ error: 'invalid_doc_type' });
    if (decision === 'rejected' && !note?.trim()) throw new BadRequestException({ error: 'reason_required' });
    const updated = await this.db.admin(async (tx) => {
      const r = rows(
        await tx.execute(sql`
          update application_documents set status = ${decision}, reviewer_note = ${note ?? null}
          where application_id = ${applicationId} and type = ${type} and status <> 'missing'
          returning type, status, reviewer_note`),
      )[0];
      if (!r) throw new NotFoundException({ error: 'document_not_found_or_missing' });
      await tx.execute(sql`update provider_applications set status = 'in_review' where id = ${applicationId} and status = 'submitted'`);
      return r;
    });
    await this.audit.record({ category: 'config', action: `document.${decision}`, objectType: 'application_document', objectRef: `${applicationId}:${type}`, result: 'ok', reason: note });
    return updated;
  }

  /** Run the automated check for a document. The CR goes to Wathq (the seeded
   *  gateway route /v1/kyb/cr/{n}); other doc types have no automated connector
   *  wired yet (manual review) — see NOTES. */
  async runAutoCheck(applicationId: string, type: string): Promise<Row> {
    const doc = REQUIRED_DOCS.find((d) => d.type === type);
    if (!doc?.autoCheck) throw new BadRequestException({ error: 'no_auto_check_for_type' });
    if (doc.autoCheck !== 'wathq') return { type, autoCheck: doc.autoCheck, ok: false, manual: true, detail: 'لا يتوفر تحقق آلي — مراجعة يدوية' };
    const res = await this.gateway.call(GatewayRoute.kybCr, { applicationId, type });
    const ok = (res.data as Record<string, unknown>)?.ok === true;
    const detail = ok ? 'تحقق آلي من حالة السجل: نشط' : 'تعذّر التحقق من السجل';
    await this.db.admin((tx) =>
      tx.execute(sql`update application_documents set auto_check = 'wathq', reviewer_note = ${detail} where application_id = ${applicationId} and type = ${type}`),
    );
    return { type, autoCheck: 'wathq', ok, detail };
  }

  /** Final decision on an application (wf-01). Approve activates the tenant and its
   *  applied modules (self-serve→on, licensed→review); changes/reject need a reason. */
  async decide(applicationId: string, decision: 'approved' | 'changes_requested' | 'rejected', note?: string): Promise<Row> {
    if (decision !== 'approved' && !note?.trim()) throw new BadRequestException({ error: 'reason_required' });
    const result = await this.db.admin(async (tx) => {
      const app = rows(
        await tx.execute(sql`select a.id, a.tenant_id, a.modules, a.status, t.code as tenant_code from provider_applications a join tenants t on t.id = a.tenant_id where a.id = ${applicationId} limit 1`),
      )[0];
      if (!app) throw new NotFoundException({ error: 'application_not_found' });

      if (decision === 'approved') {
        const pending = rows(
          await tx.execute(sql`select count(*)::int as n from application_documents where application_id = ${applicationId} and status <> 'ok'`),
        )[0];
        if (Number(pending?.n ?? 0) > 0) throw new BadRequestException({ error: 'documents_incomplete' });
        await tx.execute(sql`update tenants set status = 'active' where id = ${app.tenant_id}`);
        const modules = (app.modules as string[]) ?? [];
        for (const m of modules) {
          const state = m === 'transport' || m === 'storage' ? 'on' : 'review';
          await tx.execute(sql`
            insert into module_activations (tenant_id, module, state, changed_by, changed_at)
            values (${app.tenant_id}, ${m}::module_key, ${state}::module_state, ${currentCtx().userId ?? null}, now())
            on conflict (tenant_id, module) do update set state = ${state}::module_state, changed_by = ${currentCtx().userId ?? null}, changed_at = now()`);
        }
      }
      const status = decision;
      await tx.execute(sql`
        update provider_applications set status = ${status}, decided_by = ${currentCtx().userId ?? null}, decided_at = now(), decision_note = ${note ?? null}
        where id = ${applicationId}`);
      return { applicationId, tenantId: String(app.tenant_id), tenantCode: String(app.tenant_code), modules: (app.modules as string[]) ?? [] };
    });

    this.entitlements.invalidate(result.tenantId);
    await this.gateway.emailSend('provider', `application_${decision}`, { tenantCode: result.tenantCode });
    await this.audit.record({ category: 'config', action: `application.${decision}`, objectType: 'provider_application', objectRef: result.tenantCode, result: 'ok', tenantId: result.tenantId, reason: note });
    return { status: decision, ...result };
  }

  async presignDoc(applicationId: string, type: string, contentType = 'application/pdf'): Promise<{ uploadUrl: string; key: string }> {
    if (!REQUIRED_DOCS.some((d) => d.type === type)) throw new BadRequestException({ error: 'invalid_doc_type' });
    const presign = await this.gateway.filesPresign(`documents/applications/${applicationId}/${type}`, contentType, 0);
    await this.db.worker((tx) => tx.execute(sql`update application_documents set status = 'uploaded' where application_id = ${applicationId} and type = ${type}`));
    return { uploadUrl: String(presign.data.uploadUrl), key: String(presign.data.key) };
  }
}
