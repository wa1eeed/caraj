import type { INestApplication } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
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
});
