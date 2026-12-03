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

  /** AdminEntitlements catalog — the feature registry, plans and paid add-ons. */
  @Get('catalog')
  async catalog(): Promise<Row> {
    return this.db.admin(async (tx) => {
      const features = rows(await tx.execute(sql`select key, name_ar as name, module::text as module, type::text as type from features order by module, key`));
      const pf = rows(await tx.execute(sql`select p.key as plan, pf.feature_key, pf.enabled, pf.limit_value from plan_features pf join plans p on p.id = pf.plan_id`));
      const plans = rows(await tx.execute(sql`
        select p.key, p.name_ar as name, p.list_price_minor, p.per_order_fee_minor, p.billing_period::text as billing_period,
               (select count(*)::int from tenants t where t.plan_id = p.id) as tenants
        from plans p where p.active order by coalesce(p.list_price_minor, 1e15)`));
      const addons = rows(await tx.execute(sql`
        select a.key, a.name_ar as name, a.price_minor, a.period::text as period, a.plans, a.active,
               (select count(*)::int from tenant_addons ta where ta.addon_id = a.id) as active_count
        from addons a order by a.active desc, a.name_ar`));
      // pivot plan_features onto each feature
      const planKeys = ['basic', 'professional', 'enterprise'];
      const withPlans = features.map((f) => {
        const cols: Record<string, { enabled: boolean; limit: number | null } | null> = {};
        for (const pk of planKeys) {
          const row = pf.find((x) => x.feature_key === f.key && x.plan === pk);
          cols[pk] = row ? { enabled: Boolean(row.enabled), limit: row.limit_value == null ? null : Number(row.limit_value) } : null;
        }
        return { ...f, plans: cols };
      });
      const kpis = {
        features: features.length,
        limits: features.filter((f) => ['limit', 'monthly_limit', 'metered'].includes(String(f.type))).length,
        plans: plans.length,
        tenantsOnPlans: plans.reduce((a, p) => a + Number(p.tenants ?? 0), 0),
        activeAddons: addons.reduce((a, p) => a + Number(p.active_count ?? 0), 0),
      };
      return { features: withPlans, plans, addons, kpis };
    });
  }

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
