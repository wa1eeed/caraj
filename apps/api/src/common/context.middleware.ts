import type { Request, Response, NextFunction } from 'express';
import { requestContext } from '../database/context';

/**
 * Establishes the per-request RLS context in AsyncLocalStorage. Phase 0 reads
 * dev headers (x-tenant-id / x-user-id); the identity module replaces this with
 * the authenticated session. Registered via app.use() (Express-level) to avoid
 * route-pattern matching.
 */
export function contextMiddleware(req: Request, _res: Response, next: NextFunction): void {
  const tenantId = String(req.headers['x-tenant-id'] ?? '').trim() || null;
  const userId = String(req.headers['x-user-id'] ?? '').trim() || null;
  requestContext.run({ tenantId, userId }, () => next());
}
