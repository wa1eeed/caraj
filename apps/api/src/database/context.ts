import { AsyncLocalStorage } from 'node:async_hooks';

/** Per-request tenant/user context, propagated via AsyncLocalStorage and applied
 *  to every DB transaction as RLS context (docs/16). */
export interface RequestCtx {
  tenantId?: string | null;
  userId?: string | null;
}

export const requestContext = new AsyncLocalStorage<RequestCtx>();

export function currentCtx(): RequestCtx {
  return requestContext.getStore() ?? {};
}
