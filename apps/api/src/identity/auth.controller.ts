import { BadRequestException, Body, Controller, Get, Post, Req, Res, UnauthorizedException } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import type { Request, Response } from 'express';
import { AuthService } from './auth.service';
import { currentCtx } from '../database/context';

export const SESSION_COOKIE = 'caraj_session';

function clientIp(req: Request): string | undefined {
  const fwd = req.headers['x-forwarded-for'];
  return (Array.isArray(fwd) ? fwd[0] : fwd?.split(',')[0]) || req.socket?.remoteAddress || undefined;
}
function userAgent(req: Request): string | undefined {
  return req.headers['user-agent'];
}
export function readSessionCookie(req: Request): string | null {
  const header = req.headers.cookie;
  if (!header) return null;
  for (const part of header.split(';')) {
    const [k, ...v] = part.trim().split('=');
    if (k === SESSION_COOKIE) return decodeURIComponent(v.join('='));
  }
  return null;
}
function setSessionCookie(res: Response, token: string): void {
  res.cookie(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 30 * 86_400_000,
  });
}

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Post('otp/request')
  otpRequest(@Body() body: { identifier?: string; purpose?: 'login' | 'signup' | 'mfa' }) {
    if (!body.identifier) throw new BadRequestException({ error: 'identifier_required' });
    return this.auth.requestOtp(body.identifier, body.purpose ?? 'login');
  }

  @Post('otp/verify')
  async otpVerify(@Body() body: { challengeId?: string; code?: string }, @Req() req: Request, @Res({ passthrough: true }) res: Response) {
    if (!body.challengeId || !body.code) throw new BadRequestException({ error: 'challenge_and_code_required' });
    const r = await this.auth.verifyOtp(body.challengeId, body.code, clientIp(req), userAgent(req));
    setSessionCookie(res, r.sessionToken);
    return { user: r.user, activeTenantId: r.activeTenantId };
  }

  @Post('password/login')
  async passwordLogin(@Body() body: { email?: string; password?: string }, @Req() req: Request, @Res({ passthrough: true }) res: Response) {
    if (!body.email || !body.password) throw new BadRequestException({ error: 'email_and_password_required' });
    const r = await this.auth.passwordLogin(body.email, body.password, clientIp(req), userAgent(req));
    if ('sessionToken' in r) {
      setSessionCookie(res, r.sessionToken);
      return { user: r.user, activeTenantId: r.activeTenantId };
    }
    return r;
  }

  @Post('signup/request')
  signupRequest(@Body() body: { phone?: string }) {
    if (!body.phone) throw new BadRequestException({ error: 'phone_required' });
    return this.auth.signupRequest(body.phone);
  }

  @Post('signup/complete')
  async signupComplete(@Body() body: { challengeId?: string; code?: string; name?: string; email?: string }, @Req() req: Request, @Res({ passthrough: true }) res: Response) {
    if (!body.challengeId || !body.code || !body.name) throw new BadRequestException({ error: 'challenge_code_name_required' });
    const r = await this.auth.signupComplete(body.challengeId, body.code, body.name, body.email, clientIp(req), userAgent(req));
    setSessionCookie(res, r.sessionToken);
    return { user: r.user };
  }

  @Post('password/forgot')
  forgot(@Body() body: { email?: string }, @Req() req: Request) {
    if (!body.email) throw new BadRequestException({ error: 'email_required' });
    return this.auth.forgotPassword(body.email, clientIp(req));
  }

  @Post('password/reset')
  reset(@Body() body: { token?: string; newPassword?: string }) {
    if (!body.token || !body.newPassword) throw new BadRequestException({ error: 'token_and_password_required' });
    return this.auth.resetPassword(body.token, body.newPassword);
  }

  @Get('me')
  me() {
    const ctx = currentCtx();
    if (!ctx.userId) throw new UnauthorizedException({ error: 'no_session' });
    return this.auth.me(ctx.userId);
  }

  @Post('logout')
  async logout(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    const token = readSessionCookie(req);
    if (token) await this.auth.logout(token);
    res.clearCookie(SESSION_COOKIE, { path: '/' });
    return { ok: true };
  }
}
