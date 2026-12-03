import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { sql } from '@caraj/db';
import { DatabaseService } from '../database/database.service';
import { PlatformGuard } from '../tenancy/guards';

type Row = Record<string, unknown>;

/** AdminIntegrations — the API-Gateway console (super-admin): connectors + per-connector
 *  health from the call log, per-route policies, incoming webhooks, and the raw call log.
 *  Secrets are never returned (only the masked key suffix). Platform staff only. */
@ApiTags('admin-integrations')
@UseGuards(PlatformGuard)
@Controller('admin/integrations')
export class AdminIntegrationsController {
  constructor(private readonly db: DatabaseService) {}

  /** Connectors with today's health (call count, success rate, avg latency) from the call log. */
  @Get('connectors')
  async connectors(): Promise<Row[]> {
    return this.db.admin(async (tx) =>
      (await tx.execute(sql`
        select c.key, c.name, c.capability, c.adapter, c.environment::text as environment, c.status::text as status, c.key_suffix, c.updated_at,
               coalesce(s.calls, 0) as calls,
               case when s.calls > 0 then round(100.0 * s.ok / s.calls, 1) else null end as ok_rate,
               s.avg_ms,
               (select string_agg(distinct rp.route, ' · ' order by rp.route) from gateway_route_policies rp where rp.connector_key = c.key) as routes
        from gateway_connectors c
        left join lateral (
          select count(*) as calls, count(*) filter (where ok) as ok, round(avg(duration_ms)) as avg_ms
          from gateway_call_logs l where l.connector_key = c.key and l.created_at >= now() - interval '1 day'
        ) s on true
        order by (c.status = 'connected') desc, c.key`)) as Row[],
    );
  }

  /** Per-route gateway policies (rate limit, timeout, retries, fallback, idempotency). */
  @Get('route-policies')
  async routePolicies(): Promise<Row[]> {
    return this.db.admin(async (tx) =>
      (await tx.execute(sql`
        select route, connector_key, rate_limit, timeout_ms, retries, backoff, fallback, idempotency
        from gateway_route_policies where active order by connector_key, route`)) as Row[],
    );
  }

  /** Incoming webhooks (signed, verified, processed exactly once). */
  @Get('webhooks')
  async webhooks(): Promise<Row[]> {
    return this.db.admin(async (tx) =>
      (await tx.execute(sql`
        select id, vendor, type, signature_ok, received_at, processed_at, error
        from gateway_webhooks order by received_at desc limit 20`)) as Row[],
    );
  }

  /** The four KPI tiles: today's call volume, success rate, connectors awaiting setup. */
  @Get('summary')
  async summary(): Promise<Row> {
    return this.db.admin(async (tx) => {
      const log = ((await tx.execute(sql`
        select count(*)::int as calls, count(*) filter (where ok)::int as ok, count(distinct connector_key)::int as connectors
        from gateway_call_logs where created_at >= now() - interval '1 day'`)) as Row[])[0] ?? {};
      const awaiting = ((await tx.execute(sql`select count(*)::int as n from gateway_connectors where status in ('disconnected','degraded')`)) as Row[])[0]?.n ?? 0;
      const pendingHooks = ((await tx.execute(sql`select count(*)::int as n from gateway_webhooks where processed_at is null`)) as Row[])[0]?.n ?? 0;
      const calls = Number(log.calls ?? 0);
      const ok = Number(log.ok ?? 0);
      return {
        callsToday: calls,
        connectors: Number(log.connectors ?? 0),
        successRate: calls > 0 ? Math.round((ok / calls) * 1000) / 10 : null,
        queued: Number(pendingHooks),
        awaitingSetup: Number(awaiting),
      };
    });
  }

  @Get('call-logs')
  async callLogs(@Query('limit') limit = '50'): Promise<Row[]> {
    const n = Math.min(Math.max(Number(limit) || 50, 1), 200);
    return this.db.admin(async (tx) =>
      (await tx.execute(sql`
        select l.id, l.route, l.connector_key, l.ok, l.status_code, l.duration_ms, l.attempt, l.created_at, t.name as tenant_name
        from gateway_call_logs l left join tenants t on t.id = l.tenant_id
        order by l.created_at desc limit ${n}`)) as Row[],
    );
  }
}
