import { Controller, Get, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { sql } from '@caraj/db';
import { DatabaseService } from '../database/database.service';

type Row = Record<string, unknown>;
const rows = (r: unknown): Row[] => r as Row[];

@ApiTags('diagnostics')
@Controller()
export class HealthController {
  constructor(private readonly db: DatabaseService) {}

  @Get('health')
  health() {
    return { status: 'ok', service: 'caraj-api', time: new Date().toISOString() };
  }

  @Get('_diag/db')
  async diagDb() {
    return this.db.worker(async (tx) => {
      const r = rows(
        await tx.execute(
          sql`select now() as now, (select count(*) from information_schema.tables where table_schema='public') as tables`,
        ),
      );
      return { ok: true, now: r[0]?.now, publicTables: Number(r[0]?.tables) };
    });
  }

  /**
   * Proves RLS end-to-end at the API level (acceptance §C): resolve a tenant with
   * the worker role (bypass), then count orders visible to caraj_app under that
   * tenant's context — RLS must return only that tenant's rows.
   */
  @Get('_diag/rls')
  async diagRls(@Query('code') code = 'PV26AA03') {
    const resolved = await this.db.worker(async (tx) => {
      const t = rows(await tx.execute(sql`select id from tenants where code = ${code} limit 1`));
      const total = rows(await tx.execute(sql`select count(*)::int as c from orders`));
      return { tenantId: t[0]?.id as string | undefined, totalOrders: Number(total[0]?.c) };
    });
    if (!resolved.tenantId) return { code, found: false };

    const visibleOrders = await this.db.app(
      async (tx) => {
        const r = rows(await tx.execute(sql`select count(*)::int as c from orders`));
        return Number(r[0]?.c);
      },
      { tenantId: resolved.tenantId },
    );

    return {
      code,
      tenantId: resolved.tenantId,
      totalOrders: resolved.totalOrders,
      visibleOrders,
      rlsEnforced: visibleOrders < resolved.totalOrders,
    };
  }
}
