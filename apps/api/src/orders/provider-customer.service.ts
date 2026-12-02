import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { sql } from '@caraj/db';
import { DatabaseService } from '../database/database.service';
import { currentCtx } from '../database/context';
import { AuditService } from '../tenancy/audit.service';

type Row = Record<string, unknown>;
const rows = (r: unknown): Row[] => r as Row[];

/** Provider customer directory (wf-19): everyone a provider serves — registered
 *  companies/app users (linked) and manually-added external companies and walk-in
 *  individuals. Powers ProviderCustomers and feeds the manual-order flow. */
@Injectable()
export class ProviderCustomerService {
  constructor(
    private readonly db: DatabaseService,
    private readonly audit: AuditService,
  ) {}

  private providerTenant(): string {
    const t = currentCtx().tenantId;
    if (!t) throw new ForbiddenException({ error: 'no_provider_context' });
    return t;
  }

  /** The directory with per-customer vehicle counts, dues and verification state. */
  async list(): Promise<Row[]> {
    this.providerTenant();
    return this.db.app((tx) =>
      tx
        .execute(sql`
          select pc.ref, pc.kind, pc.name, pc.contact_name, pc.phone, pc.notes,
                 pc.cr_verified_at is not null as cr_verified,
                 pc.phone_verified_at is not null as phone_verified,
                 pc.invite_status, pc.linked_tenant_id, pc.linked_user_id,
                 coalesce(v.cars, 0) as cars,
                 coalesce(d.due_minor, 0) as due_minor
          from provider_customers pc
          left join lateral (
            select count(distinct o.vehicle_id) as cars
            from orders o where o.provider_customer_id = pc.id
          ) v on true
          left join lateral (
            select coalesce(sum(o.total_minor), 0) as due_minor
            from orders o
            where o.provider_customer_id = pc.id
              and o.status not in ('completed', 'cancelled')
          ) d on true
          where pc.tenant_id = app.current_tenant()
          order by pc.created_at`)
        .then(rows),
    );
  }

  /** KPIs across the directory (ProviderCustomers header tiles). */
  async kpis(): Promise<Row> {
    this.providerTenant();
    return this.db.app(async (tx) => {
      const r = rows(await tx.execute(sql`
        select
          count(*) filter (where pc.invite_status <> 'joined' or pc.kind in ('external_company','individual')) as manual,
          count(*) filter (where pc.kind in ('external_company','individual') and pc.invite_status <> 'joined') as unregistered,
          count(*) filter (where pc.invite_status = 'joined' and pc.invited_at is not null) as joined_after_invite
        from provider_customers pc where pc.tenant_id = app.current_tenant()`))[0]!;
      const due = Number(rows(await tx.execute(sql`
        select coalesce(sum(o.total_minor),0) as s
        from orders o join provider_customers pc on pc.id = o.provider_customer_id
        where pc.tenant_id = app.current_tenant()
          and pc.kind in ('external_company','individual') and pc.invite_status <> 'joined'
          and o.status not in ('completed','cancelled')`))[0]?.s ?? 0);
      return { active: Number(r.manual), unregisteredDueMinor: due, joinedAfterInvite: Number(r.joined_after_invite) };
    });
  }

  /** Send a join invitation to an unregistered customer (wf-19). */
  async invite(ref: string): Promise<Row> {
    const t = this.providerTenant();
    const result = await this.db.worker(async (tx) => {
      const c = rows(await tx.execute(sql`select id, invite_status, kind from provider_customers where ref = ${ref} and tenant_id = ${t} limit 1`))[0];
      if (!c) throw new NotFoundException({ error: 'customer_not_found' });
      if (c.kind === 'registered_company' || c.kind === 'app_individual') throw new BadRequestException({ error: 'already_on_platform' });
      if (c.invite_status === 'joined') throw new BadRequestException({ error: 'already_joined' });
      await tx.execute(sql`update provider_customers set invite_status = 'sent', invited_at = now(), updated_at = now() where id = ${String(c.id)}`);
      return { ref };
    });
    await this.audit.record({ category: 'orders', action: 'customer.invite', objectType: 'provider_customer', objectRef: ref, result: 'ok', tenantId: t });
    return { ref: result.ref, inviteStatus: 'sent' };
  }
}
