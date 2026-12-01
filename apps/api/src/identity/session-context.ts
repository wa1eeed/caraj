import type { NextFunction, Request, Response } from 'express';
import { requestContext, type RequestCtx } from '../database/context';
import { AuthService } from './auth.service';
import { readSessionCookie } from './auth.controller';

/**
 * Establishes the per-request RLS context from the session cookie (falling back
 * to dev x-tenant-id / x-user-id headers for tests and admin tools). Registered
 * via app.use() so it wraps every request in AsyncLocalStorage.
 */
export function makeContextMiddleware(auth: AuthService) {
  return async (req: Request, _res: Response, next: NextFunction): Promise<void> => {
    let ctx: RequestCtx = {};
    const token = readSessionCookie(req);
    if (token) {
      const session = await auth.sessionFromToken(token);
      if (session) ctx = { userId: session.userId, tenantId: session.activeTenantId };
    }
    if (!ctx.userId && !ctx.tenantId) {
      const tenantId = String(req.headers['x-tenant-id'] ?? '').trim() || null;
      const userId = String(req.headers['x-user-id'] ?? '').trim() || null;
      if (tenantId || userId) ctx = { tenantId, userId };
    }
    requestContext.run(ctx, () => next());
  };
}
