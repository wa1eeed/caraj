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

  /** AdminTenants — companies (co), providers (pv), or individuals (ind). */
  @Get()
  async list(@Query('type') type = 'co'): Promise<Row[]> {
    if (type === 'ind') {
      return this.db.admin(async (tx) =>
        rows(
          await tx.execute(sql`
            select u.code, u.name, u.phone, u.status, u.created_at
            from users u
            where not u.is_platform_staff and not exists (select 1 from memberships m where m.user_id = u.id)
            order by u.created_at desc limit 200`),
        ),
      );
    }
    const kind = type === 'pv' ? 'provider' : 'company';
    return this.db.admin(async (tx) =>
      rows(await tx.execute(sql`select code, name, type, status, created_at from tenants where type = ${kind} order by created_at desc limit 200`)),
    );
  }
}

@ApiTags('admin')
@UseGuards(PlatformGuard)
@Controller('admin/audit')
export class AdminAuditController {
  constructor(private readonly db: DatabaseService) {}

  /** AdminAuditLog — append-only, newest first (admin scope). */
  @Get()
  async list(@Query('limit') limit = '50'): Promise<Row[]> {
    const n = clampLimit(limit);
    return this.db.admin(async (tx) =>
      rows(
        await tx.execute(sql`
          select seq, ref, at, actor_type, actor_label, category, action, object_type, object_ref, result, reason
          from audit_events order by seq desc limit ${n}`),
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
