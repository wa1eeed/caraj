import { Injectable } from '@nestjs/common';
import { sql } from '@caraj/db';
import { DatabaseService } from '../database/database.service';

type Row = Record<string, unknown>;
const rows = (r: unknown): Row[] => r as Row[];

/**
 * Role-permission resolution (RBAC layer 2, docs/05). Combines the user's
 * platform-staff role (if any) with their membership role in the active tenant.
 */
@Injectable()
export class PermissionsService {
  constructor(private readonly db: DatabaseService) {}

  async permissionsFor(userId: string, tenantId: string | null): Promise<Set<string>> {
    return this.db.worker(async (tx) => {
      const set = new Set<string>();
      const staff = rows(
        await tx.execute(sql`select rp.permission_key from platform_staff ps join role_permissions rp on rp.role_id = ps.role_id where ps.user_id = ${userId}`),
      );
      for (const r of staff) set.add(String(r.permission_key));
      if (tenantId) {
        const mem = rows(
          await tx.execute(sql`
            select rp.permission_key
            from memberships m join role_permissions rp on rp.role_id = m.role_id
            where m.user_id = ${userId} and m.tenant_id = ${tenantId} and m.status = 'active'`),
        );
        for (const r of mem) set.add(String(r.permission_key));
      }
      return set;
    });
  }

  async can(userId: string, tenantId: string | null, permission: string): Promise<boolean> {
    return (await this.permissionsFor(userId, tenantId)).has(permission);
  }

  async isPlatformStaff(userId: string): Promise<boolean> {
    const r = rows(await this.db.worker((tx) => tx.execute(sql`select is_platform_staff from users where id = ${userId} limit 1`)));
    return Boolean(r[0]?.is_platform_staff);
  }
}
