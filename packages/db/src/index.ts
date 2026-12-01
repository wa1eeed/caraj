import { drizzle, type PostgresJsDatabase } from 'drizzle-orm/postgres-js';
import { sql } from 'drizzle-orm';
import postgres from 'postgres';
import * as schema from './generated/schema';

export * from './generated/schema';
export { schema };
export { sql } from 'drizzle-orm';

export type Schema = typeof schema;
export type Database = PostgresJsDatabase<Schema>;
export type Transaction = Parameters<Parameters<Database['transaction']>[0]>[0];

/**
 * Create a Drizzle client over postgres-js.
 * Pass the URL for the DB role you intend to use:
 *  - caraj_app    → every API request (RLS enforced)
 *  - caraj_admin  → admin endpoints (BYPASSRLS; every write also writes an audit_event)
 *  - caraj_worker → BullMQ jobs (BYPASSRLS)
 */
export function createDb(connectionString: string, options: postgres.Options<NonNullable<unknown>> = {}): Database {
  const client = postgres(connectionString, { max: 10, prepare: false, ...options });
  return drizzle(client, { schema });
}

export interface TenantContext {
  tenantId?: string | null;
  userId?: string | null;
}

/**
 * Run `fn` inside a single transaction with the tenant context set via
 * `set_config(..., true)` (SET LOCAL semantics — scoped to the tx, PgBouncer-safe).
 * This is how RLS is enforced for caraj_app (docs/16-database.md). Every
 * tenant-scoped query MUST go through this wrapper; empty string means "no tenant".
 */
export async function withTenant<T>(
  db: Database,
  ctx: TenantContext,
  fn: (tx: Transaction) => Promise<T>,
): Promise<T> {
  return db.transaction(async (tx) => {
    await tx.execute(sql`select set_config('app.tenant_id', ${ctx.tenantId ?? ''}, true)`);
    await tx.execute(sql`select set_config('app.user_id', ${ctx.userId ?? ''}, true)`);
    return fn(tx);
  });
}
