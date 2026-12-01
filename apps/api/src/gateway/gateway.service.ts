import { Injectable, Logger, type OnModuleInit } from '@nestjs/common';
import { randomBytes } from 'node:crypto';
import { sql } from '@caraj/db';
import { DatabaseService } from '../database/database.service';
import { currentCtx } from '../database/context';
import { loadConfig } from '../config/config';
import { buildAdapters, type GatewayAdapter, type WebhookVerdict } from './adapters';
import { GatewayRoute } from './routes';

interface RoutePolicy {
  route: string;
  connectorKey: string;
  timeoutMs: number;
  retries: number;
  idempotency: string | null;
  fallback: string | null;
}

export interface GatewayResult<T = Record<string, unknown>> {
  gwId: string;
  data: T;
}

export class GatewayError extends Error {
  constructor(
    readonly gwId: string,
    readonly route: string,
    message: string,
  ) {
    super(message);
    this.name = 'GatewayError';
  }
}

const SENSITIVE = new Set(['password', 'code', 'devcode', 'otp', 'secret', 'token', 'iban', 'national_id', 'nationalid', 'card', 'pan', 'phone', 'to']);

function redact(obj: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    out[k] = SENSITIVE.has(k.toLowerCase()) ? '[redacted]' : v;
  }
  return out;
}

// Default connector for routes without an explicit seeded policy.
const FALLBACK_CONNECTOR: Record<string, string> = {
  '/v1/address/verify': 'national_address',
  '/v1/identity/nafath': 'nafath',
  '/v1/push': 'expo_push',
};

@Injectable()
export class GatewayService implements OnModuleInit {
  private readonly log = new Logger('Gateway');
  private readonly adapters: Map<string, GatewayAdapter>;
  private readonly policies = new Map<string, RoutePolicy>();
  private readonly idempotencyCache = new Map<string, GatewayResult>();

  constructor(private readonly db: DatabaseService) {
    this.adapters = buildAdapters(loadConfig().gatewayMode);
  }

  async onModuleInit(): Promise<void> {
    const rows = (await this.db.worker((tx) =>
      tx.execute(sql`select route, connector_key, timeout_ms, retries, idempotency, fallback from gateway_route_policies where active`),
    )) as Array<Record<string, unknown>>;
    for (const r of rows) {
      this.policies.set(String(r.route), {
        route: String(r.route),
        connectorKey: String(r.connector_key),
        timeoutMs: Number(r.timeout_ms),
        retries: Number(r.retries),
        idempotency: (r.idempotency as string) ?? null,
        fallback: (r.fallback as string) ?? null,
      });
    }
    this.log.log(`loaded ${this.policies.size} route policies (mode=${loadConfig().gatewayMode})`);
  }

  private connectorFor(route: string): string {
    return this.policies.get(route)?.connectorKey ?? FALLBACK_CONNECTOR[route] ?? 'unknown';
  }

  /** Call an internal gateway route. Logs a gw_ correlation id to gateway_call_logs. */
  async call<T = Record<string, unknown>>(
    route: string,
    payload: Record<string, unknown>,
    opts: { idempotencyKey?: string } = {},
  ): Promise<GatewayResult<T>> {
    const cacheKey = opts.idempotencyKey ? `${route}::${opts.idempotencyKey}` : null;
    if (cacheKey && this.idempotencyCache.has(cacheKey)) {
      return this.idempotencyCache.get(cacheKey) as GatewayResult<T>;
    }

    const gwId = `gw_${randomBytes(5).toString('hex')}`;
    const connectorKey = this.connectorFor(route);
    const adapter = this.adapters.get(connectorKey);
    const tenantId = currentCtx().tenantId ?? null;
    const started = Date.now();
    let ok = false;
    let statusCode = 200;
    let response: Record<string, unknown> = {};

    try {
      if (!adapter) throw new Error(`no adapter for connector ${connectorKey}`);
      response = await adapter.handle(route, payload);
      ok = true;
    } catch (err) {
      statusCode = 502;
      response = { error: (err as Error).message };
      throw new GatewayError(gwId, route, (err as Error).message);
    } finally {
      const durationMs = Date.now() - started;
      await this.writeLog({ gwId, route, connectorKey, tenantId, statusCode, ok, durationMs, payload, response });
    }

    const result: GatewayResult<T> = { gwId, data: response as T };
    if (cacheKey) this.idempotencyCache.set(cacheKey, { gwId, data: response });
    return result;
  }

  private async writeLog(l: {
    gwId: string;
    route: string;
    connectorKey: string;
    tenantId: string | null;
    statusCode: number;
    ok: boolean;
    durationMs: number;
    payload: Record<string, unknown>;
    response: Record<string, unknown>;
  }): Promise<void> {
    const req = JSON.stringify(redact(l.payload));
    const res = JSON.stringify(redact(l.response));
    try {
      await this.db.worker((tx) =>
        tx.execute(sql`
          insert into gateway_call_logs (id, route, connector_key, tenant_id, status_code, ok, duration_ms, attempt, request_redacted, response_redacted)
          values (${l.gwId}, ${l.route}, ${l.connectorKey}, ${l.tenantId}, ${l.statusCode}, ${l.ok}, ${l.durationMs}, 1, ${req}::jsonb, ${res}::jsonb)
        `),
      );
    } catch (err) {
      this.log.warn(`failed to write call log ${l.gwId}: ${(err as Error).message}`);
    }
  }

  /**
   * Ingest a vendor webhook exactly once (unique vendor + vendor_event_id).
   * Returns true when newly stored (caller should emit the domain event).
   */
  async ingestWebhook(vendor: string, headers: Record<string, string>, body: Record<string, unknown>): Promise<{ stored: boolean; verdict: WebhookVerdict }> {
    const adapter = this.adapters.get(vendor);
    const verdict: WebhookVerdict = adapter?.verifyWebhook?.(headers, body) ?? {
      ok: true,
      eventId: String(body.id ?? `evt_${randomBytes(5).toString('hex')}`),
      type: String(body.type ?? 'unknown'),
    };
    const payload = JSON.stringify(body);
    const rows = (await this.db.worker((tx) =>
      tx.execute(sql`
        insert into gateway_webhooks (vendor, vendor_event_id, type, signature_ok, payload, processed_at)
        values (${vendor}, ${verdict.eventId}, ${verdict.type}, ${verdict.ok}, ${payload}::jsonb, now())
        on conflict (vendor, vendor_event_id) do nothing
        returning id
      `),
    )) as Array<Record<string, unknown>>;
    return { stored: rows.length > 0, verdict };
  }

  // ── typed facade for feature modules ───────────────────────────────────────
  otpSend(phone: string, purpose: string) {
    return this.call(GatewayRoute.otpSend, { phone, purpose }, { idempotencyKey: `${phone}:${purpose}` });
  }
  otpVerify(otpId: string, code: string) {
    return this.call(GatewayRoute.otpVerify, { otpId, code });
  }
  emailSend(to: string, template: string, data: Record<string, unknown> = {}) {
    return this.call(GatewayRoute.emailSend, { to, template, ...data });
  }
  geoRoute(coordinates: [number, number][]) {
    return this.call(GatewayRoute.geoRoute, { coordinates });
  }
  filesPresign(key: string, contentType: string, size: number) {
    return this.call(GatewayRoute.filesPresign, { key, contentType, size }, { idempotencyKey: key });
  }
  paymentCreate(orderId: string, amountMinor: number) {
    return this.call(GatewayRoute.payments, { orderId, amountMinor }, { idempotencyKey: orderId });
  }
}
