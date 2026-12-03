import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { sql, type Transaction } from '@caraj/db';
import { DatabaseService } from '../database/database.service';
import { currentCtx } from '../database/context';
import { AuditService } from '../tenancy/audit.service';
import { NotificationService } from '../notifications/notification.service';
import { GatewayService } from '../gateway/gateway.service';
import { GatewayRoute } from '../gateway/routes';

type Row = Record<string, unknown>;
const rows = (r: unknown): Row[] => r as Row[];
const DEV_MODE = process.env.NODE_ENV !== 'production';
const ACTIONS = new Set(['repair', 'replace', 'paint', 'inspect']);

export interface AssessmentLineInput { zone?: string; part: string; action: 'repair' | 'replace' | 'paint' | 'inspect'; partsMinor: number; labourMinor: number }

/** Assessment-centre portal (wf-05). A transport trip delivers a vehicle to an
 *  approved damage-assessment centre; the assessor estimates (lines), submits the
 *  report, then hands the vehicle back to the carrier (OTP) to return to storage. */
@Injectable()
export class AssessmentService {
  constructor(
    private readonly db: DatabaseService,
    private readonly audit: AuditService,
    private readonly notifications: NotificationService,
    private readonly gateway: GatewayService,
  ) {}

  private centre(): string {
    const t = currentCtx().tenantId;
    if (!t) throw new ForbiddenException({ error: 'no_centre_context' });
    return t;
  }

  /** Today's board — jobs at this centre (AssessmentPortal grid). Runs as the system
   *  with an explicit centre filter: the centre must see the vehicle it is assessing,
   *  which vehicle RLS would otherwise hide (cross-tenant read, docs/16). */
  jobs(): Promise<Row[]> {
    const t = this.centre();
    return this.db.worker((tx) =>
      tx.execute(sql`
        select j.id, j.status, j.total_minor, j.arrived_at, j.submitted_at,
               (select code from orders o where o.id = j.trip_order_id) as trip_code,
               v.code as vehicle_code, coalesce(v.make_text, b.name_ar) as make_text, m.name_ar as model, v.year, v.plate_letters, v.plate_digits, v.plate_type,
               (select name from tenants rt where rt.id = j.requested_by_tenant_id) as requested_by
        from assessment_jobs j join vehicles v on v.id = j.vehicle_id
        left join trims tr on tr.id = v.trim_id left join models m on m.id = tr.model_id left join brands b on b.id = m.brand_id
        where j.centre_tenant_id = ${t}
        order by j.created_at desc`).then(rows),
    );
  }

  private async load(tx: Transaction, id: string): Promise<Row> {
    const j = rows(await tx.execute(sql`select id, status, trip_order_id, vehicle_id, requested_by_tenant_id, centre_tenant_id from assessment_jobs where id = ${id} limit 1`))[0];
    if (!j) throw new NotFoundException({ error: 'job_not_found' });
    if (String(j.centre_tenant_id) !== this.centre()) throw new ForbiddenException({ error: 'not_your_job' });
    return j;
  }

  async job(id: string): Promise<Row> {
    const t = this.centre();
    return this.db.worker(async (tx) => {
      const j = rows(await tx.execute(sql`
        select j.id, j.status, j.total_minor, j.arrived_at, j.submitted_at,
               (select code from orders o where o.id = j.trip_order_id) as trip_code,
               v.code as vehicle_code, coalesce(v.make_text, b.name_ar) as make_text, m.name_ar as model, v.year, v.plate_letters, v.plate_digits, v.plate_type
        from assessment_jobs j join vehicles v on v.id = j.vehicle_id
        left join trims tr on tr.id = v.trim_id left join models m on m.id = tr.model_id left join brands b on b.id = m.brand_id
        where j.id = ${id} and j.centre_tenant_id = ${t} limit 1`))[0];
      if (!j) throw new NotFoundException({ error: 'job_not_found' });
      const lines = rows(await tx.execute(sql`select zone, part, action, parts_minor, labour_minor from assessment_lines where job_id = ${id} order by id`));
      return { ...j, lines };
    });
  }

  /** Save the estimate lines (moves the job to 'estimating'); pre-VAT total. */
  async saveReport(id: string, lines: AssessmentLineInput[]): Promise<Row> {
    const t = this.centre();
    if (!Array.isArray(lines) || !lines.length) throw new BadRequestException({ error: 'lines_required' });
    for (const l of lines) {
      if (!l.part?.trim()) throw new BadRequestException({ error: 'part_required' });
      if (!ACTIONS.has(l.action)) throw new BadRequestException({ error: 'invalid_action', action: l.action });
      if (!Number.isInteger(l.partsMinor) || !Number.isInteger(l.labourMinor) || l.partsMinor < 0 || l.labourMinor < 0) throw new BadRequestException({ error: 'invalid_amount' });
    }
    const total = lines.reduce((a, l) => a + l.partsMinor + l.labourMinor, 0);
    await this.db.worker(async (tx) => {
      const j = await this.load(tx, id);
      if (['submitted', 'handed_back', 'cancelled'].includes(String(j.status))) throw new BadRequestException({ error: 'report_locked', status: j.status });
      await tx.execute(sql`delete from assessment_lines where job_id = ${id}`);
      for (const l of lines) {
        await tx.execute(sql`insert into assessment_lines (job_id, zone, part, action, parts_minor, labour_minor) values (${id}, ${l.zone ?? null}, ${l.part.trim()}, ${l.action}, ${l.partsMinor}, ${l.labourMinor})`);
      }
      await tx.execute(sql`update assessment_jobs set status = 'estimating', total_minor = ${total}, arrived_at = coalesce(arrived_at, now()) where id = ${id}`);
    });
    await this.audit.record({ category: 'orders', action: 'assessment.save', objectType: 'assessment_job', objectRef: id, result: 'ok', tenantId: t });
    return { id, status: 'estimating', totalMinor: total, lines: lines.length };
  }

  /** Approve and send the report to the requester (wf-05). */
  async submit(id: string): Promise<Row> {
    const t = this.centre();
    const result = await this.db.worker(async (tx) => {
      const j = await this.load(tx, id);
      if (j.status !== 'estimating') throw new BadRequestException({ error: 'not_estimating', status: j.status });
      await tx.execute(sql`update assessment_jobs set status = 'submitted', submitted_at = now() where id = ${id}`);
      const total = Number(rows(await tx.execute(sql`select total_minor from assessment_jobs where id = ${id}`))[0]?.total_minor ?? 0);
      await tx.execute(sql`insert into vehicle_events (vehicle_id, type, ref_type, ref_id, ref_code, actor_user_id, data) values (${String(j.vehicle_id)}, 'assessment.report', 'order', ${String(j.trip_order_id)}, (select code from orders o where o.id = ${String(j.trip_order_id)}), ${currentCtx().userId ?? null}, '{}'::jsonb)`);
      const member = j.requested_by_tenant_id ? rows(await tx.execute(sql`select user_id from memberships where tenant_id = ${String(j.requested_by_tenant_id)} order by created_at limit 1`))[0] : undefined;
      if (member?.user_id) await this.notifications.emit(tx, String(member.user_id), 'claim.update', 'جاهز تقرير التقدير', `صدر تقرير تقدير الأضرار بإجمالي ${(total / 100).toLocaleString('en-US')} ر.س قبل الضريبة.`, undefined, undefined);
      return { total };
    });
    await this.audit.record({ category: 'orders', action: 'assessment.submit', objectType: 'assessment_job', objectRef: id, result: 'ok', tenantId: t });
    return { id, status: 'submitted', totalMinor: result.total };
  }

  /** The carrier shows an OTP to collect the vehicle back from the centre. */
  async requestHandoverOtp(id: string): Promise<Row> {
    return this.db.worker(async (tx) => {
      const j = await this.load(tx, id);
      if (j.status !== 'submitted') throw new BadRequestException({ error: 'report_not_submitted', status: j.status });
      const phone = '+966500000000';
      const sent = await this.gateway.call(GatewayRoute.otpSend, { phone, purpose: 'handover' });
      const otpId = String((sent.data as Row).otpId ?? 'stub');
      const ch = rows(await tx.execute(sql`insert into otp_challenges (phone, purpose, ref_type, ref_id, gateway_ref, max_attempts, expires_at) values (${phone}, 'handover'::otp_purpose, 'assessment_job', ${id}, ${otpId}, 5, now() + interval '10 minutes') returning id`))[0]!;
      return { challengeId: String(ch.id), ...(DEV_MODE ? { devCode: String((sent.data as Row).devCode ?? '000000') } : {}) };
    });
  }

  async confirmHandover(id: string, challengeId: string, code: string): Promise<Row> {
    const t = this.centre();
    await this.db.worker(async (tx) => {
      const j = await this.load(tx, id);
      if (j.status !== 'submitted') throw new BadRequestException({ error: 'report_not_submitted', status: j.status });
      const ch = rows(await tx.execute(sql`select gateway_ref, expires_at from otp_challenges where id = ${challengeId} and purpose = 'handover' and ref_id = ${id} limit 1`))[0];
      if (!ch) throw new BadRequestException({ error: 'challenge_not_found' });
      if (new Date(String(ch.expires_at)).getTime() < Date.now()) throw new BadRequestException({ error: 'otp_expired' });
      const verify = await this.gateway.otpVerify(String(ch.gateway_ref), code);
      if (!(verify.data as Row).verified) {
        await tx.execute(sql`update otp_challenges set attempts = attempts + 1 where id = ${challengeId}`);
        throw new BadRequestException({ error: 'otp_mismatch' });
      }
      await tx.execute(sql`update otp_challenges set verified_at = now() where id = ${challengeId}`);
      await tx.execute(sql`update assessment_jobs set status = 'handed_back' where id = ${id}`);
      await tx.execute(sql`insert into vehicle_events (vehicle_id, type, ref_type, ref_id, ref_code, actor_user_id, data) values (${String(j.vehicle_id)}, 'assessment.handed_back', 'order', ${String(j.trip_order_id)}, (select code from orders o where o.id = ${String(j.trip_order_id)}), ${currentCtx().userId ?? null}, '{}'::jsonb)`);
    });
    await this.audit.record({ category: 'orders', action: 'assessment.handover', objectType: 'assessment_job', objectRef: id, result: 'ok', tenantId: t });
    return { id, status: 'handed_back' };
  }
}
