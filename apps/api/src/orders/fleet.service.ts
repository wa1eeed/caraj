import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { sql } from '@caraj/db';
import { randomBytes, createHash } from 'node:crypto';
import { DatabaseService } from '../database/database.service';
import { currentCtx } from '../database/context';
import { AuditService } from '../tenancy/audit.service';
import { NotificationService } from '../notifications/notification.service';
import { GatewayService } from '../gateway/gateway.service';
import { GatewayRoute } from '../gateway/routes';

type Row = Record<string, unknown>;
const rows = (r: unknown): Row[] => r as Row[];
const DEV_MODE = process.env.NODE_ENV !== 'production';
const INVITE_TTL_HOURS = 72; // wf-25: driver invite valid 72h
const hashToken = (t: string) => createHash('sha256').update(t).digest('hex');

export interface InviteDriverInput { name: string; phone: string; nationalIdLast4?: string; truckId?: string; branchId?: string }
export interface AcceptInviteInput { token: string; licenceExpiresOn?: string; licenceFileId?: string; idFileId?: string; selfieFileId?: string }

/** Driver onboarding (wf-25). A provider invites a driver (SMS link, 72h); the driver
 *  confirms their phone and uploads documents → a pending_review profile; the provider
 *  approves → active. Active drivers become assignable in the transport workflow. */
@Injectable()
export class FleetService {
  constructor(
    private readonly db: DatabaseService,
    private readonly audit: AuditService,
    private readonly notifications: NotificationService,
    private readonly gateway: GatewayService,
  ) {}

  private tenant(): string {
    const t = currentCtx().tenantId;
    if (!t) throw new ForbiddenException({ error: 'no_provider_context' });
    return t;
  }

  /** Fleet drivers board (ProviderFleet → السائقون). */
  drivers(): Promise<Row[]> {
    this.tenant();
    return this.db.app((tx) =>
      tx.execute(sql`
        select u.code as user_code, u.name, u.phone, dp.status, dp.online, dp.licence_expires_on, dp.truck_id,
               (select 1 from transport_assignments a where a.driver_user_id = dp.user_id and a.released_at is null limit 1) as busy
        from driver_profiles dp join users u on u.id = dp.user_id
        where dp.tenant_id = app.current_tenant() order by dp.status, u.name`).then(rows),
    );
  }

  /** Pending/sent driver invitations (ProviderFleet). */
  invites(): Promise<Row[]> {
    this.tenant();
    return this.db.app((tx) =>
      tx.execute(sql`select id, name, phone, national_id_last4, status, expires_at, created_at from driver_invites where tenant_id = app.current_tenant() and status in ('sent','accepted') order by created_at desc`).then(rows),
    );
  }

  /** Invite a driver by phone (SMS link, 72h). */
  async invite(input: InviteDriverInput): Promise<Row> {
    const t = this.tenant();
    if (!input.name?.trim()) throw new BadRequestException({ error: 'name_required' });
    if (!input.phone?.trim()) throw new BadRequestException({ error: 'phone_required' });
    const token = randomBytes(16).toString('hex');
    const result = await this.db.worker(async (tx) => {
      const inv = rows(await tx.execute(sql`
        insert into driver_invites (tenant_id, name, phone, national_id_last4, truck_id, branch_id, token_hash, expires_at, status, invited_by)
        values (${t}, ${input.name.trim()}, ${input.phone.trim()}, ${input.nationalIdLast4 ?? null}, ${input.truckId ?? null}, ${input.branchId ?? null}, ${hashToken(token)}, now() + interval '${sql.raw(String(INVITE_TTL_HOURS))} hours', 'sent', ${currentCtx().userId ?? null})
        returning id`))[0]!;
      await this.gateway.call(GatewayRoute.sms, { phone: input.phone, template: 'driver_invite', token });
      return { id: String(inv.id) };
    });
    await this.audit.record({ category: 'role', action: 'driver.invite', objectType: 'driver_invite', objectRef: result.id, result: 'ok', tenantId: t });
    return { id: result.id, status: 'sent', expiresInHours: INVITE_TTL_HOURS, ...(DEV_MODE ? { token } : {}) };
  }

  /** Driver accepts the invite (token) and submits documents → pending_review profile. */
  async acceptInvite(input: AcceptInviteInput): Promise<Row> {
    if (!input.token?.trim()) throw new BadRequestException({ error: 'token_required' });
    const result = await this.db.worker(async (tx) => {
      const inv = rows(await tx.execute(sql`select id, tenant_id, name, phone, national_id_last4, truck_id, branch_id, status, expires_at from driver_invites where token_hash = ${hashToken(input.token)} limit 1`))[0];
      if (!inv) throw new NotFoundException({ error: 'invite_not_found' });
      if (inv.status !== 'sent') throw new BadRequestException({ error: 'invite_not_open', status: inv.status });
      if (new Date(String(inv.expires_at)).getTime() < Date.now()) {
        await tx.execute(sql`update driver_invites set status = 'expired' where id = ${String(inv.id)}`);
        throw new BadRequestException({ error: 'invite_expired' });
      }
      // find or create the driver user by phone
      let user = rows(await tx.execute(sql`select id, code from users where phone = ${String(inv.phone)} limit 1`))[0];
      if (!user) user = rows(await tx.execute(sql`insert into users (phone, name) values (${String(inv.phone)}, ${String(inv.name)}) returning id, code`))[0]!;
      const uid = String(user.id);
      await tx.execute(sql`
        insert into driver_profiles (user_id, tenant_id, licence_expires_on, licence_file_id, id_file_id, selfie_file_id, truck_id, branch_id, status)
        values (${uid}, ${String(inv.tenant_id)}, ${input.licenceExpiresOn ?? null}, ${input.licenceFileId ?? null}, ${input.idFileId ?? null}, ${input.selfieFileId ?? null}, ${inv.truck_id ? String(inv.truck_id) : null}, ${inv.branch_id ? String(inv.branch_id) : null}, 'pending_review')
        on conflict (user_id, tenant_id) do update set licence_expires_on = excluded.licence_expires_on, status = 'pending_review'`);
      // a driver is a member of the provider tenant (driver role) so the provider can see them (users RLS)
      const role = rows(await tx.execute(sql`select id from roles where tenant_id = ${String(inv.tenant_id)} and key = 'driver' limit 1`))[0];
      if (role) await tx.execute(sql`insert into memberships (tenant_id, user_id, role_id) values (${String(inv.tenant_id)}, ${uid}, ${String(role.id)}) on conflict do nothing`);
      await tx.execute(sql`update driver_invites set status = 'accepted', user_id = ${uid} where id = ${String(inv.id)}`);
      return { userCode: String(user.code), tenantId: String(inv.tenant_id), userId: uid };
    });
    await this.audit.record({ category: 'role', action: 'driver.accept_invite', objectType: 'driver_profile', objectRef: result.userCode, result: 'ok', tenantId: result.tenantId });
    return { userCode: result.userCode, status: 'pending_review' };
  }

  /** Provider approves a pending driver → active (assignable). */
  async approve(userCode: string): Promise<Row> {
    const t = this.tenant();
    const result = await this.db.worker(async (tx) => {
      const u = rows(await tx.execute(sql`select id, code from users where code = ${userCode} limit 1`))[0];
      if (!u) throw new NotFoundException({ error: 'driver_not_found' });
      const dp = rows(await tx.execute(sql`select status from driver_profiles where user_id = ${String(u.id)} and tenant_id = ${t} limit 1`))[0];
      if (!dp) throw new NotFoundException({ error: 'driver_not_found' });
      if (dp.status !== 'pending_review') throw new BadRequestException({ error: 'not_pending_review', status: dp.status });
      await tx.execute(sql`update driver_profiles set status = 'active', approved_by = ${currentCtx().userId ?? null}, approved_at = now() where user_id = ${String(u.id)} and tenant_id = ${t}`);
      await tx.execute(sql`update driver_invites set status = 'approved' where tenant_id = ${t} and user_id = ${String(u.id)} and status = 'accepted'`);
      await this.notifications.emit(tx, String(u.id), 'driver.approved', 'تم اعتماد حسابك كسائق', 'يمكنك الآن استقبال المهام في تطبيق السائق.', '/driver');
      return { userCode };
    });
    await this.audit.record({ category: 'role', action: 'driver.approve', objectType: 'driver_profile', objectRef: userCode, result: 'ok', tenantId: t });
    return { userCode: result.userCode, status: 'active' };
  }

  /** Revoke a pending invitation. */
  async revokeInvite(id: string): Promise<Row> {
    const t = this.tenant();
    await this.db.worker((tx) => tx.execute(sql`update driver_invites set status = 'revoked' where id = ${id} and tenant_id = ${t} and status in ('sent','accepted')`));
    await this.audit.record({ category: 'role', action: 'driver.revoke_invite', objectType: 'driver_invite', objectRef: id, result: 'ok', tenantId: t });
    return { id, status: 'revoked' };
  }
}
