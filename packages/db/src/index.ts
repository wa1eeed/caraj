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
export type Sql = ReturnType<typeof postgres>;

/** Create a Drizzle client plus the underlying postgres-js pool (so callers can close it). */
export function createDbClient(connectionString: string, options: postgres.Options<NonNullable<unknown>> = {}): { db: Database; client: Sql } {
  const client = postgres(connectionString, { max: 10, prepare: false, ...options });
  return { db: drizzle(client, { schema }), client };
}

export function createDb(connectionString: string, options: postgres.Options<NonNullable<unknown>> = {}): Database {
  return createDbClient(connectionString, options).db;
}

/** The three non-login DB roles the API assumes per request (docs/16). */
export type DbRole = 'caraj_app' | 'caraj_admin' | 'caraj_worker';
const DB_ROLES: readonly DbRole[] = ['caraj_app', 'caraj_admin', 'caraj_worker'];

export interface TenantContext {
  tenantId?: string | null;
  userId?: string | null;
}

export interface ScopeContext extends TenantContext {
  /** SET LOCAL ROLE for the transaction. caraj_app enforces RLS; admin/worker bypass it. */
  role?: DbRole;
}

/**
 * Run `fn` inside one transaction, scoped via SET LOCAL ROLE + set_config(..., true)
 * (SET LOCAL semantics — tx-scoped, PgBouncer-safe). This is how RLS is enforced
 * (docs/16): the connecting login user assumes caraj_app/admin/worker per request.
 * Every tenant-scoped query MUST go through a scoped wrapper.
 */
export async function runScoped<T>(db: Database, ctx: ScopeContext, fn: (tx: Transaction) => Promise<T>): Promise<T> {
  if (ctx.role && !DB_ROLES.includes(ctx.role)) throw new Error(`invalid db role: ${ctx.role}`);
  return db.transaction(async (tx) => {
    if (ctx.role) await tx.execute(sql.raw(`set local role ${ctx.role}`)); // role is allowlisted above
    await tx.execute(sql`select set_config('app.tenant_id', ${ctx.tenantId ?? ''}, true)`);
    await tx.execute(sql`select set_config('app.user_id', ${ctx.userId ?? ''}, true)`);
    return fn(tx);
  });
}

/** Convenience: run as the RLS-enforced caraj_app role with a tenant/user context. */
export async function withTenant<T>(db: Database, ctx: TenantContext, fn: (tx: Transaction) => Promise<T>): Promise<T> {
  return runScoped(db, { ...ctx, role: 'caraj_app' }, fn);
}
