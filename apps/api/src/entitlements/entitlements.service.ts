import { ForbiddenException, Injectable } from '@nestjs/common';
import { sql, type Transaction } from '@caraj/db';
import { DatabaseService } from '../database/database.service';

type Row = Record<string, unknown>;
const rows = (r: unknown): Row[] => r as Row[];
const numOrNull = (v: unknown): number | null => (v == null ? null : Number(v));

export type FeatureType = 'boolean' | 'limit' | 'monthly_limit' | 'metered';
const MANAGED_MODULES = new Set(['transport', 'storage', 'auction', 'ownership']);

export interface EffectiveEntitlement {
  module: string;
  type: FeatureType;
  allowed: boolean;
  /** null = unlimited (for non-boolean features). */
  max: number | null;
  moduleActive: boolean;
  reason: 'ok' | 'not_in_plan' | 'module_inactive';
}
export type EffectiveEntitlements = Record<string, EffectiveEntitlement>;

export interface LimitState {
  max: number | null;
  used: number;
  remaining: number | null;
  nearLimit: boolean; // ≥85%
}

const CACHE_TTL_MS = 60_000;

/**
 * Entitlement engine (docs/06). Single source of truth for "may tenant T use
 * feature F, and how much?". Resolution order: plan → add-ons → override →
 * module activation. Cached per tenant (in-memory here; Redis in prod — see NOTES).
 */
@Injectable()
export class EntitlementsService {
  constructor(private readonly db: DatabaseService) {}
  private readonly cache = new Map<string, { value: EffectiveEntitlements; expires: number }>();

  invalidate(tenantId: string): void {
    this.cache.delete(tenantId);
  }

  async resolve(tenantId: string): Promise<EffectiveEntitlements> {
    const hit = this.cache.get(tenantId);
    if (hit && hit.expires > Date.now()) return hit.value;
    const value = await this.db.worker((tx) => this.compute(tx, tenantId));
    this.cache.set(tenantId, { value, expires: Date.now() + CACHE_TTL_MS });
    return value;
  }

  private async compute(tx: Transaction, tenantId: string): Promise<EffectiveEntitlements> {
    const planId = rows(await tx.execute(sql`select plan_id from tenants where id = ${tenantId} limit 1`))[0]?.plan_id as string | undefined;
    const features = rows(await tx.execute(sql`select key, module, type from features`));
    const planFeatures = rows(await tx.execute(sql`select feature_key, enabled, limit_value from plan_features where plan_id = ${planId ?? null}`));
    const addonFeatures = rows(
      await tx.execute(sql`
        select af.feature_key, af.grant_bool, af.increment
        from tenant_addons ta join addon_features af on af.addon_id = ta.addon_id
        where ta.tenant_id = ${tenantId} and ta.starts_at <= now() and (ta.ends_at is null or ta.ends_at > now())`),
    );
    const overrides = rows(
      await tx.execute(sql`select feature_key, enabled, limit_value from tenant_overrides where tenant_id = ${tenantId} and (expires_at is null or expires_at > now())`),
    );
    const modules = rows(await tx.execute(sql`select module, state from module_activations where tenant_id = ${tenantId}`));
    const moduleState = new Map(modules.map((m) => [String(m.module), String(m.state)]));

    const base = new Map(planFeatures.map((p) => [String(p.feature_key), { enabled: p.enabled === true, max: numOrNull(p.limit_value) }]));
    const result: EffectiveEntitlements = {};

    for (const f of features) {
      const key = String(f.key);
      const module = String(f.module);
      const type = String(f.type) as FeatureType;
      const b = base.get(key) ?? { enabled: false, max: null };
      let enabled = b.enabled;
      let max = b.max;

      for (const af of addonFeatures.filter((a) => a.feature_key === key)) {
        if (af.grant_bool === true) enabled = true;
        if (af.increment != null) max = (max ?? 0) + Number(af.increment);
      }
      const ov = overrides.find((o) => o.feature_key === key);
      if (ov) {
        if (ov.enabled != null) enabled = ov.enabled === true;
        if (ov.limit_value != null) max = Number(ov.limit_value);
      }

      const moduleActive = MANAGED_MODULES.has(module) ? moduleState.get(module) === 'on' : true;
      const granted = enabled;
      const reason: EffectiveEntitlement['reason'] = !granted ? 'not_in_plan' : !moduleActive ? 'module_inactive' : 'ok';
      result[key] = { module, type, allowed: granted && moduleActive, max, moduleActive, reason };
    }
    return result;
  }

  async can(tenantId: string, key: string): Promise<boolean> {
    return (await this.resolve(tenantId))[key]?.allowed ?? false;
  }

  private periodFor(type: FeatureType): string {
    if (type === 'monthly_limit' || type === 'metered') {
      const now = new Date();
      // Asia/Riyadh = UTC+3, no DST.
      const r = new Date(now.getTime() + 3 * 3_600_000);
      return `${r.getUTCFullYear()}-${String(r.getUTCMonth() + 1).padStart(2, '0')}`;
    }
    return 'lifetime';
  }

  async limit(tenantId: string, key: string): Promise<LimitState> {
    const ent = (await this.resolve(tenantId))[key];
    const max = ent?.max ?? null;
    const period = this.periodFor((ent?.type ?? 'limit') as FeatureType);
    const used = await this.db.worker(async (tx) => {
      const r = rows(await tx.execute(sql`select used from usage_counters where tenant_id = ${tenantId} and feature_key = ${key} and period = ${period} limit 1`));
      return Number(r[0]?.used ?? 0);
    });
    const remaining = max == null ? null : Math.max(0, max - used);
    const nearLimit = max != null && max > 0 && used / max >= 0.85;
    return { max, used, remaining, nearLimit };
  }

  /** Atomically consume `n` units; rejects when it would exceed the limit. */
  async consume(tenantId: string, key: string, n = 1): Promise<LimitState> {
    const ent = (await this.resolve(tenantId))[key];
    if (!ent || !ent.allowed) throw new ForbiddenException({ error: 'feature_locked', feature: key, reason: ent?.reason ?? 'not_in_plan' });
    const max = ent.max;
    const period = this.periodFor(ent.type);
    return this.db.worker(async (tx) => {
      const r = rows(
        await tx.execute(sql`
          insert into usage_counters (tenant_id, feature_key, period, used)
          values (${tenantId}, ${key}, ${period}, ${n})
          on conflict (tenant_id, feature_key, period) do update set used = usage_counters.used + ${n}, updated_at = now()
          returning used`),
      );
      const used = Number(r[0]?.used);
      if (max != null && used > max) {
        // reject → throwing rolls back the increment
        throw new ForbiddenException({ error: 'limit_reached', feature: key, max, used: used - n });
      }
      const remaining = max == null ? null : Math.max(0, max - used);
      return { max, used, remaining, nearLimit: max != null && max > 0 && used / max >= 0.85 };
    });
  }
}
