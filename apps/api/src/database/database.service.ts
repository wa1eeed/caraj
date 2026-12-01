import { Injectable, type OnModuleDestroy } from '@nestjs/common';
import { createDbClient, runScoped, type Database, type Sql, type Transaction, type TenantContext } from '@caraj/db';
import { currentCtx } from './context';
import { loadConfig } from '../config/config';

/**
 * The one DB pool (login user). Every request assumes a role per transaction:
 *  - app():   caraj_app   → RLS enforced, with the request's tenant/user context
 *  - admin(): caraj_admin → BYPASSRLS (admin endpoints; writes must also audit)
 *  - worker(): caraj_worker → BYPASSRLS (jobs)
 */
@Injectable()
export class DatabaseService implements OnModuleDestroy {
  readonly db: Database;
  private readonly client: Sql;

  constructor() {
    const { db, client } = createDbClient(loadConfig().databaseUrl);
    this.db = db;
    this.client = client;
  }

  /** RLS-enforced scope. Defaults tenant/user from the request context. */
  app<T>(fn: (tx: Transaction) => Promise<T>, override: TenantContext = {}): Promise<T> {
    const base = currentCtx();
    return runScoped(
      this.db,
      { role: 'caraj_app', tenantId: override.tenantId ?? base.tenantId, userId: override.userId ?? base.userId },
      fn,
    );
  }

  /** Admin scope (BYPASSRLS). Still records the acting user for audit. */
  admin<T>(fn: (tx: Transaction) => Promise<T>, override: TenantContext = {}): Promise<T> {
    const base = currentCtx();
    return runScoped(this.db, { role: 'caraj_admin', userId: override.userId ?? base.userId }, fn);
  }

  /** Worker scope (BYPASSRLS) for background jobs. */
  worker<T>(fn: (tx: Transaction) => Promise<T>, ctx: TenantContext = {}): Promise<T> {
    return runScoped(this.db, { role: 'caraj_worker', ...ctx }, fn);
  }

  async onModuleDestroy(): Promise<void> {
    await this.client.end({ timeout: 5 });
  }
}
