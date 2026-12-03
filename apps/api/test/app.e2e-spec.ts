import type { INestApplication } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { execSync } from 'node:child_process';
import { join } from 'node:path';
import request from 'supertest';
import { sql } from '@caraj/db';
import { AppModule } from '../src/app.module';
import { AuthService } from '../src/identity/auth.service';
import { DatabaseService } from '../src/database/database.service';
import { makeContextMiddleware } from '../src/identity/session-context';

describe('CARAJ API — Phase 0 acceptance (e2e)', () => {
  let app: INestApplication;
  let server: ReturnType<INestApplication['getHttpServer']>;

  beforeAll(async () => {
    // Start every run from the canonical seed so the suite is re-runnable (its tests
    // mutate shared seed rows). Reseed truncates + re-applies seed.sql without a drop,
    // so it works while a dev server holds connections. Opt out with CARAJ_E2E_NO_RESEED=1.
    if (process.env.CARAJ_E2E_NO_RESEED !== '1') {
      try {
        execSync('db/tools/reseed.sh caraj', {
          cwd: join(__dirname, '..', '..', '..'),
          env: { ...process.env, PGHOST: process.env.PGHOST ?? 'localhost', PGUSER: process.env.PGUSER ?? 'postgres' },
          stdio: 'ignore',
        });
      } catch {
        // psql/superuser unavailable: fall back to whatever the DB already holds (e.g. a prior rebuild)
        console.warn('[e2e] reseed skipped (db/tools/reseed.sh failed); assuming a pre-seeded DB');
      }
    }
    process.env.DATABASE_URL = process.env.DATABASE_URL ?? 'postgres://aa@localhost:5432/caraj';
    process.env.GATEWAY_MODE = 'mock';
    app = await NestFactory.create(AppModule, { logger: false });
    app.setGlobalPrefix('api/v1');
    app.use(makeContextMiddleware(app.get(AuthService)));
    await app.init();
    server = app.getHttpServer();
  });

  afterAll(async () => {
    // remove test sessions/otp so the DB stays seed-faithful (worker has DELETE, not TRUNCATE)
    await app.get(DatabaseService).worker(async (tx) => {
      await tx.execute(sql`delete from sessions`);
      await tx.execute(sql`delete from otp_challenges`);
      await tx.execute(sql`delete from password_resets`);
    });
    await app.close();
  });

  it('health + gateway are up (mock)', async () => {
    const health = await request(server).get('/api/v1/health');
    expect(health.body.status).toBe('ok');
  });

  // wf-02 — OTP login → session → /me
  it('wf-02: OTP login issues a session and /me resolves the user + membership', async () => {
    const req = await request(server).post('/api/v1/auth/otp/request').send({ identifier: '+966501110002' });
    expect(req.body.challengeId).toBeTruthy();
    expect(req.body.devCode).toMatch(/^\d{4}$/);

    const verify = await request(server).post('/api/v1/auth/otp/verify').send({ challengeId: req.body.challengeId, code: req.body.devCode });
    expect(verify.status).toBe(201);
    const cookie = verify.headers['set-cookie'];
    expect(cookie).toBeTruthy();

    const me = await request(server).get('/api/v1/auth/me').set('Cookie', cookie);
    expect(me.body.code).toBe('US26AA02');
    expect(me.body.memberships.some((m: { tenant_code: string }) => m.tenant_code === 'CO26AB02')).toBe(true);
  });

  // wf-02 — lockout after 5 failed OTPs
  it('wf-02: 5 wrong OTPs lock the account', async () => {
    const req = await request(server).post('/api/v1/auth/otp/request').send({ identifier: '+966501110005' });
    for (let i = 0; i < 5; i++) {
      await request(server).post('/api/v1/auth/otp/verify').send({ challengeId: req.body.challengeId, code: '0000' });
    }
    const locked = await request(server).post('/api/v1/auth/otp/request').send({ identifier: '+966501110005' });
    expect(locked.status).toBe(403);
    expect(locked.body.error).toBe('account_locked');
    // unlock for repeatability
    await app.get(DatabaseService).worker((tx) => tx.execute(sql`update users set failed_otp_count = 0, locked_until = null where phone = '+966501110005'`));
  });

  // §C — API-level RLS: a provider sees only its own orders
  it('§C: RLS is enforced at the API level (provider sees a subset of orders)', async () => {
    const r = await request(server).get('/api/v1/_diag/rls?code=PV26AA03');
    expect(r.body.rlsEnforced).toBe(true);
    expect(r.body.visibleOrders).toBeLessThan(r.body.totalOrders);
    const co = await request(server).get('/api/v1/_diag/rls?code=CO26AB02');
    expect(co.body.rlsEnforced).toBe(true);
  });

  // wf-18 — entitlement resolution (plan→add-ons→override→module activation)
  it('wf-18: entitlements resolve with module gating and add-on stacking', async () => {
    const r = await request(server).get('/api/v1/_diag/entitlements/PV26AA03');
    const f = Object.fromEntries(r.body.features.map((x: { key: string }) => [x.key, x]));
    expect(f['tracking.live'].allowed).toBe(true);
    expect(f['fleet.drivers'].max).toBe(30); // plan 20 + add-on 10
    expect(f['auction.events'].allowed).toBe(false);
    expect(f['auction.events'].reason).toBe('module_inactive');
    expect(r.body.consume.overLimitRejected).toBe(true);
  });

  // wf-27 — audit append-only + hash chain
  it('wf-27: audit append keeps the hash chain intact', async () => {
    const r = await request(server).get('/api/v1/_diag/audit');
    expect(r.body.appended).toBe(1);
    expect(r.body.chainBrokenAtSeq).toBeNull();
  });

  // helper: resolve a seeded id by code
  const idOf = (tableSql: ReturnType<typeof sql>) =>
    app.get(DatabaseService).admin(async (tx) => String(((await tx.execute(tableSql)) as Record<string, unknown>[])[0]!.id));

  // wf-03 — the garage/fleet is RLS-scoped to the owner (individual sees only their own)
  it('wf-03: vehicles list is scoped to the owner', async () => {
    const userId = await idOf(sql`select id from users where code = 'US26AB12'`);
    const r = await request(server).get('/api/v1/vehicles').set('x-user-id', userId);
    expect(r.status).toBe(200);
    expect(Array.isArray(r.body)).toBe(true);
    expect(r.body.length).toBe(3); // the individual's three cars
    expect(r.body.every((v: { code: string }) => v.code.startsWith('VH'))).toBe(true);
  });

  it('wf-16: admin claims oversight — enriched list + platform decision (split)', async () => {
    const adminId = await idOf(sql`select id from users where code = 'US26AA01'`);
    const admin = (r: request.Test) => r.set('x-user-id', adminId);

    const list = await admin(request(server).get('/api/v1/admin/money/claims'));
    expect(list.status).toBe(200);
    const cl03 = (list.body as { code: string; claimant_name?: string; provider_name?: string; requested_minor: string }[]).find((c) => c.code === 'CL26AA03');
    expect(cl03?.provider_name).toBeTruthy(); // enriched with party names

    const decided = await admin(request(server).post('/api/v1/admin/money/claims/CL26AA03/decide'))
      .send({ outcome: 'split', compensateMinor: Math.round(Number(cl03!.requested_minor) / 2), reasoning: 'تحمّل مشترك بعد مقارنة الصور' });
    expect(decided.status).toBe(201);
  });

  it('wf-26: admin tenants directory — enriched per-type columns (platform-guarded)', async () => {
    const adminId = await idOf(sql`select id from users where code = 'US26AA01'`);
    const providerUser = await idOf(sql`select u.id from users u join memberships m on m.user_id = u.id where m.tenant_id = (select id from tenants where code = 'PV26AA03') limit 1`);
    const admin = (r: request.Test) => r.set('x-user-id', adminId);

    expect((await request(server).get('/api/v1/admin/tenants?type=co').set('x-user-id', providerUser)).status).toBe(403);

    const co = await admin(request(server).get('/api/v1/admin/tenants?type=co'));
    expect(co.status).toBe(200);
    const alofok = (co.body as { code: string; users: number; vehicles: number }[]).find((c) => c.code === 'CO26AB02');
    expect(alofok?.users).toBeGreaterThanOrEqual(1);
    expect(alofok?.vehicles).toBeGreaterThanOrEqual(1);

    const pv = await admin(request(server).get('/api/v1/admin/tenants?type=pv'));
    expect((pv.body as { code: string; modules: string[] }[]).find((p) => p.code === 'PV26AA03')?.modules).toContain('transport');

    const ind = await admin(request(server).get('/api/v1/admin/tenants?type=ind'));
    expect((ind.body as { code: string; cars: number }[]).find((u) => u.code === 'US26AB12')?.cars).toBeGreaterThanOrEqual(1);
  });

  it('wf-27: admin audit log — hash-chained rows, category filter (platform-guarded)', async () => {
    const adminId = await idOf(sql`select id from users where code = 'US26AA01'`);
    const providerUser = await idOf(sql`select u.id from users u join memberships m on m.user_id = u.id where m.tenant_id = (select id from tenants where code = 'PV26AA03') limit 1`);
    const admin = (r: request.Test) => r.set('x-user-id', adminId);

    expect((await request(server).get('/api/v1/admin/audit').set('x-user-id', providerUser)).status).toBe(403);

    const all = await admin(request(server).get('/api/v1/admin/audit?limit=60'));
    expect(all.status).toBe(200);
    expect(all.body.length).toBeGreaterThan(0);
    expect(all.body[0].hash_tail).toBeTruthy(); // every row carries its chain hash

    // the «المالية» tab groups finance + claims
    const fin = await admin(request(server).get('/api/v1/admin/audit?category=finance&limit=60'));
    expect((fin.body as { category: string }[]).every((r) => ['finance', 'claims'].includes(r.category))).toBe(true);
    expect(fin.body.some((r: { action: string }) => r.action === 'settlement.approve')).toBe(true);
  });

  it('wf-18: admin integrations console — connectors/policies/webhooks/summary (platform-guarded)', async () => {
    const adminId = await idOf(sql`select id from users where code = 'US26AA01'`);
    const providerUser = await idOf(sql`select u.id from users u join memberships m on m.user_id = u.id where m.tenant_id = (select id from tenants where code = 'PV26AA03') limit 1`);
    const admin = (r: request.Test) => r.set('x-user-id', adminId);

    expect((await request(server).get('/api/v1/admin/integrations/summary').set('x-user-id', providerUser)).status).toBe(403);

    const connectors = await admin(request(server).get('/api/v1/admin/integrations/connectors'));
    expect(connectors.status).toBe(200);
    expect(connectors.body.find((c: { key: string }) => c.key === 'authentica')).toBeTruthy();

    const policies = await admin(request(server).get('/api/v1/admin/integrations/route-policies'));
    expect(policies.body.length).toBeGreaterThan(0);

    const hooks = await admin(request(server).get('/api/v1/admin/integrations/webhooks'));
    expect(hooks.body.length).toBeGreaterThan(0);

    const summary = await admin(request(server).get('/api/v1/admin/integrations/summary'));
    expect(summary.body.callsToday).toBeGreaterThanOrEqual(8); // seeded call log
    expect(summary.body.awaitingSetup).toBeGreaterThanOrEqual(1); // payment is disconnected
  });

  it('wf-18: admin entitlements catalog — features/plans/addons with plan columns (platform-guarded)', async () => {
    const adminId = await idOf(sql`select id from users where code = 'US26AA01'`);
    const providerUser = await idOf(sql`select u.id from users u join memberships m on m.user_id = u.id where m.tenant_id = (select id from tenants where code = 'PV26AA03') limit 1`);

    expect((await request(server).get('/api/v1/admin/entitlements/catalog').set('x-user-id', providerUser)).status).toBe(403);

    const r = await request(server).get('/api/v1/admin/entitlements/catalog').set('x-user-id', adminId);
    expect(r.status).toBe(200);
    expect(r.body.features.length).toBeGreaterThan(0);
    expect(r.body.plans.length).toBe(3);
    expect(r.body.addons.length).toBeGreaterThan(0);
    // a limit feature exposes its per-plan limits (basic < professional)
    const ev = (r.body.features as { key: string; plans: Record<string, { limit: number | null }> }[]).find((f) => f.key === 'auction.events');
    expect(ev?.plans.basic?.limit).toBe(2);
    expect(ev?.plans.professional?.limit).toBe(10);
  });

  it('wf-18: admin overview — platform-guarded KPIs, providers table, pending registrations', async () => {
    const adminId = await idOf(sql`select id from users where code = 'US26AA01'`);
    const providerUser = await idOf(sql`select u.id from users u join memberships m on m.user_id = u.id where m.tenant_id = (select id from tenants where code = 'PV26AA03') limit 1`);

    expect((await request(server).get('/api/v1/admin/overview').set('x-user-id', providerUser)).status).toBe(403);

    const r = await request(server).get('/api/v1/admin/overview').set('x-user-id', adminId);
    expect(r.status).toBe(200);
    expect(r.body.kpis.providersActive).toBeGreaterThanOrEqual(1);
    expect(typeof r.body.kpis.revenueMonth).toBe('number');
    expect(r.body.providers.find((p: { code: string }) => p.code === 'PV26AA03').modules).toContain('transport');
    expect((r.body.pending as { tenant_code: string }[]).some((p) => p.tenant_code === 'PV26AB09')).toBe(true);
  });

  it('AdminBilling: code-sequences — per-prefix issued/last/next ID-numbering state (platform-guarded)', async () => {
    const adminId = await idOf(sql`select id from users where code = 'US26AA01'`);
    const providerUser = await idOf(sql`select u.id from users u join memberships m on m.user_id = u.id where m.tenant_id = (select id from tenants where code = 'PV26AA03') limit 1`);

    expect((await request(server).get('/api/v1/admin/money/code-sequences').set('x-user-id', providerUser)).status).toBe(403);

    const r = await request(server).get('/api/v1/admin/money/code-sequences').set('x-user-id', adminId);
    expect(r.status).toBe(200);
    const rows = r.body as { prefix: string; issued: number; last_code: string; next_code: string }[];
    // every prefix that has issued codes is reported, with a real last code and a generated next code
    const tr = rows.find((s) => s.prefix === 'TR');
    expect(tr).toBeDefined();
    expect(tr!.issued).toBeGreaterThanOrEqual(9); // seeded transport orders
    expect(tr!.last_code).toMatch(/^TR26/);
    expect(tr!.next_code).toMatch(/^TR26[A-HJ-NP-Z]{2}\d{2}$/); // format_code, no I/O
    // invoices and vehicles are present too
    expect(rows.some((s) => s.prefix === 'IN')).toBe(true);
    expect(rows.some((s) => s.prefix === 'VH')).toBe(true);
  });

  it('wf-03: car file (AppCarFile) returns value, dates, and order step timelines', async () => {
    const userId = await idOf(sql`select id from users where code = 'US26AB12'`);
    const f = await request(server).get('/api/v1/vehicles/VH26AB31').set('x-user-id', userId);
    expect(f.status).toBe(200);
    expect(Number(f.body.estimated_value_minor)).toBe(4950000);
    expect(f.body.registration_expires_on).toBeTruthy();
    expect(f.body.insurance_expires_on).toBeTruthy();
    expect(f.body.orders.length).toBeGreaterThanOrEqual(3);
    const completed = (f.body.orders as { code: string; steps: unknown[] }[]).find((o) => o.code === 'TR26AM09');
    expect(completed?.steps.length).toBe(5); // seeded status-history steps
  });

  // wf-04 — transport quote: provider rate + 15% VAT per line (integer halalas, half-up)
  it('wf-04: transport quote computes VAT per line', async () => {
    const userId = await idOf(sql`select u.id from users u join memberships m on m.user_id = u.id join tenants t on t.id = m.tenant_id where t.code = 'PV26AA03' limit 1`);
    const tenantId = await idOf(sql`select id from tenants where code = 'PV26AA03'`);
    const fromCityId = await idOf(sql`select id from cities where name_ar = 'الرياض'`);
    const toCityId = await idOf(sql`select id from cities where name_ar = 'الدمام'`);
    const r = await request(server)
      .post('/api/v1/pricing/quote')
      .set('x-user-id', userId)
      .set('x-tenant-id', tenantId)
      .send({ fromCityId, toCityId, bodyType: 'suv' });
    expect(r.status).toBe(201);
    expect(r.body.netMinor).toBe(99000);
    expect(r.body.vatMinor).toBe(14850); // 99000 * 0.15
    expect(r.body.totalMinor).toBe(113850);
    expect(r.body.platformFee.chargedTo).toBe('provider');
  });

  // wf-01 — the admin provider-review API is platform-guarded
  it('wf-01: provider-review admin API requires platform staff', async () => {
    const anon = await request(server).get('/api/v1/admin/providers');
    expect(anon.status).toBe(401);
    const adminId = await idOf(sql`select id from users where code = 'US26AA01'`);
    const ok = await request(server).get('/api/v1/admin/providers').set('x-user-id', adminId);
    expect(ok.status).toBe(200);
    expect(Array.isArray(ok.body)).toBe(true);
  });

  it('wf-01: provider review — approve all 7 docs, then activate', async () => {
    const adminId = await idOf(sql`select id from users where code = 'US26AA01'`);
    const admin = (r: request.Test) => r.set('x-user-id', adminId);
    const appId = await idOf(sql`select a.id from provider_applications a join tenants t on t.id = a.tenant_id where t.code = 'PV26AB09'`);

    const detail = await admin(request(server).get(`/api/v1/admin/providers/${appId}`));
    expect(detail.body.documents.length).toBe(7);
    expect(detail.body.documents.every((d: { status: string }) => d.status === 'uploaded')).toBe(true);

    for (const d of detail.body.documents as { type: string }[]) {
      const r = await admin(request(server).post(`/api/v1/admin/providers/${appId}/documents/${d.type}/review`)).send({ decision: 'ok' });
      expect(r.status).toBe(201);
    }
    const decided = await admin(request(server).post(`/api/v1/admin/providers/${appId}/decision`)).send({ decision: 'approved' });
    expect(decided.body.status).toBe('approved');
  });

  // ---- Phase 2 (transport, wf-04/wf-20) ----
  const codeOf = (q: ReturnType<typeof sql>) =>
    app.get(DatabaseService).admin(async (tx) => String(((await tx.execute(q)) as Record<string, unknown>[])[0]!.code));

  async function companyCtx() {
    const tenantId = await idOf(sql`select id from tenants where code = 'CO26AB02'`);
    const userId = await idOf(sql`select u.id from users u join memberships m on m.user_id = u.id where m.tenant_id = (select id from tenants where code = 'CO26AB02') limit 1`);
    const vehicleCode = await codeOf(sql`select code from vehicles where owner_tenant_id = (select id from tenants where code = 'CO26AB02') limit 1`);
    const warehouse = await idOf(sql`select id from locations where type = 'warehouse' and status = 'active' limit 1`);
    const assess = await idOf(sql`select id from locations where type = 'assessment_centre' and status = 'active' limit 1`);
    const providerTenantId = await idOf(sql`select id from tenants where code = 'PV26AA03'`);
    return { tenantId, userId, vehicleCode, warehouse, assess, providerTenantId };
  }

  // wf-04 — multi-stop quote across providers (Σ leg rates + VAT per line)
  it('wf-04: transport quote returns a provider offer with per-line VAT', async () => {
    const c = await companyCtx();
    const r = await request(server)
      .post('/api/v1/orders/quote')
      .set('x-user-id', c.userId)
      .set('x-tenant-id', c.tenantId)
      .send({ vehicleCode: c.vehicleCode, stops: [{ kind: 'warehouse', locationId: c.warehouse }, { kind: 'assessment_centre', locationId: c.assess }] });
    expect(r.status).toBe(201);
    const pv = r.body.find((q: { providerCode: string }) => q.providerCode === 'PV26AA03');
    expect(pv).toBeTruthy();
    expect(pv.vatMinor).toBe(Math.round(pv.priceMinor * 0.15));
    expect(pv.totalMinor).toBe(pv.priceMinor + pv.vatMinor);
  });

  // wf-04 — booking → provider accept (state machine pending_provider → accepted)
  it('wf-04: create order → provider accepts the 15-min offer', async () => {
    const c = await companyCtx();
    const providerUser = await idOf(sql`select u.id from users u join memberships m on m.user_id = u.id where m.tenant_id = (select id from tenants where code = 'PV26AA03') limit 1`);
    const created = await request(server)
      .post('/api/v1/orders')
      .set('x-user-id', c.userId)
      .set('x-tenant-id', c.tenantId)
      .send({ vehicleCode: c.vehicleCode, providerTenantId: c.providerTenantId, stops: [{ kind: 'warehouse', locationId: c.warehouse }, { kind: 'assessment_centre', locationId: c.assess }] });
    expect(created.status).toBe(201);
    expect(created.body.status).toBe('pending_provider');
    const code = created.body.code;
    const accepted = await request(server).post(`/api/v1/orders/${code}/accept`).set('x-user-id', providerUser).set('x-tenant-id', c.providerTenantId).send({});
    expect(accepted.status).toBe(201);
    expect(accepted.body.status).toBe('accepted');
  });

  // ---- Phase 3 (storage, wf-06) ----
  it('wf-06: storage quote = unit price × qty + per-line VAT', async () => {
    const userId = await idOf(sql`select id from users where code = 'US26AB12'`);
    const packageId = await idOf(sql`select id from storage_packages where name = 'مميّز' limit 1`);
    const r = await request(server).post('/api/v1/storage/quote').set('x-user-id', userId).send({ packageId, unit: 'month', qty: 2 });
    expect(r.status).toBe(201);
    expect(r.body.netMinor).toBe(170000); // 850 × 2
    expect(r.body.vatMinor).toBe(25500);
    expect(r.body.totalMinor).toBe(195500);
  });

  it('wf-06: book storage → warehouse intake assigns a bay and starts the clock', async () => {
    const userId = await idOf(sql`select id from users where code = 'US26AB12'`);
    const vehicleCode = await codeOf(sql`select code from vehicles where owner_user_id = (select id from users where code = 'US26AB12') limit 1`);
    const packageId = await idOf(sql`select id from storage_packages where name = 'أساسي' limit 1`);
    const booked = await request(server).post('/api/v1/storage/book').set('x-user-id', userId).send({ vehicleCode, packageId, unit: 'month', qty: 1, startDate: '2026-12-10' });
    expect(booked.status).toBe(201);
    expect(booked.body.status).toBe('accepted');
    const code = booked.body.code;

    const providerUser = await idOf(sql`select u.id from users u join memberships m on m.user_id = u.id where m.tenant_id = (select id from tenants where code = 'PV26AA07') limit 1`);
    const providerTenant = await idOf(sql`select id from tenants where code = 'PV26AA07'`);
    const bayId = await idOf(sql`select id from bays where tenant_id = (select id from tenants where code = 'PV26AA07') and status = 'free' limit 1`);
    const intake = await request(server)
      .post(`/api/v1/storage/intake/${code}`)
      .set('x-user-id', providerUser)
      .set('x-tenant-id', providerTenant)
      .send({ vinMatched: true, plateMatched: true, checklist: { keys: true }, bayId, photos: ['front', 'back', 'left', 'right', 'front_left', 'rear_right', 'odometer', 'interior'].map((angle) => ({ angle })) });
    expect(intake.status).toBe(201);
    expect(intake.body.status).toBe('in_progress');
  });

  // ---- Phase 4 (money, wf-14/17/22/28) ----
  it('wf-22: wallet (AppWallet) — stored refund/compensation balance with movements', async () => {
    const userId = await idOf(sql`select id from users where code = 'US26AB12'`);
    const w = await request(server).get('/api/v1/money/wallet').set('x-user-id', userId);
    expect(w.status).toBe(200);
    expect(w.body.balanceMinor).toBe(35000); // 350.00 ر.س (matches the design)
    const kinds = (w.body.movements as { kind: string; ref_code: string; memo: string; delta_minor: string }[]);
    // the three seeded movements: compensation (+350), cancel refund (+143.75), storage-extension spend (−143.75)
    expect(kinds.find((m) => m.ref_code === 'CL26AA02')?.memo).toBe('قرار المنصة');
    expect(kinds.find((m) => m.ref_code === 'TR26AK12')?.memo).toBe('بعد رسوم 25 ر.س');
    expect(Number(kinds.find((m) => m.ref_code === 'ST26AB40')?.delta_minor)).toBeLessThan(0);
  });

  it('wf-22: wallet refund-to-card holds the balance out and records a requested refund', async () => {
    const userId = await idOf(sql`select id from users where code = 'US26AB12'`);
    const r = await request(server).post('/api/v1/money/wallet/refund').set('x-user-id', userId).send({});
    expect(r.status).toBe(201);
    expect(r.body).toMatchObject({ balanceMinor: 0, requestedMinor: 35000, status: 'requested' });
    // the balance is now held out of the spendable wallet, and a requested card-refund exists
    expect((await request(server).get('/api/v1/money/wallet').set('x-user-id', userId)).body.balanceMinor).toBe(0);
    const refund = await idOf(sql`select id from refunds where user_id = ${userId} and reason = 'wallet_to_card' and destination = 'original_method' and status = 'requested'`).catch(() => null);
    expect(refund).not.toBeNull();
    // a second request fails — nothing left to refund
    expect((await request(server).post('/api/v1/money/wallet/refund').set('x-user-id', userId).send({})).status).toBe(400);
  });

  it('bank transfer — checkout records a pending payment; staff confirm captures into escrow', async () => {
    const userId = await idOf(sql`select id from users where code = 'US26AB12'`);
    const adminId = await idOf(sql`select id from users where code = 'US26AA01'`);
    const providerUser = await idOf(sql`select u.id from users u join memberships m on m.user_id = u.id where m.tenant_id = (select id from tenants where code = 'PV26AA03') limit 1`);
    const orderCode = await codeOf(sql`select o.code from orders o where o.customer_user_id = (select id from users where code = 'US26AB12') and not exists (select 1 from payments p where p.order_id = o.id and p.status in ('captured','initiated')) limit 1`);

    // bank instructions come from platform_settings
    const bank = await request(server).get('/api/v1/money/bank-details').set('x-user-id', userId);
    expect(bank.body.iban).toContain('SA');

    // checkout with bank_transfer → pending (not captured), returns the instructions + reference
    const chk = await request(server).post(`/api/v1/money/checkout/${orderCode}`).set('x-user-id', userId).send({ method: 'bank_transfer' });
    expect(chk.status).toBe(201);
    expect(chk.body).toMatchObject({ status: 'awaiting_transfer', reference: orderCode });
    expect(chk.body.bank.iban).toBeTruthy();
    const pendingPay = await idOf(sql`select id from payments where order_id = (select id from orders where code = ${orderCode}) and method = 'bank_transfer' and status = 'initiated'`);
    expect(pendingPay).toBeTruthy();

    // it appears in admin pending-transfers (platform-guarded)
    expect((await request(server).get('/api/v1/admin/money/pending-transfers').set('x-user-id', providerUser)).status).toBe(403);
    const pend = await request(server).get('/api/v1/admin/money/pending-transfers').set('x-user-id', adminId);
    expect((pend.body as { order_code: string }[]).some((t) => t.order_code === orderCode)).toBe(true);

    // staff confirm → captured into escrow, and it leaves the pending list
    const conf = await request(server).post(`/api/v1/admin/money/payments/${orderCode}/confirm-transfer`).set('x-user-id', adminId).send({});
    expect(conf.status).toBe(201);
    expect(conf.body).toMatchObject({ code: orderCode, status: 'captured' });
    const captured = await idOf(sql`select id from payments where order_id = (select id from orders where code = ${orderCode}) and method = 'bank_transfer' and status = 'captured'`);
    expect(captured).toBeTruthy();
    const pend2 = await request(server).get('/api/v1/admin/money/pending-transfers').set('x-user-id', adminId);
    expect((pend2.body as { order_code: string }[]).some((t) => t.order_code === orderCode)).toBe(false);
  });

  it('wf-14: checkout captures payment into escrow', async () => {
    const c = await companyCtx();
    const created = await request(server)
      .post('/api/v1/orders').set('x-user-id', c.userId).set('x-tenant-id', c.tenantId)
      .send({ vehicleCode: c.vehicleCode, providerTenantId: c.providerTenantId, stops: [{ kind: 'warehouse', locationId: c.warehouse }, { kind: 'assessment_centre', locationId: c.assess }] });
    const code = created.body.code;
    const pay = await request(server).post(`/api/v1/money/checkout/${code}`).set('x-user-id', c.userId).set('x-tenant-id', c.tenantId).send({ method: 'card' });
    expect(pay.status).toBe(201);
    expect(pay.body.status).toBe('captured');
  });

  it('wf-28: invoice issues with a ZATCA QR for a completed order', async () => {
    const c = await companyCtx();
    const completed = await codeOf(sql`select code from orders where provider_tenant_id = (select id from tenants where code = 'PV26AA03') and status = 'completed' and customer_kind = 'company' limit 1`);
    const r = await request(server).post(`/api/v1/money/invoices/issue/${completed}`).set('x-user-id', c.userId).set('x-tenant-id', c.tenantId).send({});
    expect(r.status).toBe(201);
    expect(r.body.code).toMatch(/^IN/);
    const inv = await request(server).get(`/api/v1/money/invoices/${r.body.code}`).set('x-user-id', c.userId).set('x-tenant-id', c.tenantId);
    expect(Number(inv.body.total_minor)).toBe(Number(inv.body.subtotal_minor) + Number(inv.body.vat_minor));
    expect(['queued', 'reported', 'cleared']).toContain(inv.body.zatca_status);
  });

  it('wf-17: settlement build nets gross − fees − claims (platform-guarded)', async () => {
    const adminId = await idOf(sql`select id from users where code = 'US26AA01'`);
    const anon = await request(server).post('/api/v1/admin/money/settlements/build').send({ providerCode: 'PV26AA03', periodStart: '2026-11-01', periodEnd: '2026-11-07' });
    expect(anon.status).toBe(401);
    const r = await request(server).post('/api/v1/admin/money/settlements/build').set('x-user-id', adminId).send({ providerCode: 'PV26AA03', periodStart: '2026-11-01', periodEnd: '2026-11-07' });
    expect(r.status).toBe(201);
    expect(r.body.code).toMatch(/^SE/);
  });

  // ---- Phase 5 (auctions + ownership, wf-11/12/13) ----
  it('wf-11: bid honours the increment and the deposit × 50 cap', async () => {
    const bidder = await idOf(sql`select id from users where name = 'عبدالله الغامدي' limit 1`);
    const lot = (await request(server).get('/api/v1/auctions/lots')).body.find((l: { status: string }) => l.status === 'live');
    expect(lot).toBeTruthy();
    const next = Number(lot.current_bid_minor ?? lot.start_minor) + Number(lot.increment_minor);
    const ok = await request(server).post(`/api/v1/auctions/lots/${lot.code}/bid`).set('x-user-id', bidder).send({ amountMinor: next });
    expect(ok.status).toBe(201);
    expect(ok.body.status).toBe('leading');
    const over = await request(server).post(`/api/v1/auctions/lots/${lot.code}/bid`).set('x-user-id', bidder).send({ amountMinor: 99_999_999_99 });
    expect(over.status).toBe(400);
    expect(over.body.error).toBe('exceeds_cap');
  });

  it('wf-12: closing a live lot settles sold / below_reserve', async () => {
    const houseUser = await idOf(sql`select u.id from users u join memberships m on m.user_id = u.id where m.tenant_id = (select id from tenants where code = 'PV26AA12') limit 1`);
    const house = await idOf(sql`select id from tenants where code = 'PV26AA12'`);
    const lotCode = await codeOf(sql`select code from listings where status = 'live' limit 1`);
    const r = await request(server).post(`/api/v1/auctions/lots/${lotCode}/close`).set('x-user-id', houseUser).set('x-tenant-id', house).send({});
    expect(r.status).toBe(201);
    expect(['sold', 'below_reserve', 'no_bids']).toContain(r.body.outcome);
  });

  it('wf-13: ownership transfer creates an OT with its document checklist', async () => {
    const houseUser = await idOf(sql`select u.id from users u join memberships m on m.user_id = u.id where m.tenant_id = (select id from tenants where code = 'PV26AA12') limit 1`);
    const house = await idOf(sql`select id from tenants where code = 'PV26AA12'`);
    const vehicleCode = await codeOf(sql`select code from vehicles limit 1`);
    const r = await request(server).post('/api/v1/auctions/ownership').set('x-user-id', houseUser).set('x-tenant-id', house)
      .send({ vehicleCode, providerTenantId: house, type: 'post_auction', buyerName: 'مشترٍ', sellerName: 'بائع', contractPriceMinor: 8000000 });
    expect(r.status).toBe(201);
    expect(r.body.code).toMatch(/^OT/);
    const detail = await request(server).get(`/api/v1/auctions/ownership/${r.body.code}`).set('x-user-id', houseUser).set('x-tenant-id', house);
    expect(detail.body.documents.length).toBe(6);
  });

  // ---- Phase 6 (company scale, wf-15) ----
  it('wf-15: cost centres list with budgets + reports aggregate spend', async () => {
    const c = await companyCtx();
    const cc = await request(server).get('/api/v1/company/cost-centres').set('x-user-id', c.userId).set('x-tenant-id', c.tenantId);
    expect(cc.status).toBe(200);
    expect(cc.body.length).toBeGreaterThanOrEqual(1);
    const rep = await request(server).get('/api/v1/company/reports').set('x-user-id', c.userId).set('x-tenant-id', c.tenantId);
    expect(Array.isArray(rep.body.byService)).toBe(true);
    expect(Array.isArray(rep.body.byCostCentre)).toBe(true);
  });

  it('wf-15: a large bulk opens a 2-step approval chain that approves', async () => {
    const c = await companyCtx();
    const row = { vehicleCode: c.vehicleCode, providerTenantId: c.providerTenantId, fromLocationId: c.warehouse, toLocationId: c.assess };
    const bulk = await request(server).post('/api/v1/company/bulk').set('x-user-id', c.userId).set('x-tenant-id', c.tenantId)
      .send({ service: 'transport', title: 'دفعة اختبار', rows: Array.from({ length: 30 }, () => row) });
    expect(bulk.status).toBe(201);
    expect(bulk.body.needsApproval).toBe(true);
    expect(bulk.body.status).toBe('awaiting_approval');

    const approvals = await request(server).get('/api/v1/company/approvals').set('x-user-id', c.userId).set('x-tenant-id', c.tenantId);
    const req = approvals.body[0];
    expect(req.steps.length).toBe(2);
    const d1 = await request(server).post(`/api/v1/company/approvals/${req.id}/decide`).set('x-user-id', c.userId).set('x-tenant-id', c.tenantId).send({ decision: 'approved' });
    expect(d1.body.status).toBe('pending');
    const d2 = await request(server).post(`/api/v1/company/approvals/${req.id}/decide`).set('x-user-id', c.userId).set('x-tenant-id', c.tenantId).send({ decision: 'approved' });
    expect(d2.body.status).toBe('approved');
  });

  // ---- Phase 7 (experience, wf-21) ----
  it('wf-21: notifications inbox fills, marks read, and prefs toggle', async () => {
    const userId = await idOf(sql`select id from users where code = 'US26AB12'`);
    await request(server).post('/api/v1/notifications/seed-samples').set('x-user-id', userId).send({});
    const inbox = await request(server).get('/api/v1/notifications').set('x-user-id', userId);
    expect(inbox.body.unread).toBeGreaterThan(0);
    expect(inbox.body.items.length).toBeGreaterThan(0);
    await request(server).post('/api/v1/notifications/read-all').set('x-user-id', userId).send({});
    const after = await request(server).get('/api/v1/notifications').set('x-user-id', userId);
    expect(after.body.unread).toBe(0);
    const pref = await request(server).post('/api/v1/notifications/prefs').set('x-user-id', userId).send({ event: 'auction.outbid', channel: 'sms', enabled: false });
    expect(pref.body.enabled).toBe(false);
  });

  // ---- Lifecycle wiring: notification emits + timer sweeps ----
  it('wf-21: placing an order emits a notification to the customer', async () => {
    const userId = await idOf(sql`select id from users where code = 'US26AB12'`);
    const vehicleCode = await codeOf(sql`select code from vehicles where owner_user_id = (select id from users where code = 'US26AB12') limit 1`);
    const providerTenantId = await idOf(sql`select id from tenants where code = 'PV26AA03'`);
    const warehouse = await idOf(sql`select id from locations where type = 'warehouse' and status = 'active' limit 1`);
    const assess = await idOf(sql`select id from locations where type = 'assessment_centre' and status = 'active' limit 1`);
    const before = (await request(server).get('/api/v1/notifications').set('x-user-id', userId)).body.unread;
    await request(server).post('/api/v1/orders').set('x-user-id', userId)
      .send({ vehicleCode, providerTenantId, stops: [{ kind: 'warehouse', locationId: warehouse }, { kind: 'assessment_centre', locationId: assess }] });
    const after = await request(server).get('/api/v1/notifications').set('x-user-id', userId);
    expect(after.body.unread).toBe(before + 1);
    expect(after.body.items[0].event).toBe('order.placed');
  });

  it('jobs: offer-expiry and auction-close sweeps are platform-guarded', async () => {
    const adminId = await idOf(sql`select id from users where code = 'US26AA01'`);
    expect((await request(server).post('/api/v1/admin/orders/jobs/expire-offers')).status).toBe(401);
    const exp = await request(server).post('/api/v1/admin/orders/jobs/expire-offers').set('x-user-id', adminId).send({});
    expect(exp.status).toBe(201);
    expect(typeof exp.body.expired).toBe('number');
    const close = await request(server).post('/api/v1/auctions/jobs/close-ended').set('x-user-id', adminId).send({});
    expect(close.status).toBe(201);
    expect(typeof close.body.closed).toBe('number');
  });

  // wf-20 — cancel policy: free while pending_provider
  it('wf-20: cancel is free before the provider accepts', async () => {
    const c = await companyCtx();
    const created = await request(server)
      .post('/api/v1/orders')
      .set('x-user-id', c.userId)
      .set('x-tenant-id', c.tenantId)
      .send({ vehicleCode: c.vehicleCode, providerTenantId: c.providerTenantId, stops: [{ kind: 'warehouse', locationId: c.warehouse }, { kind: 'assessment_centre', locationId: c.assess }] });
    const code = created.body.code;
    const quote = await request(server).get(`/api/v1/orders/${code}/cancel-quote`).set('x-user-id', c.userId).set('x-tenant-id', c.tenantId);
    expect(quote.body.feeMinor).toBe(0);
    const cancelled = await request(server).post(`/api/v1/orders/${code}/cancel`).set('x-user-id', c.userId).set('x-tenant-id', c.tenantId).send({ reason: 'test' });
    expect(cancelled.body.status).toBe('cancelled');
  });

  it('wf-19: provider customer directory lists and invites are idempotent', async () => {
    const providerUser = await idOf(sql`select u.id from users u join memberships m on m.user_id = u.id where m.tenant_id = (select id from tenants where code = 'PV26AA07') limit 1`);
    const providerTenant = await idOf(sql`select id from tenants where code = 'PV26AA07'`);
    const hdr = (r: request.Test) => r.set('x-user-id', providerUser).set('x-tenant-id', providerTenant);

    const list = await hdr(request(server).get('/api/v1/provider/customers'));
    expect(list.status).toBe(200);
    expect(list.body.length).toBeGreaterThanOrEqual(1);
    expect(list.body.every((c: { ref: string }) => c.ref.startsWith('EX-'))).toBe(true);

    const kpis = await hdr(request(server).get('/api/v1/provider/customers/kpis'));
    expect(kpis.body.active).toBeGreaterThanOrEqual(1);

    const inv1 = await hdr(request(server).post('/api/v1/provider/customers/EX-0012/invite'));
    expect(inv1.body.inviteStatus).toBe('sent');
    const inv2 = await hdr(request(server).post('/api/v1/provider/customers/EX-0012/invite'));
    expect(inv2.body.inviteStatus).toBe('sent');
    await app.get(DatabaseService).worker((tx) => tx.execute(sql`update provider_customers set invite_status = 'none', invited_at = null where ref = 'EX-0012'`));
  });

  it('wf-19: manual order — consent OTP gates an individual; registered company must confirm', async () => {
    const providerUser = await idOf(sql`select u.id from users u join memberships m on m.user_id = u.id where m.tenant_id = (select id from tenants where code = 'PV26AA07') limit 1`);
    const providerTenant = await idOf(sql`select id from tenants where code = 'PV26AA07'`);
    const hdr = (r: request.Test) => r.set('x-user-id', providerUser).set('x-tenant-id', providerTenant);

    // individual without consent → rejected
    const noConsent = await hdr(request(server).post('/api/v1/provider/manual-orders')).send({
      service: 'storage', customerType: 'individual', customer: { name: 'عميل تجريبي', phone: '+966500000123' },
      vehicle: { plateLetters: 'TST', plateDigits: '7777', year: 2020 }, priceMinor: 60000, unit: 'month', qty: 1,
    });
    expect(noConsent.body.error).toBe('consent_required');

    // consent OTP → create individual storage order
    const sent = await hdr(request(server).post('/api/v1/provider/manual-orders/consent/request')).send({ phone: '+966500000123' });
    expect(sent.body.challengeId).toBeTruthy();
    const verified = await hdr(request(server).post('/api/v1/provider/manual-orders/consent/verify')).send({ challengeId: sent.body.challengeId, code: sent.body.devCode });
    expect(verified.body.verified).toBe(true);
    const made = await hdr(request(server).post('/api/v1/provider/manual-orders')).send({
      service: 'storage', customerType: 'individual', consentChallengeId: sent.body.challengeId,
      customer: { name: 'عميل تجريبي', phone: '+966500000123', nationalId: '1011112222' },
      vehicle: { plateLetters: 'TST', plateDigits: '7777', year: 2020, makeText: 'نيسان' }, priceMinor: 60000, unit: 'month', qty: 1,
    });
    expect(made.body.code).toMatch(/^ST/);
    expect(made.body.status).toBe('accepted');

    // registered company → awaiting the company's confirmation, then it confirms
    const regMade = await hdr(request(server).post('/api/v1/provider/manual-orders')).send({
      service: 'storage', customerType: 'registered_company', linkedTenantCode: 'CO26AB02',
      vehicle: { plateLetters: 'CMP', plateDigits: '8888', year: 2023 }, priceMinor: 60000, unit: 'month', qty: 1,
    });
    expect(regMade.body.status).toBe('awaiting_customer');
    expect(regMade.body.customerConfirmation).toBe('pending');

    const coUser = await idOf(sql`select u.id from users u join memberships m on m.user_id = u.id where m.tenant_id = (select id from tenants where code = 'CO26AB02') limit 1`);
    const coTenant = await idOf(sql`select id from tenants where code = 'CO26AB02'`);
    const confirmed = await request(server).post(`/api/v1/provider/manual-orders/${regMade.body.code}/respond`).set('x-user-id', coUser).set('x-tenant-id', coTenant).send({ accept: true });
    expect(confirmed.body.status).toBe('accepted');
  });

  it('wf-29: public quote request creates a QT lead that admin can read', async () => {
    const made = await request(server).post('/api/v1/quote-requests').send({
      audience: 'prov', contactName: 'محمد العمري', orgName: 'سطحات العمري', phone: '+966552104418',
      services: ['t', 's'], planInterest: 'احترافية', cities: 'جدة، مكة', notes: 'نريد التتبّع المباشر.',
    });
    expect(made.status).toBe(201);
    expect(made.body.code).toMatch(/^QT/);
    expect(made.body.status).toBe('new');

    const adminId = await idOf(sql`select id from users where code = 'US26AA01'`);
    const leads = await request(server).get('/api/v1/admin/quote-requests').set('x-user-id', adminId);
    expect(leads.status).toBe(200);
    const found = leads.body.find((l: { code: string }) => l.code === made.body.code);
    expect(found).toBeTruthy();
    expect(found.audience).toBe('provider');
    expect(found.services).toEqual(expect.arrayContaining(['transport', 'storage']));

    // non-staff cannot read the sales pipeline
    const notStaff = await request(server).get('/api/v1/admin/quote-requests').set('x-user-id', (await idOf(sql`select id from users where code = 'US26AB12'`)));
    expect(notStaff.status).toBe(403);
  });

  it('wf-05: assessment centre estimates, submits, and hands the vehicle back (OTP)', async () => {
    const centreUser = await idOf(sql`select u.id from users u join memberships m on m.user_id = u.id where m.tenant_id = (select id from tenants where code = 'PV26AA15') limit 1`);
    const centreTenant = await idOf(sql`select id from tenants where code = 'PV26AA15'`);
    const hdr = (r: request.Test) => r.set('x-user-id', centreUser).set('x-tenant-id', centreTenant);

    const jobs = await hdr(request(server).get('/api/v1/assessment/jobs'));
    expect(jobs.status).toBe(200);
    expect(jobs.body.length).toBeGreaterThanOrEqual(1);
    const jobId = jobs.body[0].id;

    const saved = await hdr(request(server).post(`/api/v1/assessment/jobs/${jobId}/report`)).send({
      lines: [
        { zone: 'خلفي', part: 'الصدام الخلفي', action: 'paint', partsMinor: 0, labourMinor: 45000 },
        { part: 'حساس الركن', action: 'replace', partsMinor: 38000, labourMinor: 12000 },
        { part: 'الباب الأيمن', action: 'repair', partsMinor: 0, labourMinor: 25000 },
      ],
    });
    expect(saved.body.status).toBe('estimating');
    expect(saved.body.totalMinor).toBe(120000);

    const submitted = await hdr(request(server).post(`/api/v1/assessment/jobs/${jobId}/submit`));
    expect(submitted.body.status).toBe('submitted');

    const ho = await hdr(request(server).post(`/api/v1/assessment/jobs/${jobId}/handover/request`));
    expect(ho.body.challengeId).toBeTruthy();
    const done = await hdr(request(server).post(`/api/v1/assessment/jobs/${jobId}/handover/confirm`)).send({ challengeId: ho.body.challengeId, code: ho.body.devCode });
    expect(done.body.status).toBe('handed_back');

    // a non-centre tenant cannot see the job
    const outsider = await request(server).get(`/api/v1/assessment/jobs/${jobId}`).set('x-user-id', (await idOf(sql`select u.id from users u join memberships m on m.user_id = u.id where m.tenant_id = (select id from tenants where code = 'PV26AA07') limit 1`))).set('x-tenant-id', (await idOf(sql`select id from tenants where code = 'PV26AA07'`)));
    expect(outsider.status).toBe(404);
  });

  it('wf-08: provider submits a module activation request; admin approves → on', async () => {
    const provUser = await idOf(sql`select u.id from users u join memberships m on m.user_id = u.id where m.tenant_id = (select id from tenants where code = 'PV26AA03') limit 1`);
    const provTenant = await idOf(sql`select id from tenants where code = 'PV26AA03'`);
    const prov = (r: request.Test) => r.set('x-user-id', provUser).set('x-tenant-id', provTenant);

    const off = await prov(request(server).get('/api/v1/activation?module=auction'));
    expect(off.body.state).toBe('off');

    await prov(request(server).post('/api/v1/activation/checklist')).send({ module: 'auction', items: { lic: true, yard: true, iban: true } });
    const incomplete = await prov(request(server).post('/api/v1/activation/submit')).send({ module: 'auction' });
    expect(incomplete.body.error).toBe('incomplete');

    await prov(request(server).post('/api/v1/activation/checklist')).send({ module: 'auction', items: { lic: true, yard: true, iban: true, terms: true, price: true, team: true } });
    const submitted = await prov(request(server).post('/api/v1/activation/submit')).send({ module: 'auction' });
    expect(submitted.body.status).toBe('submitted');
    expect(submitted.body.state).toBe('review');

    const adminId = await idOf(sql`select id from users where code = 'US26AA01'`);
    const pending = await request(server).get('/api/v1/admin/activation/requests').set('x-user-id', adminId);
    const req = pending.body.find((x: { provider_code: string; module: string }) => x.provider_code === 'PV26AA03' && x.module === 'auction');
    expect(req).toBeTruthy();

    // a reject/changes decision needs a written reason
    const noReason = await request(server).post(`/api/v1/admin/activation/requests/${req.id}/review`).set('x-user-id', adminId).send({ decision: 'reject' });
    expect(noReason.body.error).toBe('reason_required');

    const approved = await request(server).post(`/api/v1/admin/activation/requests/${req.id}/review`).set('x-user-id', adminId).send({ decision: 'approve' });
    expect(approved.body.state).toBe('on');
    const after = await prov(request(server).get('/api/v1/activation?module=auction'));
    expect(after.body.state).toBe('on');
    expect(after.body.status).toBe('approved');

    // a non-staff user cannot review
    const notStaff2 = await request(server).get('/api/v1/admin/activation/requests').set('x-user-id', provUser).set('x-tenant-id', provTenant);
    expect(notStaff2.status).toBe(403);
  });

  it('wf-25: provider invites a driver; accept → pending_review; approve → active & visible', async () => {
    const provUser = await idOf(sql`select u.id from users u join memberships m on m.user_id = u.id join roles r on r.id = m.role_id where m.tenant_id = (select id from tenants where code = 'PV26AA03') and r.key <> 'driver' limit 1`);
    const provTenant = await idOf(sql`select id from tenants where code = 'PV26AA03'`);
    const prov = (r: request.Test) => r.set('x-user-id', provUser).set('x-tenant-id', provTenant);

    const invited = await prov(request(server).post('/api/v1/provider/fleet/invites')).send({ name: 'سعيد التجريبي', phone: '+966507771234', nationalIdLast4: '1234' });
    expect(invited.body.status).toBe('sent');
    expect(invited.body.token).toBeTruthy();

    // accept is token-authenticated (no provider context)
    const accepted = await request(server).post('/api/v1/driver/onboarding/accept').send({ token: invited.body.token, licenceExpiresOn: '2029-06-01' });
    expect(accepted.body.status).toBe('pending_review');
    const userCode = accepted.body.userCode;
    expect(userCode).toMatch(/^US/);

    // an expired/used token cannot be reused
    const reuse = await request(server).post('/api/v1/driver/onboarding/accept').send({ token: invited.body.token });
    expect(reuse.body.error).toBe('invite_not_open');

    const approved = await prov(request(server).post(`/api/v1/provider/fleet/drivers/${userCode}/approve`));
    expect(approved.body.status).toBe('active');

    const drivers = await prov(request(server).get('/api/v1/provider/fleet/drivers'));
    const d = drivers.body.find((x: { user_code: string }) => x.user_code === userCode);
    expect(d).toBeTruthy();
    expect(d.status).toBe('active');
  });

  it('wf-09: individual lists a car (AR); the house inspects, accepts and publishes a lot (AU)', async () => {
    const sellerId = await idOf(sql`select id from users where code = 'US26AB12'`);
    const vehicleCode = await codeOf(sql`select v.code from vehicles v where v.owner_user_id = (select id from users where code = 'US26AB12') and not exists (select 1 from listing_requests lr where lr.vehicle_id = v.id) limit 1`);

    // ownership guard
    const notMine = await request(server).post('/api/v1/auctions/requests').set('x-user-id', sellerId).send({ vehicleCode: 'VH26AC19', providerCode: 'PV26AA12' });
    expect(notMine.body.error).toBe('not_your_vehicle');

    const created = await request(server).post('/api/v1/auctions/requests').set('x-user-id', sellerId).send({ vehicleCode, providerCode: 'PV26AA12', reserveMinor: 3500000, km: 61000, conditionNote: 'جيدة', needsTransport: true });
    expect(created.body.code).toMatch(/^AR/);

    const houseUser = await idOf(sql`select u.id from users u join memberships m on m.user_id = u.id join roles r on r.id = m.role_id where m.tenant_id = (select id from tenants where code = 'PV26AA12') and r.key <> 'driver' limit 1`);
    const houseTenant = await idOf(sql`select id from tenants where code = 'PV26AA12'`);
    const house = (r: request.Test) => r.set('x-user-id', houseUser).set('x-tenant-id', houseTenant);
    const code = created.body.code;

    const inspected = await house(request(server).post(`/api/v1/provider/auctions/requests/${code}/inspect`)).send({ when: 'السبت 9ص' });
    expect(inspected.body.status).toBe('inspection_booked');
    // decline needs a reason
    const noReason = await house(request(server).post(`/api/v1/provider/auctions/requests/${code}/decline`)).send({});
    expect(noReason.body.error).toBe('reason_required');
    const accepted = await house(request(server).post(`/api/v1/provider/auctions/requests/${code}/accept`));
    expect(accepted.body.status).toBe('accepted');

    const eventId = await idOf(sql`select id from auction_events where tenant_id = (select id from tenants where code = 'PV26AA12') and status = 'scheduled' limit 1`);
    const published = await house(request(server).post(`/api/v1/provider/auctions/requests/${code}/publish`)).send({ eventId, startMinor: 3000000 });
    expect(published.body.listingCode).toMatch(/^AU/);
    expect(published.body.requestStatus).toBe('listed');

    // the request is now listed and a listing row exists linked to it
    const listed = await house(request(server).get('/api/v1/provider/auctions/requests'));
    expect(listed.body.find((x: { code: string }) => x.code === code)?.status).toBe('listed');
  });

  it('wf-24: failed auto-renew → grace → daily rate → exit blocked until settled', async () => {
    const adminId = await idOf(sql`select id from users where code = 'US26AA01'`);
    const custId = await idOf(sql`select customer_user_id as id from orders where code = 'ST26AC31'`);

    // day of renewal: the saved method can't cover it → grace
    const run1 = await request(server).post('/api/v1/admin/storage/jobs/run-renewals').set('x-user-id', adminId).send({ today: '2026-12-02' });
    expect(run1.body.grace).toBe(1);
    const a1 = await request(server).get('/api/v1/storage/orders/ST26AC31/arrears').set('x-user-id', custId);
    expect(a1.body.inArrears).toBe(true);
    expect(a1.body.status).toBe('grace');

    // permanent exit is blocked while in arrears
    const blocked = await request(server).post('/api/v1/storage/orders/ST26AC31/exit').set('x-user-id', custId).send({ type: 'permanent', reason: 'owner_request' });
    expect(blocked.body.error).toBe('arrears_block_exit');

    // after the grace window → daily late rate accrues
    const run2 = await request(server).post('/api/v1/admin/storage/jobs/run-renewals').set('x-user-id', adminId).send({ today: '2026-12-06' });
    expect(run2.body.daily_rate).toBe(1);
    const a2 = await request(server).get('/api/v1/storage/orders/ST26AC31/arrears').set('x-user-id', custId);
    expect(a2.body.status).toBe('daily_rate');
    expect(a2.body.dailyRateMinor).toBeGreaterThan(0);
    expect(a2.body.amountDueMinor).toBeGreaterThan(97750);

    // settle fails without funds, succeeds after top-up
    const poor = await request(server).post('/api/v1/storage/orders/ST26AC31/settle').set('x-user-id', custId);
    expect(poor.body.error).toBe('insufficient_funds');
    await request(server).post('/api/v1/money/wallet/topup').set('x-user-id', custId).send({ amountMinor: 150000 });
    const settled = await request(server).post('/api/v1/storage/orders/ST26AC31/settle').set('x-user-id', custId);
    expect(settled.body.status).toBe('paid');

    // arrears cleared → permanent exit now allowed
    const a3 = await request(server).get('/api/v1/storage/orders/ST26AC31/arrears').set('x-user-id', custId);
    expect(a3.body.inArrears).toBe(false);
    const allowed = await request(server).post('/api/v1/storage/orders/ST26AC31/exit').set('x-user-id', custId).send({ type: 'permanent', reason: 'owner_request' });
    expect(allowed.body.status).toBe('requested');
  });

  it('wf-10: house creates an event, lists a lot, opens (live, staggered) and closes (settled)', async () => {
    const houseUser = await idOf(sql`select u.id from users u join memberships m on m.user_id = u.id join roles r on r.id = m.role_id where m.tenant_id = (select id from tenants where code = 'PV26AA12') and r.key <> 'driver' limit 1`);
    const houseTenant = await idOf(sql`select id from tenants where code = 'PV26AA12'`);
    const house = (r: request.Test) => r.set('x-user-id', houseUser).set('x-tenant-id', houseTenant);
    const sellerId = await idOf(sql`select id from users where code = 'US26AB12'`);
    const vehicleCode = await codeOf(sql`select v.code from vehicles v where v.owner_user_id = (select id from users where code = 'US26AB12') and not exists (select 1 from listing_requests lr where lr.vehicle_id = v.id) limit 1`);

    const ev = await house(request(server).post('/api/v1/provider/auctions/events')).send({ title: 'مزاد اختبار', startsAt: '2026-12-10T18:00:00+03:00', endsAt: '2026-12-17T22:00:00+03:00' });
    expect(ev.body.status).toBe('scheduled');
    const eventId = ev.body.id;

    // source a lot into the event (wf-09 → ready, attached)
    const ar = await request(server).post('/api/v1/auctions/requests').set('x-user-id', sellerId).send({ vehicleCode, providerCode: 'PV26AA12', reserveMinor: 5000000 });
    await house(request(server).post(`/api/v1/provider/auctions/requests/${ar.body.code}/accept`));
    const pub = await house(request(server).post(`/api/v1/provider/auctions/requests/${ar.body.code}/publish`)).send({ eventId, startMinor: 3000000 });
    expect(pub.body.listingCode).toMatch(/^AU/);

    const opened = await house(request(server).post(`/api/v1/provider/auctions/events/${eventId}/open`));
    expect(opened.body.status).toBe('live');
    expect(opened.body.liveLots).toBe(1);

    const closed = await house(request(server).post(`/api/v1/provider/auctions/events/${eventId}/close`));
    expect(closed.body.status).toBe('closed');
    expect(closed.body.lots).toBe(1);

    const results = await house(request(server).get(`/api/v1/provider/auctions/events/${eventId}/results`));
    expect(results.body.length).toBe(1);
    expect(['withdrawn', 'below_reserve', 'sold']).toContain(results.body[0].status);
  });

  it('wf-12: after-sale chain — payment → ownership → delivery → seller payout', async () => {
    const houseTenant = await idOf(sql`select l.tenant_id as id from sales s join listings l on l.id = s.listing_id where l.code = 'AU26AA95'`);
    const houseUser = await idOf(sql`select m.user_id as id from memberships m join roles r on r.id = m.role_id where m.tenant_id = (select l.tenant_id from sales s join listings l on l.id = s.listing_id where l.code = 'AU26AA95') and r.key <> 'driver' limit 1`);
    const house = (r: request.Test) => r.set('x-user-id', houseUser).set('x-tenant-id', houseTenant);
    const db = app.get(DatabaseService);

    const sales = await house(request(server).get('/api/v1/provider/auctions/sales'));
    expect(sales.body.find((x: { lot_code: string }) => x.lot_code === 'AU26AA95')).toBeTruthy();

    // buyer payment (reset the seed sale to the payment stage first)
    await db.worker((tx) => tx.execute(sql`update sales set stage = 'payment' where listing_id = (select id from listings where code = 'AU26AA95')`));
    const paid = await house(request(server).post('/api/v1/provider/auctions/sales/AU26AA95/pay'));
    expect(paid.body.stage).toBe('ownership');
    expect(paid.body.buyerPaidMinor).toBe(9464500); // hammer 9,200,000 + comm 230,000 + VAT 34,500

    // operational stages, then seller payout
    const toDelivery = await house(request(server).post('/api/v1/provider/auctions/sales/AU26AA95/advance'));
    expect(toDelivery.body.stage).toBe('delivery');
    const toPayout = await house(request(server).post('/api/v1/provider/auctions/sales/AU26AA95/advance'));
    expect(toPayout.body.stage).toBe('seller_payout');
    const done = await house(request(server).post('/api/v1/provider/auctions/sales/AU26AA95/payout'));
    expect(done.body.stage).toBe('done');
    expect(done.body.sellerNetMinor).toBe(8935500); // hammer − comm 230,000 − VAT 34,500

    // default + no second bidder → relisted
    await db.worker((tx) => tx.execute(sql`update sales set stage = 'payment' where listing_id = (select id from listings where code = 'AU26AA95')`));
    const reoffer = await house(request(server).post('/api/v1/provider/auctions/sales/AU26AA95/reoffer'));
    expect(reoffer.body.reoffered).toBe(false);
  });

  it('wf-11: a company bid over the threshold needs an approver; approval makes it count', async () => {
    const coUser = await idOf(sql`select m.user_id as id from memberships m join roles r on r.id = m.role_id where m.tenant_id = (select id from tenants where code = 'CO26AB02') and r.key <> 'driver' limit 1`);
    const coTenant = await idOf(sql`select id from tenants where code = 'CO26AB02'`);
    const co = (r: request.Test) => r.set('x-user-id', coUser).set('x-tenant-id', coTenant);
    const db = app.get(DatabaseService);
    const lotCode = 'AU26AB14';
    // ensure the lot is live for this check (earlier suite tests may have closed the seed lots)
    const lot = await db.worker((tx) => tx.execute(sql`update listings set status = 'live', closes_at = now() + interval '1 day' where code = ${lotCode} returning tenant_id, coalesce(current_bid_minor, start_minor) as floor_minor, increment_minor`).then((r) => (r as Record<string, unknown>[])[0]));
    const bidAmount = Math.max(Number(lot.floor_minor) + Number(lot.increment_minor), 10_000_001 + Number(lot.increment_minor));
    // the company bidder needs a held deposit (for the cap) at this lot's house
    await db.worker((tx) => tx.execute(sql`
      insert into deposits (bidder_id, auction_tenant_id, amount_minor, backing, status)
      values ((select bp.id from bidder_profiles bp join tenants t on t.id = bp.bidder_tenant_id where t.code = 'CO26AB02' limit 1),
              ${String(lot.tenant_id)}, ${bidAmount}, 'credit_limit', 'held')`));

    const placed = await co(request(server).post(`/api/v1/auctions/lots/${lotCode}/bid`)).send({ amountMinor: bidAmount });
    expect(placed.body.needsApproval).toBe(true);
    expect(placed.body.status).toBe('pending_approval');

    const pending = await co(request(server).get('/api/v1/auctions/bid-approvals'));
    const row = pending.body.find((x: { lot_code: string }) => x.lot_code === lotCode);
    expect(row).toBeTruthy();

    // reject needs a reason
    const noReason = await co(request(server).post(`/api/v1/auctions/bid-approvals/${row.id}/decide`)).send({ approve: false });
    expect(noReason.body.error).toBe('reason_required');

    const approved = await co(request(server).post(`/api/v1/auctions/bid-approvals/${row.id}/decide`)).send({ approve: true });
    expect(approved.body.decision).toBe('approved');
    // the bid now counts and leads the lot
    const lead = await idOf(sql`select current_bid_minor as id from listings where code = ${lotCode}`);
    expect(Number(lead)).toBe(bidAmount);
  });

  it('wf-10: live console lists live lots, extends and closes a lot', async () => {
    const houseUser = await idOf(sql`select u.id from users u join memberships m on m.user_id = u.id join roles r on r.id = m.role_id where m.tenant_id = (select id from tenants where code = 'PV26AA12') and r.key <> 'driver' limit 1`);
    const houseTenant = await idOf(sql`select id from tenants where code = 'PV26AA12'`);
    const house = (r: request.Test) => r.set('x-user-id', houseUser).set('x-tenant-id', houseTenant);
    const db = app.get(DatabaseService);
    // ensure a live lot exists for the console at this point in the suite
    await db.worker((tx) => tx.execute(sql`update listings set status = 'live', closes_at = now() + interval '5 minutes' where code = 'AU26AB14'`));

    const board = await house(request(server).get('/api/v1/provider/auctions/live'));
    expect(board.status).toBe(200);
    expect(board.body.lots.find((l: { code: string }) => l.code === 'AU26AB14')).toBeTruthy();
    expect(board.body.kpis.live).toBeGreaterThanOrEqual(1);

    const extended = await house(request(server).post('/api/v1/provider/auctions/live/lots/AU26AB14/extend')).send({ seconds: 120 });
    expect(extended.body.extendedBySec).toBe(120);

    // retract needs a reason
    const noReason = await house(request(server).post('/api/v1/provider/auctions/live/bids/1/retract')).send({});
    expect(noReason.body.error).toBe('reason_required');

    const closed = await house(request(server).post('/api/v1/provider/auctions/live/lots/AU26AB14/close'));
    expect(['sold', 'below_reserve', 'no_bids']).toContain(closed.body.outcome);
  });

  it('wf-10: admin auction oversight — KPIs, events, suspend/reactivate (with reason), disputes', async () => {
    const adminId = await idOf(sql`select id from users where code = 'US26AA01'`);
    const admin = (r: request.Test) => r.set('x-user-id', adminId);

    // platform-guarded: a non-staff user is rejected
    const houseUser = await idOf(sql`select u.id from users u join memberships m on m.user_id = u.id where m.tenant_id = (select id from tenants where code = 'PV26AA12') limit 1`);
    const forbidden = await request(server).get('/api/v1/admin/auctions/kpis').set('x-user-id', houseUser);
    expect(forbidden.status).toBe(403);

    const kpis = await admin(request(server).get('/api/v1/admin/auctions/kpis'));
    expect(kpis.status).toBe(200);
    expect(kpis.body.providers).toBeGreaterThanOrEqual(1);
    expect(typeof kpis.body.monthSold).toBe('number');

    const events = await admin(request(server).get('/api/v1/admin/auctions/events'));
    expect(events.status).toBe(200);
    expect(Array.isArray(events.body)).toBe(true);

    // suspend a suspendable event for PV26AA12 with a written reason
    const eventId = await idOf(sql`select id from auction_events where tenant_id = (select id from tenants where code = 'PV26AA12') and status in ('scheduled','live','paused') order by status limit 1`);
    const noReason = await admin(request(server).post(`/api/v1/admin/auctions/events/${eventId}/suspend`)).send({});
    expect(noReason.status).toBe(400);
    expect(noReason.body.error).toBe('reason_required');

    const suspended = await admin(request(server).post(`/api/v1/admin/auctions/events/${eventId}/suspend`)).send({ reason: 'اشتباه تلاعب' });
    expect(suspended.body.status).toBe('suspended');

    const reactivated = await admin(request(server).post(`/api/v1/admin/auctions/events/${eventId}/reactivate`)).send({});
    expect(['live', 'scheduled']).toContain(reactivated.body.status);

    const disputes = await admin(request(server).get('/api/v1/admin/auctions/disputes'));
    expect(disputes.status).toBe(200);
    expect(Array.isArray(disputes.body)).toBe(true);
  });

  it('wf-09: house lot management — list, inspection score, publish/unpublish', async () => {
    const houseUser = await idOf(sql`select u.id from users u join memberships m on m.user_id = u.id join roles r on r.id = m.role_id where m.tenant_id = (select id from tenants where code = 'PV26AA12') and r.key <> 'driver' limit 1`);
    const houseTenant = await idOf(sql`select id from tenants where code = 'PV26AA12'`);
    const house = (r: request.Test) => r.set('x-user-id', houseUser).set('x-tenant-id', houseTenant);

    const list = await house(request(server).get('/api/v1/provider/auctions/lots'));
    expect(list.status).toBe(200);
    expect(Array.isArray(list.body.lots)).toBe(true);
    expect(list.body.lots.length).toBeGreaterThan(0);

    // a ready/inspected lot is publishable; grab one and a scheduled event for it
    const lotCode = await idOf(sql`select code as id from listings where tenant_id = (select id from tenants where code = 'PV26AA12') and status in ('ready','inspected') limit 1`);
    const eventId = await idOf(sql`select id from auction_events where tenant_id = (select id from tenants where code = 'PV26AA12') and status in ('scheduled','draft') limit 1`);

    const detail = await house(request(server).get(`/api/v1/provider/auctions/lots/${lotCode}`));
    expect(detail.body.code).toBe(lotCode);
    expect(Array.isArray(detail.body.log)).toBe(true);

    // a note (−0.45) + a defect (−1.5) → 10 − 1.95 = 8.05, rounded to one decimal → 8.1
    const insp = await house(request(server).post(`/api/v1/provider/auctions/lots/${lotCode}/inspection`)).send({
      sections: { eng: { status: 'ok' }, gear: { status: 'ok' }, body: { status: 'note' }, int: { status: 'ok' }, tyres: { status: 'ok' }, elec: { status: 'defect' } },
    });
    expect(insp.body.score).toBe(8.1);

    const published = await house(request(server).post(`/api/v1/provider/auctions/lots/${lotCode}/publish`)).send({ eventId });
    expect(published.body.status).toBe('published');

    const unpublished = await house(request(server).post(`/api/v1/provider/auctions/lots/${lotCode}/unpublish`)).send({});
    expect(unpublished.body.status).toBe('ready');
  });

  it('wf-11: house bidder roster — list, activity, block/unblock (with reason)', async () => {
    const houseUser = await idOf(sql`select u.id from users u join memberships m on m.user_id = u.id join roles r on r.id = m.role_id where m.tenant_id = (select id from tenants where code = 'PV26AA12') and r.key <> 'driver' limit 1`);
    const houseTenant = await idOf(sql`select id from tenants where code = 'PV26AA12'`);
    const house = (r: request.Test) => r.set('x-user-id', houseUser).set('x-tenant-id', houseTenant);

    const list = await house(request(server).get('/api/v1/provider/auctions/bidders'));
    expect(list.status).toBe(200);
    expect(list.body.bidders.length).toBeGreaterThan(0);
    expect(typeof list.body.kpis.verified).toBe('number');

    const bidderId = list.body.bidders[0].id as string;
    const activity = await house(request(server).get(`/api/v1/provider/auctions/bidders/${bidderId}/activity`));
    expect(activity.status).toBe(200);
    expect(Array.isArray(activity.body)).toBe(true);

    const noReason = await house(request(server).post(`/api/v1/provider/auctions/bidders/${bidderId}/block`)).send({});
    expect(noReason.status).toBe(400);
    expect(noReason.body.error).toBe('reason_required');

    const blocked = await house(request(server).post(`/api/v1/provider/auctions/bidders/${bidderId}/block`)).send({ reason: 'مزايدات مشبوهة' });
    expect(blocked.body.status).toBe('blocked');

    const unblocked = await house(request(server).post(`/api/v1/provider/auctions/bidders/${bidderId}/unblock`)).send({});
    expect(unblocked.body.status).toBe('active');
  });

  it('wf-14: buyer auction hub (AppMyAuctions) + watch toggle', async () => {
    const buyer = await idOf(sql`select id from users where code = 'US26AB12'`);
    const as = (r: request.Test) => r.set('x-user-id', buyer);

    // the buyer lot view exposes the inspection report but never the secret reserve
    const lot = await as(request(server).get('/api/v1/auctions/lots/AU26AB14'));
    expect(lot.status).toBe(200);
    expect(lot.body.inspection?.score).toBe(9.1);
    expect('reserve_minor' in lot.body).toBe(false);
    // watch state reflects the seeded watchlist row
    expect((await as(request(server).get('/api/v1/auctions/mine/watching/AU26AB14'))).body.watching).toBe(true);

    // the AppOrders unified feed also pulls the buyer's own claims
    const claims = await as(request(server).get('/api/v1/money/claims'));
    expect(claims.status).toBe(200);
    expect((claims.body as { code: string }[]).some((c) => c.code === 'CL26AA05')).toBe(true);

    const mine = await as(request(server).get('/api/v1/auctions/mine'));
    expect(mine.status).toBe(200);
    expect(mine.body.bids.length).toBeGreaterThan(0);
    expect(mine.body.won.length).toBeGreaterThan(0);
    expect(mine.body.watch.length).toBeGreaterThan(0); // seeded
    expect(mine.body.sell.length).toBeGreaterThan(0);
    expect(typeof mine.body.depositMinor).toBe('number'); // 'held' deposit may be applied by earlier sale tests
    // the seeded AR26AA07 request has a 42,000 SAR reserve; net = 42,000 − 2.5% − 15% VAT on the commission = 40,792.50
    const seededSell = (mine.body.sell as { code: string; net_at_reserve_minor: number }[]).find((s) => s.code === 'AR26AA07');
    expect(seededSell?.net_at_reserve_minor).toBe(4079250);

    // watch toggle round-trip
    expect((await as(request(server).get('/api/v1/auctions/mine/watching/AU26AB14'))).body.watching).toBe(true);
    await as(request(server).delete('/api/v1/auctions/mine/watch/AU26AB14'));
    expect((await as(request(server).get('/api/v1/auctions/mine/watching/AU26AB14'))).body.watching).toBe(false);
    expect((await as(request(server).post('/api/v1/auctions/mine/watch/AU26AB14'))).body.watching).toBe(true);
    expect((await as(request(server).post('/api/v1/auctions/mine/watch/AU99ZZ99'))).status).toBe(404);
  });

  it('wf-04: provider incoming offers (ProviderHome) accept & decline', async () => {
    const provUser = await idOf(sql`select u.id from users u join memberships m on m.user_id = u.id join roles r on r.id = m.role_id where m.tenant_id = (select id from tenants where code = 'PV26AA03') and r.key <> 'driver' limit 1`);
    const provTenant = await idOf(sql`select id from tenants where code = 'PV26AA03'`);
    const prov = (r: request.Test) => r.set('x-user-id', provUser).set('x-tenant-id', provTenant);

    const inbox = await prov(request(server).get('/api/v1/orders/incoming'));
    expect(inbox.status).toBe(200);
    const codes = (inbox.body as { code: string; expires_at?: string }[]).map((o) => o.code);
    expect(codes).toContain('TR26AM11'); // seeded pending offers
    expect(codes).toContain('TR26AM16');
    expect(inbox.body.find((o: { code: string }) => o.code === 'TR26AM11').expires_at).toBeTruthy();

    expect((await prov(request(server).post('/api/v1/orders/TR26AM11/accept')).send({})).body.status).toBe('accepted');
    expect((await prov(request(server).post('/api/v1/orders/TR26AM16/decline')).send({ reason: 'الجدول ممتلئ' })).body.status).toBe('rejected');

    const after = (await prov(request(server).get('/api/v1/orders/incoming'))).body.map((o: { code: string }) => o.code);
    expect(after).not.toContain('TR26AM11');
    expect(after).not.toContain('TR26AM16');
  });
});
