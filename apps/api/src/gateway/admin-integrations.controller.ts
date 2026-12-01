import { Controller, Get, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { sql } from '@caraj/db';
import { DatabaseService } from '../database/database.service';

/** AdminIntegrations — connectors + gateway call log (admin scope, secrets masked). */
@ApiTags('admin')
@Controller('admin/integrations')
export class AdminIntegrationsController {
  constructor(private readonly db: DatabaseService) {}

  @Get('connectors')
  async connectors(): Promise<Record<string, unknown>[]> {
    return this.db.admin(async (tx) =>
      (await tx.execute(
        sql`select key, name, capability, adapter, environment, status, key_suffix, updated_at from gateway_connectors order by key`,
      )) as Record<string, unknown>[],
    );
  }

  @Get('call-logs')
  async callLogs(@Query('limit') limit = '50'): Promise<Record<string, unknown>[]> {
    const n = Math.min(Math.max(Number(limit) || 50, 1), 200);
    return this.db.admin(async (tx) =>
      (await tx.execute(
        sql`select id, route, connector_key, ok, status_code, duration_ms, tenant_id, created_at from gateway_call_logs order by created_at desc limit ${n}`,
      )) as Record<string, unknown>[],
    );
  }
}
