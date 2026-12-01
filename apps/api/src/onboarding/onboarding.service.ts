import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { sql } from '@caraj/db';
import { DatabaseService } from '../database/database.service';
import { GatewayService } from '../gateway/gateway.service';
import { AuditService } from '../tenancy/audit.service';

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
const BASIC_PLAN = '131e482b-bcce-424d-99f6-c319cb6170a8';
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
  ) {}

  async register(input: RegisterInput): Promise<{ applicationId: string; tenantCode: string }> {
    if (!input.orgName) throw new BadRequestException({ error: 'org_name_required' });
    if (!FEE_MODELS.has(input.feeModel)) throw new BadRequestException({ error: 'invalid_fee_model' });
    const modules = (input.modules ?? []).filter((m) => ['transport', 'storage', 'auction', 'ownership'].includes(m));
    if (!modules.length) throw new BadRequestException({ error: 'select_at_least_one_module' });

    const result = await this.db.worker(async (tx) => {
      const tenant = rows(
        await tx.execute(sql`
          insert into tenants (code, type, name, legal_name, cr_number, status, fee_model, plan_id)
          values (app.next_code('PV'), 'provider', ${input.orgName}, ${input.legalName ?? null}, ${input.crNumber ?? null}, 'pending', ${input.feeModel}::fee_model, ${BASIC_PLAN})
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

  async presignDoc(applicationId: string, type: string, contentType = 'application/pdf'): Promise<{ uploadUrl: string; key: string }> {
    if (!REQUIRED_DOCS.some((d) => d.type === type)) throw new BadRequestException({ error: 'invalid_doc_type' });
    const presign = await this.gateway.filesPresign(`documents/applications/${applicationId}/${type}`, contentType, 0);
    await this.db.worker((tx) => tx.execute(sql`update application_documents set status = 'uploaded' where application_id = ${applicationId} and type = ${type}`));
    return { uploadUrl: String(presign.data.uploadUrl), key: String(presign.data.key) };
  }
}
