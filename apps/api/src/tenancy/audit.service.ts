import { Injectable } from '@nestjs/common';
import { sql } from '@caraj/db';
import { DatabaseService } from '../database/database.service';
import { currentCtx } from '../database/context';

export type AuditResult = 'ok' | 'denied' | 'info' | 'error';
export type ActorType = 'user' | 'admin' | 'system' | 'api_key' | 'anonymous';

export interface AuditEvent {
  category: string;
  action: string;
  result?: AuditResult;
  actorType?: ActorType;
  actorLabel?: string;
  objectType?: string;
  objectId?: string;
  objectRef?: string;
  reason?: string;
  diff?: unknown;
  details?: string;
  tenantId?: string | null;
}

/**
 * Append-only audit log (wf-27). The DB computes seq + prev_hash + hash via
 * trg_audit_chain and blocks UPDATE/DELETE via trg_audit_append_only; the app
 * only inserts business fields. Admin writes must carry a written reason (§7).
 */
@Injectable()
export class AuditService {
  constructor(private readonly db: DatabaseService) {}

  async record(e: AuditEvent): Promise<void> {
    const ctx = currentCtx();
    const actorType: ActorType = e.actorType ?? (ctx.userId ? 'user' : 'system');
    const diff = e.diff != null ? JSON.stringify(e.diff) : null;
    await this.db.worker((tx) =>
      tx.execute(sql`
        insert into audit_events
          (actor_type, actor_user_id, actor_label, tenant_id, category, action, object_type, object_id, object_ref, result, reason, diff, details)
        values
          (${actorType}, ${ctx.userId ?? null}, ${e.actorLabel ?? null}, ${e.tenantId ?? ctx.tenantId ?? null}, ${e.category}, ${e.action},
           ${e.objectType ?? null}, ${e.objectId ?? null}, ${e.objectRef ?? null}, ${e.result ?? 'ok'}, ${e.reason ?? null}, ${diff}::jsonb, ${e.details ?? null})
      `),
    );
  }
}
