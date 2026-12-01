-- =====================================================================
-- CARAJ · 0005 money (ledger, payments, wallet, credit, invoices,
-- settlements) and claims
-- Screens: AppCheckout, AppWallet, AppPaymentMethods, ClientAccount,
-- ClientInvoices, TaxInvoice, AccountStatement, ProviderFinance,
-- AdminFinance, AdminBilling, AppClaim, AppClaimDecision, ClientClaims,
-- ProviderClaims, AdminClaims.
-- Rules: 04-money.md. Everything is integer halalas. VAT 15%.
-- =====================================================================

-- ---------------- Saved payment methods & addresses (wf-22) -----------
create table payment_methods (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid references users(id),
  tenant_id      uuid references tenants(id),
  method         pay_method not null check (method in ('mada','apple_pay','stc_pay','card')),
  gateway_token  text not null,                 -- tokenised at the gateway; NO PAN ever stored
  brand          text,
  last4          text,
  exp_month      smallint,
  exp_year       smallint,
  label          text,                          -- «iPhone عبدالله»
  is_default     boolean not null default false,
  created_at     timestamptz not null default now(),
  deleted_at     timestamptz,
  check (num_nonnulls(user_id, tenant_id) = 1)
);
create unique index payment_methods_one_default on payment_methods (coalesce(user_id, tenant_id)) where is_default and deleted_at is null;
alter table storage_orders add constraint storage_orders_pm_fk foreign key (renew_payment_method_id) references payment_methods(id);

create table addresses (
  id                    uuid primary key default gen_random_uuid(),
  user_id               uuid not null references users(id),
  label                 text not null,          -- المنزل، العمل
  text                  text not null,
  national_address_code text,                   -- RNHA2917
  national_address_verified_at timestamptz,
  lat                   double precision,
  lng                   double precision,
  is_default            boolean not null default false,
  created_at            timestamptz not null default now()
);
create unique index addresses_one_default on addresses (user_id) where is_default;

-- ---------------- Ledger (double entry, immutable) ---------------------
create table ledger_accounts (
  id            uuid primary key default gen_random_uuid(),
  owner_type    text not null check (owner_type in ('platform','tenant','user','provider_customer')),
  tenant_id     uuid references tenants(id),
  user_id       uuid references users(id),
  provider_customer_id uuid references provider_customers(id),
  kind          text not null check (kind in ('wallet','escrow','receivable','payable','revenue','vat_output','vat_input','claims_hold','credit_receivable','gateway_clearing','refunds_payable','deposits_held','bank')),
  currency      char(3) not null default 'SAR',
  created_at    timestamptz not null default now(),
  check ((owner_type = 'platform' and num_nonnulls(tenant_id, user_id, provider_customer_id) = 0)
      or (owner_type = 'tenant' and tenant_id is not null)
      or (owner_type = 'user' and user_id is not null)
      or (owner_type = 'provider_customer' and provider_customer_id is not null))
);
create unique index ledger_accounts_owner_kind on ledger_accounts (owner_type, coalesce(tenant_id, user_id, provider_customer_id, '00000000-0000-0000-0000-000000000000'::uuid), kind);

create table ledger_transactions (
  id           uuid primary key default gen_random_uuid(),
  kind         text not null,                   -- payment.captured, escrow.release, fee.charge, refund, claim.hold, claim.release, claim.compensate, payout, wallet.spend, deposit.hold …
  ref_type     text,
  ref_id       uuid,
  ref_code     text,
  memo         text,
  idempotency_key text unique,
  created_by   uuid references users(id),
  created_at   timestamptz not null default now()
);

create table ledger_entries (
  id              bigint generated always as identity primary key,
  transaction_id  uuid not null references ledger_transactions(id),
  account_id      uuid not null references ledger_accounts(id),
  debit_minor     bigint not null default 0 check (debit_minor >= 0),
  credit_minor    bigint not null default 0 check (credit_minor >= 0),
  created_at      timestamptz not null default now(),
  check ((debit_minor = 0) <> (credit_minor = 0))
);
create index ledger_entries_account on ledger_entries (account_id, id);
create index ledger_entries_tx on ledger_entries (transaction_id);
create trigger trg_ledger_entries_append_only before update or delete on ledger_entries for each row execute function app.forbid_mutation();
create trigger trg_ledger_tx_append_only before update or delete on ledger_transactions for each row execute function app.forbid_mutation();

-- Every transaction must balance at commit.
create or replace function app.ledger_check_balanced() returns trigger
language plpgsql as $$
declare d bigint; c bigint;
begin
  select coalesce(sum(debit_minor),0), coalesce(sum(credit_minor),0) into d, c
    from ledger_entries where transaction_id = new.transaction_id;
  if d <> c then
    raise exception 'ledger transaction % is not balanced (debit %, credit %)', new.transaction_id, d, c;
  end if;
  return null;
end $$;
create constraint trigger trg_ledger_balanced after insert on ledger_entries
  deferrable initially deferred for each row execute function app.ledger_check_balanced();

-- Balances (asset-style: debit − credit; wallet/payable are liabilities → read as credit − debit)
create view ledger_balances as
  select a.id as account_id, a.owner_type, a.tenant_id, a.user_id, a.provider_customer_id, a.kind,
         coalesce(sum(e.credit_minor - e.debit_minor), 0) as credit_balance_minor
    from ledger_accounts a left join ledger_entries e on e.account_id = a.id
   group by a.id;

create view wallet_balances with (security_invoker = true) as
  select b.user_id, b.credit_balance_minor as balance_minor
    from ledger_balances b where b.kind = 'wallet' and b.owner_type = 'user';

-- ---------------- Payments & refunds ----------------------------------
create table payments (
  id               uuid primary key default gen_random_uuid(),
  order_id         uuid references orders(id),
  purpose          text not null default 'order' check (purpose in ('order','storage_renewal','auction_deposit','auction_balance','addon','plan','invoice')),
  payer_user_id    uuid references users(id),
  payer_tenant_id  uuid references tenants(id),
  method           pay_method not null,
  payment_method_id uuid references payment_methods(id),
  amount_minor     bigint not null check (amount_minor > 0),
  wallet_part_minor bigint not null default 0,
  gateway_ref      text unique,
  status           payment_status not null default 'initiated',
  failure_reason   text,
  captured_at      timestamptz,
  idempotency_key  text unique,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);
create index payments_order on payments (order_id);
select app.attach_touch('payments');
alter table storage_renewals add constraint storage_renewals_payment_fk foreign key (payment_id) references payments(id);
alter table deposits add constraint deposits_payment_fk foreign key (payment_id) references payments(id);

create table refunds (
  id            uuid primary key default gen_random_uuid(),
  payment_id    uuid references payments(id),
  order_id      uuid references orders(id),
  user_id       uuid references users(id),
  amount_minor  bigint not null check (amount_minor > 0),
  destination   text not null check (destination in ('original_method','wallet')),
  reason        text not null,           -- cancellation, claim, wallet_to_card, deposit_return, account_closure
  gateway_ref   text,
  status        text not null default 'requested' check (status in ('requested','processing','succeeded','failed')),
  requested_by  uuid references users(id),
  created_at    timestamptz not null default now(),
  completed_at  timestamptz
);

-- ---------------- Company credit (pay later) --------------------------
create table credit_accounts (
  tenant_id     uuid primary key references tenants(id),
  limit_minor   bigint not null,
  terms_days    int not null default 30,
  status        text not null default 'active' check (status in ('active','on_hold','closed')),
  approved_by   uuid references users(id),
  approved_at   timestamptz
);
create view credit_usage with (security_invoker = true) as
  select c.tenant_id, c.limit_minor,
         coalesce((select -b.credit_balance_minor from ledger_balances b
                    where b.owner_type = 'tenant' and b.tenant_id = c.tenant_id and b.kind = 'credit_receivable'), 0) as used_minor
    from credit_accounts c;

-- ---------------- Invoices (IN) & ZATCA -------------------------------
create table invoices (
  id                uuid primary key default gen_random_uuid(),
  code              text not null unique default app.next_code('IN'),
  kind              invoice_kind not null,
  issuer_tenant_id  uuid references tenants(id),     -- null = CARAJ (platform) is the issuer
  buyer_tenant_id   uuid references tenants(id),
  buyer_user_id     uuid references users(id),
  buyer_customer_id uuid references provider_customers(id),
  buyer_name        text not null,
  buyer_vat_number  text,
  buyer_address     text,
  order_id          uuid references orders(id),
  period_start      date,
  period_end        date,
  issued_at         timestamptz not null default now(),
  supply_date       date,
  due_date          date,
  subtotal_minor    bigint not null,
  vat_minor         bigint not null,
  total_minor       bigint not null,
  credited_invoice_id uuid references invoices(id),  -- for credit notes
  cost_centre_id    uuid references cost_centres(id),
  status            text not null default 'issued' check (status in ('draft','issued','paid','partially_paid','overdue','void')),
  zatca_status      zatca_status not null default 'queued',
  zatca_uuid        uuid not null default gen_random_uuid(),
  zatca_icv         bigint,                          -- invoice counter value
  zatca_pih         text,                            -- previous invoice hash
  zatca_hash        text,
  zatca_qr          text,                            -- base64 TLV
  pdf_file_id       uuid references files(id),
  xml_file_id       uuid references files(id),
  created_at        timestamptz not null default now(),
  check (total_minor = subtotal_minor + vat_minor),
  check (kind <> 'credit_note' or credited_invoice_id is not null)
);
create index invoices_buyer_tenant on invoices (buyer_tenant_id, issued_at desc);
create index invoices_issuer on invoices (issuer_tenant_id, issued_at desc);
select app.attach_code('invoices');

create table invoice_lines (
  id              uuid primary key default gen_random_uuid(),
  invoice_id      uuid not null references invoices(id) on delete cascade,
  line_no         smallint not null,
  description     text not null,
  order_id        uuid references orders(id),
  quantity        numeric(12,3) not null default 1,
  unit_price_minor bigint not null,
  discount_minor  bigint not null default 0,
  taxable_minor   bigint not null,
  vat_rate_bp     int not null default 1500,
  vat_minor       bigint not null,
  total_minor     bigint not null,
  unique (invoice_id, line_no),
  check (total_minor = taxable_minor + vat_minor)
);

create table statements (
  id              uuid primary key default gen_random_uuid(),
  ref             text not null unique,              -- STM-CO26AB02-2611 (derived reference)
  tenant_id       uuid not null references tenants(id),
  period_start    date not null,
  period_end      date not null,
  opening_minor   bigint not null,
  invoices_minor  bigint not null,
  credits_minor   bigint not null,                   -- payments + credit notes
  closing_minor   bigint not null,
  aging           jsonb not null,                    -- {"0_30":3842000,"31_60":0,"61_90":0,"90p":0}
  by_cost_centre  jsonb not null,
  pdf_file_id     uuid references files(id),
  created_at      timestamptz not null default now(),
  unique (tenant_id, period_start),
  check (closing_minor = opening_minor + invoices_minor - credits_minor)
);

-- ---------------- Weekly settlements (SE) -----------------------------
create table settlements (
  id                 uuid primary key default gen_random_uuid(),
  code               text not null unique default app.next_code('SE'),
  provider_tenant_id uuid not null references tenants(id),
  period_start       date not null,
  period_end         date not null,
  gross_minor        bigint not null,           -- 9840000
  fees_minor         bigint not null,           -- 172500
  claims_held_minor  bigint not null,           -- 120000
  adjustments_minor  bigint not null default 0,
  net_minor          bigint not null,           -- 9547500
  status             text not null default 'draft' check (status in ('draft','approved','sent','paid','failed')),
  approved_by        uuid references users(id),
  approved_at        timestamptz,
  gateway_ref        text,
  iban_last4         text,
  fee_invoice_id     uuid references invoices(id),
  created_at         timestamptz not null default now(),
  unique (provider_tenant_id, period_start),
  check (net_minor = gross_minor - fees_minor - claims_held_minor + adjustments_minor)
);
select app.attach_code('settlements');

create table settlement_lines (
  id             uuid primary key default gen_random_uuid(),
  settlement_id  uuid not null references settlements(id) on delete cascade,
  kind           text not null check (kind in ('order','fee','claim_hold','claim_release','claim_deduction','refund_charge','adjustment')),
  order_id       uuid references orders(id),
  ref_code       text,
  amount_minor   bigint not null                -- signed: + to provider, − from provider
);

-- ---------------- Claims (CL) -----------------------------------------
create table claims (
  id                  uuid primary key default gen_random_uuid(),
  code                text not null unique default app.next_code('CL'),
  order_id            uuid not null references orders(id),
  claimant_user_id    uuid references users(id),
  claimant_tenant_id  uuid references tenants(id),
  provider_tenant_id  uuid not null references tenants(id),
  type                text not null check (type in ('damage','delay','loss','other')),
  description         text not null,
  zones               text[] not null default '{}',
  requested_minor     bigint not null,
  hold_transaction_id uuid references ledger_transactions(id),
  status              claim_status not null default 'new',
  provider_response   text check (provider_response in ('accept_full','offer_split','reject')),
  provider_responded_at timestamptz,
  deadline_at         timestamptz not null,           -- provider response deadline
  opened_at           timestamptz not null default now(),
  closed_at           timestamptz,
  check (num_nonnulls(claimant_user_id, claimant_tenant_id) >= 1)
);
create index claims_provider on claims (provider_tenant_id, status);
select app.attach_code('claims');

-- Must open within 48h of delivery (wf-16) — enforced in API using orders.completed_at; also checked here.
create or replace function app.claims_window_check() returns trigger
language plpgsql as $$
declare done_at timestamptz;
begin
  select completed_at into done_at from orders where id = new.order_id;
  if done_at is not null and new.opened_at > done_at + interval '48 hours' then
    raise exception 'claim window closed (48h after delivery)';
  end if;
  return new;
end $$;
create trigger trg_claims_window before insert on claims for each row execute function app.claims_window_check();

create table claim_evidence (
  id          uuid primary key default gen_random_uuid(),
  claim_id    uuid not null references claims(id) on delete cascade,
  by_party    text not null check (by_party in ('claimant','provider','platform')),
  photo_id    uuid references photos(id),
  file_id     uuid references files(id),
  angle       photo_angle,
  note        text,
  created_at  timestamptz not null default now()
);

create table claim_decisions (
  id              uuid primary key default gen_random_uuid(),
  claim_id        uuid not null references claims(id),
  level           smallint not null check (level in (1, 2)),   -- 2 = appeal, final
  decided_by      uuid not null references users(id),
  outcome         text not null check (outcome in ('provider_full','split','reject','uphold','revise')),
  amount_minor    bigint not null default 0,
  reasoning       text not null,
  destination     text check (destination in ('wallet','original_method','invoice_credit')),
  decided_at      timestamptz not null default now(),
  appeal_until    timestamptz,                    -- level 1: +7 days
  customer_action text check (customer_action in ('accepted','appealed','auto_accepted')),
  customer_action_at timestamptz,
  appeal_reason   text,
  unique (claim_id, level)
);
-- Level-2 reviewer must differ from level-1 reviewer (wf-23)
create or replace function app.claim_appeal_reviewer_check() returns trigger
language plpgsql as $$
begin
  if new.level = 2 and exists (select 1 from claim_decisions d where d.claim_id = new.claim_id and d.level = 1 and d.decided_by = new.decided_by) then
    raise exception 'appeal must be decided by a different reviewer';
  end if;
  return new;
end $$;
create trigger trg_claim_appeal_reviewer before insert on claim_decisions for each row execute function app.claim_appeal_reviewer_check();
