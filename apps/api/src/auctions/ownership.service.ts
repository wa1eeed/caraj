import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { sql } from '@caraj/db';
import { DatabaseService } from '../database/database.service';
import { currentCtx } from '../database/context';
import { AuditService } from '../tenancy/audit.service';

type Row = Record<string, unknown>;
const rows = (r: unknown): Row[] => r as Row[];

/** The documents an ownership transfer needs (wf-13, manual-assisted in v1). */
export const OWNERSHIP_DOCS = ['buyer_id', 'seller_id', 'vehicle_registration', 'sale_contract', 'insurance', 'authorization'] as const;

export interface CreateTransferInput {
  vehicleCode: string;
  providerTenantId: string;
  type: 'individual_to_individual' | 'company_to_individual' | 'post_auction' | 'mortgaged';
  buyerName: string;
  sellerName: string;
  contractPriceMinor: number;
}

/** Ownership transfer (OT, wf-13). Companies and post-auction only (not individuals).
 *  Manual-assisted: the provider uploads documents and marks the steps; the Absher/Elm
 *  authority link is manual in v1. */
@Injectable()
export class OwnershipService {
  constructor(
    private readonly db: DatabaseService,
    private readonly audit: AuditService,
  ) {}

  async create(input: CreateTransferInput): Promise<Row> {
    const ctx = currentCtx();
    if (!ctx.userId) throw new ForbiddenException({ error: 'no_session' });
    const result = await this.db.worker(async (tx) => {
      const vehicle = rows(await tx.execute(sql`select id from vehicles where code = ${input.vehicleCode} limit 1`))[0];
      if (!vehicle) throw new NotFoundException({ error: 'vehicle_not_found' });
      const fee = Number(rows(await tx.execute(sql`select fixed_minor from platform_fees where service = 'ownership' and effective_from <= now() order by effective_from desc limit 1`))[0]?.fixed_minor ?? 0);
      const vat = Math.floor((fee * 1500) / 10_000);
      const order = rows(
        await tx.execute(sql`
          insert into orders (service, source, customer_kind, provider_tenant_id, vehicle_id, status, payment_mode,
                              price_minor, vat_minor, total_minor, customer_user_id, created_by)
          values ('ownership'::service_kind, 'web', 'individual'::customer_kind, ${input.providerTenantId}, ${String(vehicle.id)}, 'in_progress', 'escrow',
                  ${fee}, ${vat}, ${fee + vat}, ${ctx.userId}, ${ctx.userId})
          returning id, code`),
      )[0]!;
      await tx.execute(sql`
        insert into ownership_transfers (order_id, type, seller_name, buyer_name, contract_price_minor, status)
        values (${String(order.id)}, ${input.type}, ${input.sellerName}, ${input.buyerName}, ${input.contractPriceMinor}, 'documents')`);
      for (const d of OWNERSHIP_DOCS) {
        await tx.execute(sql`insert into ownership_documents (order_id, doc_key, status) values (${String(order.id)}, ${d}, 'missing')`);
      }
      await tx.execute(sql`insert into vehicle_events (vehicle_id, type, ref_type, ref_id, ref_code, actor_user_id, data) values (${String(vehicle.id)}, 'ownership.started', 'order', ${String(order.id)}, ${String(order.code)}, ${ctx.userId}, '{}'::jsonb)`);
      return { code: String(order.code) };
    });
    await this.audit.record({ category: 'orders', action: 'ownership.create', objectType: 'order', objectRef: result.code, result: 'ok', tenantId: ctx.tenantId ?? undefined });
    return { code: result.code, status: 'documents' };
  }

  /** One transfer + its documents (Ownership / OwnershipDocs). */
  async transfer(code: string): Promise<Row> {
    return this.db.app(async (tx) => {
      const ot = rows(
        await tx.execute(sql`
          select o.code, o.status as order_status, o.total_minor, ot.type, ot.seller_name, ot.buyer_name, ot.contract_price_minor, ot.status, ot.authority_ref, ot.transferred_at,
                 coalesce(v.make_text, b.name_ar) as make, m.name_ar as model, v.year, v.plate_letters, v.plate_digits, v.plate_type, v.vin
          from orders o join ownership_transfers ot on ot.order_id = o.id
          join vehicles v on v.id = o.vehicle_id
          left join trims t on t.id = v.trim_id left join models m on m.id = t.model_id left join brands b on b.id = m.brand_id
          where o.code = ${code} limit 1`),
      )[0];
      if (!ot) throw new NotFoundException({ error: 'transfer_not_found' });
      const docs = rows(await tx.execute(sql`select doc_key, status, note from ownership_documents where order_id = (select id from orders where code = ${code}) order by doc_key`));
      return { ...ot, documents: docs };
    });
  }

  transfers(): Promise<Row[]> {
    return this.db.app((tx) =>
      tx
        .execute(sql`
          select o.code, ot.type, ot.seller_name, ot.buyer_name, ot.status, ot.contract_price_minor,
                 coalesce(v.make_text, b.name_ar) as make, m.name_ar as model, v.year
          from orders o join ownership_transfers ot on ot.order_id = o.id
          join vehicles v on v.id = o.vehicle_id
          left join trims t on t.id = v.trim_id left join models m on m.id = t.model_id left join brands b on b.id = m.brand_id
          where o.provider_tenant_id = app.current_tenant() order by o.created_at desc`)
        .then(rows),
    );
  }

  /** Mark a document uploaded/verified (manual review). */
  async setDoc(code: string, docKey: string, status: 'uploaded' | 'verified' | 'rejected', note?: string): Promise<Row> {
    await this.db.worker((tx) => tx.execute(sql`update ownership_documents set status = ${status}, note = ${note ?? null} where order_id = (select id from orders where code = ${code}) and doc_key = ${docKey}`));
    return { code, docKey, status };
  }

  /** Advance the transfer (documents → verifying → submitted → transferred). */
  async advance(code: string, to: 'verifying' | 'submitted' | 'transferred' | 'rejected', authorityRef?: string): Promise<Row> {
    const ctx = currentCtx();
    await this.db.worker(async (tx) => {
      if (to === 'submitted' || to === 'transferred') {
        const missing = rows(await tx.execute(sql`select count(*)::int as n from ownership_documents where order_id = (select id from orders where code = ${code}) and status not in ('verified')`))[0];
        if (Number(missing?.n ?? 0) > 0) throw new BadRequestException({ error: 'documents_incomplete' });
      }
      await tx.execute(sql`update ownership_transfers set status = ${to}, authority_ref = ${authorityRef ?? null}, transferred_at = ${to === 'transferred' ? sql`now()` : sql`null`} where order_id = (select id from orders where code = ${code})`);
      if (to === 'transferred') {
        await tx.execute(sql`update orders set status = 'completed', completed_at = now() where code = ${code}`);
        await tx.execute(sql`insert into vehicle_events (vehicle_id, type, ref_type, ref_code, actor_user_id, data) select o.vehicle_id, 'ownership.transferred', 'order', ${code}, ${ctx.userId ?? null}, '{}'::jsonb from orders o where o.code = ${code}`);
      }
    });
    await this.audit.record({ category: 'orders', action: `ownership.${to}`, objectType: 'order', objectRef: code, result: 'ok', tenantId: ctx.tenantId ?? undefined });
    return { code, status: to };
  }
}
