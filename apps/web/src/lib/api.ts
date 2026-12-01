import { cookies } from 'next/headers';

/** Server-side API client. Forwards the session cookie; in Phase 0 a DEV_ADMIN_USER_ID
 *  env var can stand in for a platform-staff session for local demos. */
const API_INTERNAL = process.env.API_INTERNAL ?? 'http://localhost:4100';

export async function apiGet<T>(path: string): Promise<T> {
  const headers: Record<string, string> = {};
  const cookie = (await cookies()).toString();
  if (cookie) headers.cookie = cookie;
  // Phase 0 dev fallback (no browser session): stand in for a user/tenant context.
  if (process.env.DEV_ADMIN_USER_ID) headers['x-user-id'] = process.env.DEV_ADMIN_USER_ID;
  if (process.env.DEV_TENANT_ID) headers['x-tenant-id'] = process.env.DEV_TENANT_ID;
  const res = await fetch(`${API_INTERNAL}/api/v1${path}`, { headers, cache: 'no-store' });
  if (!res.ok) throw new Error(`GET ${path} → ${res.status}`);
  return res.json() as Promise<T>;
}
