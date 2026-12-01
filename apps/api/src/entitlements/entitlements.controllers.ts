import { BadRequestException, Body, Controller, ForbiddenException, Get, Param, Post, UnauthorizedException, UseGuards } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { sql } from '@caraj/db';
import { DatabaseService } from '../database/database.service';
import { currentCtx } from '../database/context';
import { AuditService } from '../tenancy/audit.service';
import { PlatformGuard } from '../tenancy/guards';
import { EntitlementsService } from './entitlements.service';

type Row = Record<string, unknown>;
const rows = (r: unknown): Row[] => r as Row[];

const SELF_SERVE = new Set(['transport', 'storage']);
const LICENSED = new Set(['auction', 'ownership']);

@ApiTags('admin')
@UseGuards(PlatformGuard)
@Controller('admin/entitlements')
export class AdminEntitlementsController {
  constructor(
    private readonly db: DatabaseService,
    private readonly entitlements: EntitlementsService,
  ) {}

  /** AdminEntitlements — effective entitlements for a tenant (resolution output). */
  @Get(':tenantCode')
  async forTenant(@Param('tenantCode') tenantCode: string): Promise<{ tenant: string; effective: Record<string, unknown> }> {
    const id = (await this.db.admin((tx) => tx.execute(sql`select id from tenants where code = ${tenantCode} limit 1`).then(rows)))[0]?.id as string | undefined;
    if (!id) throw new BadRequestException({ error: 'tenant_not_found' });
    return { tenant: tenantCode, effective: await this.entitlements.resolve(id) };
  }
}

@ApiTags('provider')
@Controller('provider/services')
export class ProviderServicesController {
  constructor(
    private readonly db: DatabaseService,
    private readonly entitlements: EntitlementsService,
    private readonly audit: AuditService,
  ) {}

  private requireTenant(): string {
    const ctx = currentCtx();
    if (!ctx.userId) throw new UnauthorizedException({ error: 'no_session' });
    if (!ctx.tenantId) throw new ForbiddenException({ error: 'no_active_tenant' });
    return ctx.tenantId;
  }

  /** ProviderServices — the tenant's own effective entitlements + module states. */
  @Get()
  async mine(): Promise<{ modules: Row[]; effective: Record<string, unknown> }> {
    const tenantId = this.requireTenant();
    const modules = await this.db.app((tx) => tx.execute(sql`select module, state from module_activations where tenant_id = ${tenantId} order by module`).then(rows));
    return { modules, effective: await this.entitlements.resolve(tenantId) };
  }

  /**
   * Activate/deactivate a module (wf-08). transport/storage are self-serve (→ on);
   * auction/ownership are licensed (→ review, pending admin approval in AdminAuctions).
   */
  @Post('modules')
  async setModule(@Body() body: { module?: string; activate?: boolean }): Promise<{ module: string; state: string }> {
    const tenantId = this.requireTenant();
    const mod = String(body.module ?? '');
    if (!SELF_SERVE.has(mod) && !LICENSED.has(mod)) throw new BadRequestException({ error: 'invalid_module' });
    const activate = body.activate !== false;
    const state = !activate ? 'off' : SELF_SERVE.has(mod) ? 'on' : 'review';

    await this.db.worker((tx) =>
      tx.execute(sql`
        insert into module_activations (tenant_id, module, state, changed_by, changed_at)
        values (${tenantId}, ${mod}::module_key, ${state}::module_state, ${currentCtx().userId ?? null}, now())
        on conflict (tenant_id, module) do update set state = ${state}::module_state, changed_by = ${currentCtx().userId ?? null}, changed_at = now()`),
    );
    this.entitlements.invalidate(tenantId);
    await this.audit.record({
      category: 'entitlement',
      action: activate ? 'module.activate' : 'module.deactivate',
      objectType: 'module',
      objectRef: mod,
      result: 'ok',
      tenantId,
      details: `state=${state}`,
    });
    return { module: mod, state };
  }
}

/** Dev-only: demonstrates resolution (incl. module gating), limit and consume. */
@Controller('_diag')
export class EntitlementsDiagController {
  constructor(
    private readonly db: DatabaseService,
    private readonly entitlements: EntitlementsService,
  ) {}

  @Get('entitlements/:tenantCode')
  async diag(@Param('tenantCode') tenantCode: string) {
    const id = (await this.db.admin((tx) => tx.execute(sql`select id from tenants where code = ${tenantCode} limit 1`).then(rows)))[0]?.id as string;
    const eff = await this.entitlements.resolve(id);
    const pick = (k: string) => ({ key: k, ...eff[k] });

    let overLimitRejected = false;
    const max = eff['fleet.drivers']?.max ?? 0;
    try {
      await this.entitlements.consume(id, 'fleet.drivers', max + 1);
    } catch {
      overLimitRejected = true; // rolled back, no mutation
    }
    const within = await this.entitlements.consume(id, 'fleet.drivers', 1);
    const limitAfter = await this.entitlements.limit(id, 'fleet.drivers');
    // keep the DB seed-faithful
    await this.db.worker((tx) => tx.execute(sql`delete from usage_counters where tenant_id = ${id} and feature_key = 'fleet.drivers'`));

    return {
      tenant: tenantCode,
      features: [pick('tracking.live'), pick('fleet.drivers'), pick('auction.events')],
      consume: { overLimitRejected, withinLimitUsed: within.used, limitAfter },
    };
  }
}
