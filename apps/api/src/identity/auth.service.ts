import { BadRequestException, ForbiddenException, Injectable, UnauthorizedException } from '@nestjs/common';
import { sql, type Transaction } from '@caraj/db';
import { DatabaseService } from '../database/database.service';
import { GatewayService } from '../gateway/gateway.service';
import { GatewayRoute } from '../gateway/routes';
import { loadConfig } from '../config/config';
import { hashPassword, newToken, passwordPolicyOk, sha256, verifyPassword } from './crypto';

type Row = Record<string, unknown>;
const rows = (r: unknown): Row[] => r as Row[];

const OTP_TTL_MS = 5 * 60_000;
const OTP_MAX_ATTEMPTS = 5;
const LOCK_THRESHOLD = 5;
const LOCK_MINUTES = 15;
const SESSION_TTL_DAYS = 30;
const RESET_TTL_MINUTES = 30;

export interface SessionResult {
  sessionToken: string;
  user: { id: string; code: string; name: string };
  activeTenantId: string | null;
}

export interface OtpPurpose {
  purpose: 'login' | 'signup' | 'mfa';
}

@Injectable()
export class AuthService {
  private readonly devMode = loadConfig().gatewayMode === 'mock';

  constructor(
    private readonly db: DatabaseService,
    private readonly gateway: GatewayService,
  ) {}

  // ── user lookups (pre-auth → worker/BYPASSRLS) ──────────────────────────────
  private findUserByIdentifier(tx: Transaction, identifier: string): Promise<Row[]> {
    return tx
      .execute(
        sql`select id, code, name, phone, email, password_hash, mfa_required, status, locked_until, failed_otp_count
            from users where (phone = ${identifier} or email = ${identifier}) and deleted_at is null limit 1`,
      )
      .then(rows);
  }

  private async resolveActiveTenant(tx: Transaction, userId: string): Promise<string | null> {
    const r = rows(
      await tx.execute(sql`select tenant_id from memberships where user_id = ${userId} and status = 'active' order by created_at limit 1`),
    );
    return (r[0]?.tenant_id as string) ?? null;
  }

  private assertNotLocked(user: Row): void {
    const lockedUntil = user.locked_until ? new Date(user.locked_until as string) : null;
    if ((user.status as string) === 'locked' || (lockedUntil && lockedUntil > new Date())) {
      throw new ForbiddenException({ error: 'account_locked', lockedUntil });
    }
  }

  private async createSession(tx: Transaction, userId: string, activeTenantId: string | null, ip?: string, ua?: string): Promise<string> {
    const token = newToken();
    const expires = new Date(Date.now() + SESSION_TTL_DAYS * 86_400_000).toISOString();
    await tx.execute(
      sql`insert into sessions (user_id, active_tenant_id, refresh_token_hash, ip, user_agent, expires_at)
          values (${userId}, ${activeTenantId}, ${token.hash}, ${ip ?? null}, ${ua ?? null}, ${expires})`,
    );
    await tx.execute(sql`update users set last_login_at = now(), failed_otp_count = 0 where id = ${userId}`);
    return token.raw;
  }

  // ── OTP login (wf-02) ───────────────────────────────────────────────────────
  async requestOtp(identifier: string, purpose: 'login' | 'signup' | 'mfa' = 'login'): Promise<{ sent: boolean; challengeId: string | null; maskedPhone?: string; devCode?: string }> {
    return this.db.worker(async (tx) => {
      const user = (await this.findUserByIdentifier(tx, identifier))[0];
      if (!user) return { sent: true, challengeId: null }; // no enumeration
      this.assertNotLocked(user);
      const phone = String(user.phone);
      const sent = await this.gateway.call(GatewayRoute.otpSend, { phone, purpose });
      const otpId = String(sent.data.otpId);
      const inserted = rows(
        await tx.execute(
          sql`insert into otp_challenges (phone, purpose, user_id, gateway_ref, max_attempts, expires_at)
              values (${phone}, ${purpose}::otp_purpose, ${user.id}, ${otpId}, ${OTP_MAX_ATTEMPTS}, ${new Date(Date.now() + OTP_TTL_MS).toISOString()})
              returning id`,
        ),
      );
      return {
        sent: true,
        challengeId: String(inserted[0]?.id),
        maskedPhone: `${phone.slice(0, 3)}•••${phone.slice(-2)}`,
        ...(this.devMode ? { devCode: String(sent.data.devCode) } : {}),
      };
    });
  }

  async verifyOtp(challengeId: string, code: string, ip?: string, ua?: string): Promise<SessionResult> {
    // 1) load + validate (pure reads — throwing here rolls back nothing).
    const ch = await this.db.worker((tx) => tx.execute(sql`select * from otp_challenges where id = ${challengeId} limit 1`).then(rows)).then((r) => r[0]);
    if (!ch) throw new UnauthorizedException({ error: 'invalid_challenge' });
    if (ch.verified_at) throw new UnauthorizedException({ error: 'already_used' });
    if (new Date(ch.expires_at as string) < new Date()) throw new UnauthorizedException({ error: 'expired' });
    if (Number(ch.attempts) >= Number(ch.max_attempts)) throw new UnauthorizedException({ error: 'too_many_attempts' });

    const verify = await this.gateway.otpVerify(String(ch.gateway_ref), code);
    if (!verify.data.verified) {
      // 2a) record the failure in its own transaction (must COMMIT), then throw.
      await this.db.worker(async (tx) => {
        await tx.execute(sql`update otp_challenges set attempts = attempts + 1 where id = ${challengeId}`);
        const u = rows(await tx.execute(sql`update users set failed_otp_count = failed_otp_count + 1 where id = ${ch.user_id} returning failed_otp_count`))[0];
        if (Number(u?.failed_otp_count) >= LOCK_THRESHOLD) {
          await tx.execute(sql`update users set locked_until = now() + ${`${LOCK_MINUTES} minutes`}::interval where id = ${ch.user_id}`);
        }
      });
      throw new UnauthorizedException({ error: 'otp_mismatch' });
    }

    // 2b) success → mark verified, clear any lock, create session.
    return this.db.worker(async (tx) => {
      await tx.execute(sql`update otp_challenges set verified_at = now() where id = ${challengeId}`);
      await tx.execute(sql`update users set locked_until = null where id = ${ch.user_id}`);
      const user = rows(await tx.execute(sql`select id, code, name from users where id = ${ch.user_id} limit 1`))[0]!;
      const activeTenantId = await this.resolveActiveTenant(tx, String(ch.user_id));
      const sessionToken = await this.createSession(tx, String(ch.user_id), activeTenantId, ip, ua);
      return { sessionToken, user: { id: String(user.id), code: String(user.code), name: String(user.name) }, activeTenantId };
    });
  }

  // ── individual signup (wf-02) ───────────────────────────────────────────────
  async signupRequest(phone: string): Promise<{ sent: boolean; challengeId: string; devCode?: string }> {
    const sent = await this.gateway.call(GatewayRoute.otpSend, { phone, purpose: 'signup' });
    const otpId = String(sent.data.otpId);
    const challengeId = await this.db.worker(async (tx) => {
      const r = rows(
        await tx.execute(
          sql`insert into otp_challenges (phone, purpose, gateway_ref, max_attempts, expires_at)
              values (${phone}, 'signup'::otp_purpose, ${otpId}, ${OTP_MAX_ATTEMPTS}, ${new Date(Date.now() + OTP_TTL_MS).toISOString()})
              returning id`,
        ),
      );
      return String(r[0]?.id);
    });
    return { sent: true, challengeId, ...(this.devMode ? { devCode: String(sent.data.devCode) } : {}) };
  }

  async signupComplete(
    challengeId: string,
    code: string,
    name: string,
    email: string | undefined,
    ip?: string,
    ua?: string,
  ): Promise<SessionResult> {
    const ch = await this.db.worker((tx) => tx.execute(sql`select * from otp_challenges where id = ${challengeId} limit 1`).then(rows)).then((r) => r[0]);
    if (!ch || ch.purpose !== 'signup') throw new UnauthorizedException({ error: 'invalid_challenge' });
    if (ch.verified_at) throw new UnauthorizedException({ error: 'already_used' });
    if (new Date(ch.expires_at as string) < new Date()) throw new UnauthorizedException({ error: 'expired' });
    const verify = await this.gateway.otpVerify(String(ch.gateway_ref), code);
    if (!verify.data.verified) {
      await this.db.worker((tx) => tx.execute(sql`update otp_challenges set attempts = attempts + 1 where id = ${challengeId}`));
      throw new UnauthorizedException({ error: 'otp_mismatch' });
    }
    return this.db.worker(async (tx) => {
      await tx.execute(sql`update otp_challenges set verified_at = now() where id = ${challengeId}`);
      // code is auto-generated by the users.code default (app.next_code('US')).
      let user: Row;
      try {
        user = rows(
          await tx.execute(
            sql`insert into users (phone, name, email, phone_verified_at, locale, status)
                values (${ch.phone}, ${name}, ${email ?? null}, now(), 'ar', 'active')
                returning id, code, name`,
          ),
        )[0]!;
      } catch {
        throw new BadRequestException({ error: 'already_registered' });
      }
      const sessionToken = await this.createSession(tx, String(user.id), null, ip, ua);
      return { sessionToken, user: { id: String(user.id), code: String(user.code), name: String(user.name) }, activeTenantId: null };
    });
  }

  // ── password login + MFA ────────────────────────────────────────────────────
  async passwordLogin(email: string, password: string, ip?: string, ua?: string): Promise<SessionResult | { mfaRequired: true; challengeId: string | null; devCode?: string }> {
    const user = await this.db.worker((tx) => this.findUserByIdentifier(tx, email).then((r) => r[0]));
    if (!user || !verifyPassword(password, user.password_hash as string)) {
      throw new UnauthorizedException({ error: 'invalid_credentials' });
    }
    this.assertNotLocked(user);
    if (user.mfa_required) {
      const otp = await this.requestOtp(String(user.phone), 'mfa');
      return { mfaRequired: true, challengeId: otp.challengeId, ...(otp.devCode ? { devCode: otp.devCode } : {}) };
    }
    return this.db.worker(async (tx) => {
      const activeTenantId = await this.resolveActiveTenant(tx, String(user.id));
      const sessionToken = await this.createSession(tx, String(user.id), activeTenantId, ip, ua);
      return { sessionToken, user: { id: String(user.id), code: String(user.code), name: String(user.name) }, activeTenantId };
    });
  }

  // ── password recovery (wf-02) ───────────────────────────────────────────────
  async forgotPassword(email: string, ip?: string): Promise<{ sent: boolean; devToken?: string }> {
    return this.db.worker(async (tx) => {
      const user = (await this.findUserByIdentifier(tx, email))[0];
      if (!user || !user.email) return { sent: true }; // same response regardless of existence
      const token = newToken();
      await tx.execute(
        sql`insert into password_resets (user_id, token_hash, expires_at, requested_ip)
            values (${user.id}, ${token.hash}, ${new Date(Date.now() + RESET_TTL_MINUTES * 60_000).toISOString()}, ${ip ?? null})`,
      );
      const link = `https://${loadConfig().brand.domain}/auth/reset?token=${token.raw}`;
      await this.gateway.call(GatewayRoute.emailSend, { to: String(user.email), template: 'auth.password_reset', resetLink: link });
      return { sent: true, ...(this.devMode ? { devToken: token.raw } : {}) };
    });
  }

  async resetPassword(token: string, newPassword: string): Promise<{ ok: true }> {
    if (!passwordPolicyOk(newPassword)) {
      throw new BadRequestException({ error: 'weak_password', rule: 'min 12 chars with lower, upper, digit and symbol' });
    }
    return this.db.worker(async (tx) => {
      const pr = rows(
        await tx.execute(sql`select id, user_id from password_resets where token_hash = ${sha256(token)} and used_at is null and expires_at > now() limit 1`),
      )[0];
      if (!pr) throw new BadRequestException({ error: 'invalid_or_expired_token' });
      await tx.execute(sql`update users set password_hash = ${hashPassword(newPassword)}, locked_until = null, failed_otp_count = 0 where id = ${pr.user_id}`);
      await tx.execute(sql`update password_resets set used_at = now() where id = ${pr.id}`);
      // revoke all other sessions (wf-02)
      await tx.execute(sql`update sessions set revoked_at = now() where user_id = ${pr.user_id} and revoked_at is null`);
      return { ok: true };
    });
  }

  // ── sessions ────────────────────────────────────────────────────────────────
  async sessionFromToken(token: string): Promise<{ userId: string; activeTenantId: string | null } | null> {
    const s = await this.db.worker((tx) =>
      tx
        .execute(sql`select user_id, active_tenant_id from sessions where refresh_token_hash = ${sha256(token)} and revoked_at is null and expires_at > now() limit 1`)
        .then(rows),
    );
    const row = s[0];
    if (!row) return null;
    return { userId: String(row.user_id), activeTenantId: (row.active_tenant_id as string) ?? null };
  }

  async me(userId: string): Promise<Row> {
    return this.db.worker(async (tx) => {
      const user = rows(await tx.execute(sql`select id, code, name, phone, email, locale, is_platform_staff, mfa_required from users where id = ${userId} limit 1`))[0];
      if (!user) throw new UnauthorizedException({ error: 'no_session' });
      const memberships = rows(
        await tx.execute(
          sql`select t.code as tenant_code, t.type as tenant_type, r.key as role_key, m.status
              from memberships m join tenants t on t.id = m.tenant_id join roles r on r.id = m.role_id
              where m.user_id = ${userId} and m.status = 'active'`,
        ),
      );
      return { ...user, memberships };
    });
  }

  async logout(token: string): Promise<void> {
    await this.db.worker((tx) => tx.execute(sql`update sessions set revoked_at = now() where refresh_token_hash = ${sha256(token)} and revoked_at is null`));
  }
}
