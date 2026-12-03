import { Controller, Get, Query, UnauthorizedException, UseGuards } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { sql } from '@caraj/db';
import { DatabaseService } from '../database/database.service';
import { currentCtx } from '../database/context';
import { AuditService } from './audit.service';
import { PermissionsService } from './permissions.service';
import { PlatformGuard } from './guards';

type Row = Record<string, unknown>;
const rows = (r: unknown): Row[] => r as Row[];
const clampLimit = (v: string) => Math.min(Math.max(Number(v) || 50, 1), 200);

@ApiTags('admin')
@UseGuards(PlatformGuard)
@Controller('admin/tenants')
export class AdminTenantsController {
  constructor(private readonly db: DatabaseService) {}

  /** AdminTenants — companies (co), providers (pv), or individuals (ind), each with its
   *  directory columns (users/vehicles/spend/credit · modules/claims/fee · cars/orders/spend). */
  @Get()
  async list(@Query('type') type = 'co'): Promise<Row[]> {
    if (type === 'ind') {
      return this.db.admin(async (tx) =>
        rows(await tx.execute(sql`
          select u.code, u.name, u.phone, u.status::text as status, u.created_at,
                 (select count(*)::int from vehicles v where v.owner_user_id = u.id) as cars,
                 (select count(*)::int from orders o where o.customer_user_id = u.id) as orders,
                 (select coalesce(sum(o.total_minor),0)::bigint from orders o where o.customer_user_id = u.id) as spend_minor
          from users u
          where not u.is_platform_staff and not exists (select 1 from memberships m where m.user_id = u.id)
          order by u.created_at desc limit 200`)),
      );
    }
    if (type === 'pv') {
      return this.db.admin(async (tx) =>
        rows(await tx.execute(sql`
          select t.code, t.name, t.status::text as status, t.fee_model::text as fee_model,
                 coalesce((select array_agg(ma.module::text order by ma.module) from module_activations ma where ma.tenant_id = t.id and ma.state = 'on'), '{}') as modules,
                 (select count(*)::int from claims c where c.provider_tenant_id = t.id and c.closed_at is null) as open_claims
          from tenants t where t.type = 'provider' order by t.created_at desc limit 200`)),
      );
    }
    return this.db.admin(async (tx) =>
      rows(await tx.execute(sql`
        select t.code, t.name, t.status::text as status,
               (select count(*)::int from memberships m where m.tenant_id = t.id) as users,
               (select count(*)::int from vehicles v where v.owner_tenant_id = t.id) as vehicles,
               (select coalesce(sum(o.total_minor),0)::bigint from orders o where o.client_tenant_id = t.id and o.created_at >= date_trunc('month', now())) as spend_minor,
               (select limit_minor from credit_accounts ca where ca.tenant_id = t.id) as credit_limit_minor
        from tenants t where t.type = 'company' order by t.created_at desc limit 200`)),
    );
  }
}

@ApiTags('admin')
@UseGuards(PlatformGuard)
@Controller('admin/audit')
export class AdminAuditController {
  constructor(private readonly db: DatabaseService) {}

  /** AdminAuditLog — append-only, newest first (admin scope). Optional category filter. */
  @Get()
  async list(@Query('limit') limit = '50', @Query('category') category?: string): Promise<Row[]> {
    const n = clampLimit(limit);
    // design tabs → the audit categories they cover
    const groups: Record<string, string[]> = { auth: ['auth'], finance: ['finance', 'claims'], config: ['config', 'entitlement', 'role', 'api', 'data_export', 'privacy'], impersonation: ['impersonation'] };
    const cats = category && groups[category] ? groups[category] : null;
    const filter = cats ? sql`where e.category in (${sql.join(cats.map((c) => sql`${c}`), sql`, `)})` : sql``;
    return this.db.admin(async (tx) =>
      rows(
        await tx.execute(sql`
          select e.seq, e.ref, e.at, e.actor_type, e.actor_label, e.category, e.action, e.object_type, e.object_ref,
                 e.result, e.reason, e.details, e.diff, e.device,
                 right(e.hash, 8) as hash_tail, right(e.prev_hash, 8) as prev_hash_tail,
                 t.name as tenant_name, t.code as tenant_code
          from audit_events e left join tenants t on t.id = e.tenant_id
          ${filter}
          order by e.seq desc limit ${n}`),
      ),
    );
  }
}

@ApiTags('me')
@Controller('me')
export class MeController {
  constructor(private readonly perms: PermissionsService) {}

  /** The authenticated user's effective permission keys for the active tenant. */
  @Get('permissions')
  async permissions(): Promise<{ permissions: string[] }> {
    const ctx = currentCtx();
    if (!ctx.userId) throw new UnauthorizedException({ error: 'no_session' });
    const set = await this.perms.permissionsFor(ctx.userId, ctx.tenantId ?? null);
    return { permissions: [...set].sort() };
  }
}

/** Dev-only: proves the audit log is append-only and its hash chain verifies (wf-27). */
@Controller('_diag')
export class AuditDiagController {
  constructor(
    private readonly audit: AuditService,
    private readonly db: DatabaseService,
  ) {}

  @Get('audit')
  async diag(): Promise<{ before: number; after: number; appended: number; chainBrokenAtSeq: number | null }> {
    const before = await this.count();
    await this.audit.record({ category: 'api', action: 'diag.ping', result: 'info', actorType: 'system', details: 'audit diag' });
    const after = await this.count();
    const v = rows(await this.db.admin((tx) => tx.execute(sql`select app.audit_verify() as v`)));
    return { before, after, appended: after - before, chainBrokenAtSeq: (v[0]?.v as number) ?? null };
  }

  private count(): Promise<number> {
    return this.db.admin(async (tx) => Number(rows(await tx.execute(sql`select count(*)::int as c from audit_events`))[0]?.c));
  }
}
