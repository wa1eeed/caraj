-- Madar · full schema (concatenation of db/migrations/*.sql, in order). Generated — edit the migrations, not this file.


-- >>> migrations/0001_foundation.sql
-- =====================================================================
-- Madar · 0001 foundation
-- Extensions, the `app` helper schema, database roles, request context,
-- human IDs (PREFIX + YY + 2 letters + 2 digits), shared triggers, enums.
-- Target: PostgreSQL 16. Money is always bigint halalas (*_minor).
-- =====================================================================

create extension if not exists pgcrypto;
create extension if not exists citext;
create extension if not exists btree_gist;

create schema if not exists app;

-- ---------------------------------------------------------------------
-- Roles
--   madar_owner    : owns objects, runs migrations (never used by the API)
--   madar_app      : the API's normal role. RLS is ENFORCED.
--   madar_admin    : platform-admin endpoints only. BYPASSRLS. Every write
--                    through it must also write audit_events (enforced in API).
--   madar_worker   : background jobs (BullMQ: settlement, billing, outbox relay,
--                    notifications, ZATCA). BYPASSRLS because jobs work across
--                    tenants; job code never takes tenant ids from user input.
-- ---------------------------------------------------------------------
do $$
begin
  if not exists (select 1 from pg_roles where rolname = 'madar_app')    then create role madar_app    nologin; end if;
  if not exists (select 1 from pg_roles where rolname = 'madar_worker') then create role madar_worker nologin bypassrls; end if;
  if not exists (select 1 from pg_roles where rolname = 'madar_admin')  then create role madar_admin  nologin bypassrls; end if;
end $$;

grant usage on schema app to madar_app, madar_worker, madar_admin;

-- ---------------------------------------------------------------------
-- Request context. The API sets these with SET LOCAL inside the request
-- transaction:
--   select set_config('app.tenant_id', $1, true);   -- active tenant (CO/PV) or ''
--   select set_config('app.user_id',   $2, true);   -- signed-in user
--   select set_config('app.actor',     $3, true);   -- 'user' | 'system' | 'api_key' | 'admin'
-- ---------------------------------------------------------------------
create or replace function app.current_tenant() returns uuid
language sql stable as $$
  select nullif(current_setting('app.tenant_id', true), '')::uuid
$$;

create or replace function app.current_user_id() returns uuid
language sql stable as $$
  select nullif(current_setting('app.user_id', true), '')::uuid
$$;

-- ---------------------------------------------------------------------
-- Human IDs
-- Format PREFIX + YY + L1 L2 + NN. Letters exclude I and O (24 letters).
-- n (0-based per prefix per year) -> L1 = abc[(n/99/24) % 24],
-- L2 = abc[(n/99) % 24], NN = n % 99 + 1  (same mapping as AdminBilling).
-- Capacity 57,024 per prefix per year; above that NN becomes 3 digits.
-- Every issued code is registered in app.issued_codes and never reused,
-- including codes inserted explicitly (seed, imports).
-- ---------------------------------------------------------------------
create table app.code_sequences (
  prefix  text    not null,
  yy      smallint not null,
  next_n  integer not null default 0,
  primary key (prefix, yy)
);

create table app.issued_codes (
  code       text primary key,
  prefix     text not null,
  entity     text not null,
  issued_at  timestamptz not null default now()
);

create or replace function app.format_code(p_prefix text, p_yy int, n int) returns text
language plpgsql immutable as $$
declare
  abc constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  cap constant int := 24 * 24 * 99;
  m int := n % cap;
  lap int := n / cap;          -- overflow laps -> 3-digit suffix
  num int := m % 99 + 1 + lap * 99;
begin
  return p_prefix || lpad(p_yy::text, 2, '0')
      || substr(abc, ((m / 99 / 24) % 24) + 1, 1)
      || substr(abc, ((m / 99) % 24) + 1, 1)
      || case when lap = 0 then lpad(num::text, 2, '0') else lpad(num::text, 3, '0') end;
end $$;

create or replace function app.next_code(p_prefix text) returns text
language plpgsql security definer set search_path = app, public as $$
declare
  y int := (extract(year from (now() at time zone 'Asia/Riyadh'))::int % 100);
  n int;
  c text;
begin
  loop
    insert into app.code_sequences (prefix, yy, next_n) values (p_prefix, y, 1)
      on conflict (prefix, yy) do update set next_n = app.code_sequences.next_n + 1
      returning next_n - 1 into n;
    c := app.format_code(p_prefix, y, n);
    exit when not exists (select 1 from app.issued_codes where code = c);
  end loop;
  return c;
end $$;

-- Registers explicit and generated codes; rejects duplicates across tables.
create or replace function app.register_code() returns trigger
language plpgsql security definer set search_path = app, public as $$
begin
  if new.code is null then
    raise exception 'code is required on %', tg_table_name;
  end if;
  if new.code !~ '^[A-Z]{2}[0-9]{2}[A-HJ-NP-Z]{2}[0-9]{2,3}$' then
    raise exception 'invalid code format % on %', new.code, tg_table_name;
  end if;
  -- The money/order shell of an auction sale reuses its lot code (AU…): one code, two rows.
  if tg_table_name = 'orders' and (to_jsonb(new)->>'service') = 'auction'
     and exists (select 1 from app.issued_codes where code = new.code and entity = 'listings') then
    return new;
  end if;
  insert into app.issued_codes (code, prefix, entity) values (new.code, left(new.code, 2), tg_table_name);
  return new;
end $$;

create or replace function app.forbid_code_change() returns trigger
language plpgsql as $$
begin
  if new.code is distinct from old.code then
    raise exception 'codes are immutable (% on %)', old.code, tg_table_name;
  end if;
  return new;
end $$;

-- Helper used by later migrations: adds the two code triggers to a table.
create or replace function app.attach_code(p_table regclass) returns void
language plpgsql as $$
begin
  execute format('create trigger trg_code_register before insert on %s for each row execute function app.register_code()', p_table);
  execute format('create trigger trg_code_immutable before update of code on %s for each row execute function app.forbid_code_change()', p_table);
end $$;

-- ---------------------------------------------------------------------
-- updated_at
-- ---------------------------------------------------------------------
create or replace function app.touch_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end $$;

create or replace function app.attach_touch(p_table regclass) returns void
language plpgsql as $$
begin
  execute format('create trigger trg_touch before update on %s for each row execute function app.touch_updated_at()', p_table);
end $$;

-- Append-only guard (vehicle_events, ledger_entries, audit_events, …)
create or replace function app.forbid_mutation() returns trigger
language plpgsql as $$
begin
  raise exception '% is append-only', tg_table_name;
end $$;

-- ---------------------------------------------------------------------
-- Enums (stable vocabularies used across the design)
-- ---------------------------------------------------------------------
create type tenant_type        as enum ('company', 'provider');
create type tenant_status      as enum ('pending', 'active', 'suspended', 'closed');
create type fee_model          as enum ('per_order', 'monthly', 'both');
create type user_status        as enum ('active', 'locked', 'suspended', 'deleted');
create type role_scope         as enum ('platform', 'tenant');
create type otp_purpose        as enum ('login', 'signup', 'mfa', 'handover', 'phone_change', 'consent', 'exit', 'driver_invite');
create type module_key         as enum ('transport', 'storage', 'auction', 'ownership', 'assessment');
create type module_state       as enum ('off', 'review', 'on');
create type feature_type       as enum ('boolean', 'limit', 'monthly_limit', 'metered');
create type file_status        as enum ('pending', 'scanning', 'ready', 'infected', 'deleted');
create type location_type      as enum ('warehouse', 'assessment_centre', 'workshop', 'auction_yard', 'other');
create type body_type          as enum ('sedan', 'hatchback', 'suv', 'pickup', 'van', 'truck', 'coupe');
create type fuel_type          as enum ('petrol', 'diesel', 'hybrid', 'ev');
create type transmission_type  as enum ('auto', 'manual');
create type plate_type         as enum ('private', 'transport', 'truck', 'motorcycle', 'diplomatic', 'temporary');
create type photo_stage        as enum ('pickup', 'delivery', 'intake', 'exit', 'assessment', 'listing', 'claim', 'garage');
create type photo_angle        as enum ('front', 'back', 'left', 'right', 'front_left', 'front_right', 'rear_left', 'rear_right', 'odometer', 'fuel', 'interior', 'damage', 'document', 'other');
create type service_kind       as enum ('transport', 'storage', 'auction', 'ownership', 'assessment');
create type customer_kind      as enum ('company', 'individual', 'external');
create type order_source       as enum ('web', 'app', 'bulk', 'api', 'provider_manual', 'auction');
create type order_status       as enum ('draft', 'awaiting_approval', 'awaiting_customer', 'pending_provider', 'accepted', 'assigned', 'in_progress', 'delivered', 'completed', 'cancelled', 'rejected', 'expired');
create type payment_mode       as enum ('escrow', 'credit', 'pay_at_exit', 'offline_recorded');
create type approval_status    as enum ('not_required', 'pending', 'approved', 'rejected');
create type customer_confirmation as enum ('not_required', 'pending', 'confirmed', 'rejected');
create type pay_method         as enum ('mada', 'apple_pay', 'stc_pay', 'card', 'wallet', 'credit', 'bank_transfer', 'cash_recorded');
create type payment_status     as enum ('initiated', 'authorized', 'captured', 'partially_refunded', 'refunded', 'failed', 'cancelled');
create type invoice_kind       as enum ('customer_b2b', 'customer_b2c', 'platform_fee', 'storage_monthly', 'auction_buyer', 'auction_seller', 'credit_note');
create type zatca_status       as enum ('draft', 'queued', 'reported', 'cleared', 'rejected', 'not_applicable');
create type claim_status       as enum ('new', 'awaiting_provider', 'awaiting_decision', 'decided', 'appealed', 'closed', 'rejected', 'withdrawn');
create type ticket_status      as enum ('open', 'pending_customer', 'resolved', 'closed');
create type channel            as enum ('in_app', 'sms', 'email', 'push');

-- >>> migrations/0002_identity_catalog.sql
-- =====================================================================
-- Madar · 0002 identity, tenancy, catalog, files, entitlements, onboarding
-- Screens: Login, AppSignup, AuthRecovery, Register, RegisterStatus,
-- AdminTenants, AdminProviderReview, Team, AccountSettings, AdminCatalog,
-- AdminLocations, AdminEntitlements, ProviderServices, AuctionActivation.
-- =====================================================================

-- ---------------- Catalog: cities (needed by tenants) -----------------
create table cities (
  id          uuid primary key default gen_random_uuid(),
  name_ar     text not null unique,
  name_en     text,
  region_ar   text not null,
  lat         double precision,
  lng         double precision,
  active      boolean not null default true,
  created_at  timestamptz not null default now()
);

-- ---------------- Platform identity (Madar as invoice issuer) ---------
create table platform_settings (
  key         text primary key,                 -- legal_name, vat_number, cr_number, address, support_phone, support_email, vat_rate_bp, sla_first_response_min
  value       text not null,
  updated_at  timestamptz not null default now()
);

-- ---------------- Plans (needed by tenants) ---------------------------
create table plans (
  id              uuid primary key default gen_random_uuid(),
  key             text not null unique,                 -- basic | professional | enterprise
  name_ar         text not null,
  list_price_minor bigint,                              -- internal list price; never shown publicly (quote-only website)
  per_order_fee_minor bigint,                           -- basic: per-order model
  billing_period  text not null default 'monthly' check (billing_period in ('monthly','contract')),
  active          boolean not null default true,
  created_at      timestamptz not null default now()
);

-- ---------------- Tenants ---------------------------------------------
create table tenants (
  id                 uuid primary key default gen_random_uuid(),
  code               text not null unique,              -- CO… / PV…
  type               tenant_type not null,
  name               text not null,                     -- display name (e.g. «النقل الآمن للخدمات اللوجستية»)
  legal_name         text,
  cr_number          text,
  cr_verified_at     timestamptz,                       -- Wathq
  vat_number         text,
  national_address   text,
  national_address_code text,
  city_id            uuid references cities(id),
  status             tenant_status not null default 'pending',
  fee_model          fee_model,                         -- providers only
  plan_id            uuid references plans(id),
  iban_enc           bytea,                             -- encrypted (pgp_sym_encrypt / KMS); UI shows masked
  iban_last4         text,
  logo_file_id       uuid,                              -- fk added after files
  settings           jsonb not null default '{}'::jsonb,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now(),
  constraint tenants_code_prefix check ((type = 'company' and code like 'CO%') or (type = 'provider' and code like 'PV%')),
  constraint tenants_fee_model_provider check (type = 'provider' or fee_model is null)
);
create unique index tenants_cr_unique on tenants (cr_number) where cr_number is not null;
select app.attach_code('tenants');
select app.attach_touch('tenants');

-- Company branches (فرع العليا، الدمام …) — used by cost centres and approvals
create table branches (
  id          uuid primary key default gen_random_uuid(),
  tenant_id   uuid not null references tenants(id),
  name        text not null,
  city_id     uuid references cities(id),
  created_at  timestamptz not null default now(),
  unique (tenant_id, name)
);

-- ---------------- Users ------------------------------------------------
create table users (
  id                 uuid primary key default gen_random_uuid(),
  code               text not null unique default app.next_code('US'),
  phone              text not null unique check (phone ~ '^\+9665[0-9]{8}$' or phone ~ '^\+[1-9][0-9]{7,14}$'),
  phone_verified_at  timestamptz,
  email              citext unique,
  email_verified_at  timestamptz,
  name               text not null,
  password_hash      text,                              -- argon2id; null for OTP-only users
  national_id_enc    bytea,
  national_id_last4  text,
  nafath_verified_at timestamptz,
  locale             text not null default 'ar' check (locale in ('ar','en')),
  status             user_status not null default 'active',
  is_platform_staff  boolean not null default false,
  mfa_required       boolean not null default false,
  failed_otp_count   smallint not null default 0,
  locked_until       timestamptz,
  last_login_at      timestamptz,
  avatar_file_id     uuid,
  deleted_at         timestamptz,                       -- PDPL deletion (PII scrubbed, row kept for ledger integrity)
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now()
);
select app.attach_code('users');
select app.attach_touch('users');

-- ---------------- Roles & permissions ----------------------------------
create table permissions (
  key        text primary key,                          -- resource.action (05-roles-permissions.md)
  name_ar    text not null,
  scope      role_scope not null default 'tenant'
);

create table roles (
  id          uuid primary key default gen_random_uuid(),
  scope       role_scope not null,
  tenant_id   uuid references tenants(id),              -- null for platform roles and system templates
  key         text not null,                            -- owner, ops_manager, dispatcher, warehouse_keeper, finance, driver, employee, branch_manager, super_admin, operations, claims_quality, platform_finance, support
  name_ar     text not null,
  is_system   boolean not null default false,
  mfa_required boolean not null default false,
  created_at  timestamptz not null default now(),
  check ((scope = 'platform' and tenant_id is null) or scope = 'tenant')
);
create unique index roles_key_unique on roles (coalesce(tenant_id, '00000000-0000-0000-0000-000000000000'::uuid), key);

create table role_permissions (
  role_id         uuid not null references roles(id) on delete cascade,
  permission_key  text not null references permissions(key),
  primary key (role_id, permission_key)
);

create table memberships (
  id           uuid primary key default gen_random_uuid(),
  tenant_id    uuid not null references tenants(id),
  user_id      uuid not null references users(id),
  role_id      uuid not null references roles(id),
  branch_id    uuid references branches(id),
  title        text,                                    -- «مديرة العمليات»
  status       text not null default 'active' check (status in ('invited','active','suspended','removed')),
  invited_by   uuid references users(id),
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  unique (tenant_id, user_id)
);
select app.attach_touch('memberships');

-- Platform staff roles (AdminPolicies → roles tab)
create table platform_staff (
  user_id    uuid primary key references users(id),
  role_id    uuid not null references roles(id),
  created_at timestamptz not null default now()
);

create table devices (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references users(id),
  platform      text not null check (platform in ('web','ios','android')),
  name          text,                                   -- «iPhone عبدالله»
  push_token    text,
  trusted       boolean not null default false,
  last_seen_at  timestamptz,
  created_at    timestamptz not null default now()
);

create table sessions (
  id                 uuid primary key default gen_random_uuid(),
  user_id            uuid not null references users(id),
  device_id          uuid references devices(id),
  active_tenant_id   uuid references tenants(id),
  refresh_token_hash text not null,
  ip                 inet,
  user_agent         text,
  city_guess         text,                              -- shown in AccountSettings sessions list
  created_at         timestamptz not null default now(),
  last_seen_at       timestamptz not null default now(),
  expires_at         timestamptz not null,
  revoked_at         timestamptz,
  impersonation_session_id uuid                         -- set when an admin views as the tenant (wf-26); fk added later
);
create index sessions_user_active on sessions (user_id) where revoked_at is null;

create table otp_challenges (
  id            uuid primary key default gen_random_uuid(),
  phone         text not null,
  purpose       otp_purpose not null,
  user_id       uuid references users(id),
  ref_type      text,                                   -- e.g. 'transport_stop', 'exit_request', 'provider_customer'
  ref_id        uuid,
  gateway_ref   text,                                   -- Authentica reference
  code_hash     text,                                   -- only for locally generated codes (handover/exit)
  attempts      smallint not null default 0,
  max_attempts  smallint not null default 5,
  expires_at    timestamptz not null,
  verified_at   timestamptz,
  created_at    timestamptz not null default now()
);
create index otp_phone_recent on otp_challenges (phone, purpose, created_at desc);

create table password_resets (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references users(id),
  token_hash  text not null unique,
  expires_at  timestamptz not null,                     -- 30 minutes
  used_at     timestamptz,
  requested_ip inet,
  created_at  timestamptz not null default now()
);

create table api_keys (
  id            uuid primary key default gen_random_uuid(),
  tenant_id     uuid not null references tenants(id),
  name          text not null,
  prefix        text not null,                          -- key_live_
  key_hash      text not null unique,
  last4         text not null,
  scopes        text[] not null default '{}',
  expires_at    timestamptz,
  grace_until   timestamptz,                            -- old key valid 24h after rotation
  rotated_from  uuid references api_keys(id),
  revoked_at    timestamptz,
  last_used_at  timestamptz,
  created_by    uuid references users(id),
  created_at    timestamptz not null default now()
);

-- ---------------- Files (Cloudflare R2 via gateway) --------------------
create table files (
  id             uuid primary key default gen_random_uuid(),
  tenant_id      uuid references tenants(id),           -- owning tenant, or null for individuals/platform
  owner_user_id  uuid references users(id),
  bucket         text not null check (bucket in ('madar-private','madar-public','madar-documents')),
  object_key     text not null,                         -- {env}/{tenant|user|platform}/{kind}/{yyyy}/{mm}/{uuid}.{ext}
  kind           text not null,                         -- vehicle_photo, document, invoice_pdf, invoice_xml, certificate_pdf, report_pdf, signature, avatar, logo, ticket_attachment, quote_pdf, export
  content_type   text not null,
  size_bytes     bigint,
  sha256         text,
  width          int,
  height         int,
  status         file_status not null default 'pending',
  variants       jsonb not null default '{}'::jsonb,    -- {"thumb": key, "md": key}
  taken_at       timestamptz,
  lat            double precision,
  lng            double precision,
  created_by     uuid references users(id),
  created_at     timestamptz not null default now(),
  deleted_at     timestamptz,
  unique (bucket, object_key)
);
create index files_tenant on files (tenant_id, created_at desc);

alter table tenants add constraint tenants_logo_fk foreign key (logo_file_id) references files(id);
alter table users   add constraint users_avatar_fk foreign key (avatar_file_id) references files(id);

-- ---------------- Catalog ---------------------------------------------
create table brands (
  id         uuid primary key default gen_random_uuid(),
  name_ar    text not null unique,
  name_en    text not null unique,
  active     boolean not null default true
);
create table models (
  id         uuid primary key default gen_random_uuid(),
  brand_id   uuid not null references brands(id),
  name_ar    text not null,
  name_en    text not null,
  active     boolean not null default true,
  unique (brand_id, name_en)
);
create table trims (
  id            uuid primary key default gen_random_uuid(),
  model_id      uuid not null references models(id),
  name          text not null,                          -- GLE, Smart …
  year_from     smallint not null,
  year_to       smallint,
  body_type     body_type not null,
  fuel          fuel_type not null,
  transmission  transmission_type not null,
  active        boolean not null default true,
  unique (model_id, name, year_from)
);

create table locations (
  id                   uuid primary key default gen_random_uuid(),
  type                 location_type not null,
  name                 text not null,
  owner_tenant_id      uuid references tenants(id),     -- provider that operates it (warehouse/yard) or null
  city_id              uuid not null references cities(id),
  district             text,
  address              text,
  national_address_code text,
  lat                  double precision not null,
  lng                  double precision not null,
  osm_ref              text,                            -- Nominatim place id / OSM way id (optional)
  hours                jsonb not null default '{}'::jsonb, -- {"sun":["08:00","22:00"],…}
  capacity             int,
  visible_in_order_form boolean not null default true,
  status               text not null default 'active' check (status in ('pending','active','inactive')),
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now()
);
create index locations_city_type on locations (city_id, type) where status = 'active';
select app.attach_touch('locations');

-- ---------------- Entitlements (06-entitlements.md) --------------------
create table features (
  key        text primary key,                          -- transport.multi_stop
  name_ar    text not null,
  module     text not null check (module in ('transport','storage','auction','ownership','assessment','general')),
  type       feature_type not null,
  unit_ar    text
);
create table plan_features (
  plan_id     uuid not null references plans(id) on delete cascade,
  feature_key text not null references features(key),
  enabled     boolean not null default true,
  limit_value bigint,                                   -- null = unlimited for limit types
  primary key (plan_id, feature_key)
);
create table addons (
  id            uuid primary key default gen_random_uuid(),
  key           text not null unique,
  name_ar       text not null,
  price_minor   bigint not null,
  period        text not null check (period in ('monthly','one_off')),
  plans         text[] not null default '{}',            -- plan keys where available
  active        boolean not null default true
);
create table addon_features (
  addon_id     uuid not null references addons(id) on delete cascade,
  feature_key  text not null references features(key),
  grant_bool   boolean,
  increment    bigint,
  primary key (addon_id, feature_key)
);
create table tenant_addons (
  id          uuid primary key default gen_random_uuid(),
  tenant_id   uuid not null references tenants(id),
  addon_id    uuid not null references addons(id),
  starts_at   timestamptz not null default now(),
  ends_at     timestamptz,
  activated_by uuid references users(id),
  created_at  timestamptz not null default now()
);
create table tenant_overrides (
  id           uuid primary key default gen_random_uuid(),
  tenant_id    uuid not null references tenants(id),
  feature_key  text not null references features(key),
  enabled      boolean,
  limit_value  bigint,
  price_minor  bigint,                                  -- per-tenant agreed price (from accepted quote)
  reason       text not null,
  expires_at   timestamptz,
  created_by   uuid not null references users(id),
  created_at   timestamptz not null default now()
);
create table module_activations (
  tenant_id    uuid not null references tenants(id),
  module       module_key not null,
  state        module_state not null default 'off',
  changed_by   uuid references users(id),
  changed_at   timestamptz not null default now(),
  primary key (tenant_id, module)
);
create table module_activation_requests (
  id           uuid primary key default gen_random_uuid(),
  tenant_id    uuid not null references tenants(id),
  module       module_key not null check (module in ('auction','ownership')),
  items        jsonb not null default '{}'::jsonb,      -- {licence:{status,file_id,note}, location:{…}, iban, terms, pricing, roles, authority_link}
  status       text not null default 'draft' check (status in ('draft','submitted','changes_requested','approved','rejected')),
  submitted_at timestamptz,
  reviewed_by  uuid references users(id),
  reviewed_at  timestamptz,
  review_note  text,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
select app.attach_touch('module_activation_requests');

create table usage_counters (
  tenant_id    uuid not null references tenants(id),
  feature_key  text not null references features(key),
  period       text not null default 'lifetime',        -- 'lifetime' or 'YYYY-MM'
  used         bigint not null default 0,
  updated_at   timestamptz not null default now(),
  primary key (tenant_id, feature_key, period)
);

-- ---------------- Onboarding & legal -----------------------------------
create table provider_applications (
  id            uuid primary key default gen_random_uuid(),
  tenant_id     uuid not null references tenants(id),
  modules       module_key[] not null,
  fee_model     fee_model not null,
  status        text not null default 'draft' check (status in ('draft','submitted','in_review','changes_requested','approved','rejected')),
  submitted_at  timestamptz,
  decided_by    uuid references users(id),
  decided_at    timestamptz,
  decision_note text,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
select app.attach_touch('provider_applications');

create table application_documents (
  id              uuid primary key default gen_random_uuid(),
  application_id  uuid not null references provider_applications(id) on delete cascade,
  type            text not null check (type in ('cr','vat_cert','national_address','iban_letter','insurance','signatory_id','authorization_letter','activity_licence','other')),
  file_id         uuid references files(id),
  auto_check      text not null default 'none' check (auto_check in ('wathq','national_address','none')),
  status          text not null default 'uploaded' check (status in ('missing','uploaded','ok','rejected')),
  reviewer_note   text,
  expires_on      date,
  created_at      timestamptz not null default now(),
  unique (application_id, type)
);

create table legal_documents (
  id             uuid primary key default gen_random_uuid(),
  kind           text not null check (kind in ('terms','privacy','refunds','auction_terms','provider_agreement','driver_terms')),
  version        text not null,
  effective_from date not null,
  body_md        text not null,
  published_at   timestamptz,
  unique (kind, version)
);
create table legal_acceptances (
  id            uuid primary key default gen_random_uuid(),
  document_id   uuid not null references legal_documents(id),
  user_id       uuid references users(id),
  tenant_id     uuid references tenants(id),
  signed_by     uuid references users(id),
  nafath_ref    text,                                   -- provider agreement e-signature
  ip            inet,
  accepted_at   timestamptz not null default now(),
  check (user_id is not null or tenant_id is not null)
);

-- >>> migrations/0003_vehicles_orders.sql
-- =====================================================================
-- Madar · 0003 vehicles, provider customers, pricing, approvals,
-- orders shell, transport, fleet, storage.
-- Screens: ClientVehicles, ClientVehicleNew, AppGarage, AppCarFile,
-- ProviderCustomers, ProviderPricing, StoragePackages, ClientRequest,
-- ClientBulk, ClientServiceRequest, ProviderNewOrder, TransportOrders,
-- ProviderTracking, ProviderFleet, DriverOnboarding, DriverTasks, DriverApp,
-- DriverHandover, HandoverCertificate, WarehouseIntake, WarehouseBays,
-- WarehouseVehicle, WarehouseExits, AppStorageOrder, AppStorageRenewal.
-- =====================================================================

-- ---------------- Provider customers (manual orders, wf-19) ------------
create table provider_customers (
  id                 uuid primary key default gen_random_uuid(),
  tenant_id          uuid not null references tenants(id),        -- the provider
  ref                text not null,                                -- provider-scoped EX-0000 (not a platform ID)
  kind               text not null check (kind in ('registered_company','external_company','individual','app_individual')),
  linked_tenant_id   uuid references tenants(id),
  linked_user_id     uuid references users(id),
  name               text not null,
  cr_number          text,
  cr_verified_at     timestamptz,
  vat_number         text,
  national_id_enc    bytea,
  national_id_last4  text,
  contact_name       text,
  phone              text,
  phone_verified_at  timestamptz,                                  -- consent OTP
  email              citext,
  invite_status      text not null default 'none' check (invite_status in ('none','sent','joined')),
  invited_at         timestamptz,
  notes              text,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now(),
  unique (tenant_id, ref)
);
create index provider_customers_phone on provider_customers (phone);
create index provider_customers_cr on provider_customers (cr_number);
select app.attach_touch('provider_customers');

-- ---------------- Vehicles --------------------------------------------
create table vehicles (
  id                 uuid primary key default gen_random_uuid(),
  code               text not null unique default app.next_code('VH'),
  owner_tenant_id    uuid references tenants(id),
  owner_user_id      uuid references users(id),
  owner_customer_id  uuid references provider_customers(id),       -- vehicle of a manual (external) customer
  trim_id            uuid references trims(id),
  make_text          text,                                         -- fallback when trim unknown
  year               smallint not null check (year between 1980 and 2100),
  color              text,
  vin                text check (vin is null or vin ~ '^[A-HJ-NPR-Z0-9]{17}$'),
  plate_letters      text check (plate_letters ~ '^[A-Z]{1,3}$'),   -- Latin letters; Arabic rendered by Plate component
  plate_digits       text check (plate_digits ~ '^[0-9]{1,4}$'),
  plate_type         plate_type not null default 'private',
  odometer_km        int,
  registration_expires_on date,                                    -- استمارة (registration.expiring notification)
  insurance_expires_on    date,
  cost_centre_id     uuid,                                         -- fk added after cost_centres
  status             text not null default 'with_owner' check (status in ('with_owner','in_warehouse','in_transit','at_assessment','in_auction','sold','archived')),
  estimated_value_minor bigint,
  cover_file_id      uuid references files(id),
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now(),
  check (num_nonnulls(owner_tenant_id, owner_user_id, owner_customer_id) = 1)
);
create unique index vehicles_vin_per_owner on vehicles (coalesce(owner_tenant_id, owner_user_id, owner_customer_id), vin) where vin is not null;
create index vehicles_plate on vehicles (plate_letters, plate_digits);
select app.attach_code('vehicles');
select app.attach_touch('vehicles');

create table vehicle_events (
  id          bigint generated always as identity primary key,
  vehicle_id  uuid not null references vehicles(id),
  type        text not null,                    -- order.created, pickup.done, intake.done, bay.assigned, exit.temporary, auction.listed, sale.closed, ownership.transferred, claim.opened …
  ref_type    text,
  ref_id      uuid,
  ref_code    text,
  actor_user_id uuid references users(id),
  actor_label text,                             -- «سلمان القحطاني · النقل الآمن»
  at          timestamptz not null default now(),
  data        jsonb not null default '{}'::jsonb
);
create index vehicle_events_vehicle on vehicle_events (vehicle_id, at desc);
create trigger trg_vehicle_events_append_only before update or delete on vehicle_events for each row execute function app.forbid_mutation();

-- ---------------- Pricing ---------------------------------------------
create table platform_fees (
  id              uuid primary key default gen_random_uuid(),
  service         service_kind not null,
  kind            text not null check (kind in ('fixed','percent')),
  fixed_minor     bigint,                       -- transport 1500, assessment 1000, ownership 2000
  percent_bp      int,                          -- storage 500 (5%), auction 150 (1.5%)
  charged_to      text not null default 'provider' check (charged_to in ('provider','customer')),
  effective_from  timestamptz not null,
  created_by      uuid references users(id),
  created_at      timestamptz not null default now(),
  check ((kind = 'fixed' and fixed_minor is not null) or (kind = 'percent' and percent_bp is not null))
);
create index platform_fees_current on platform_fees (service, effective_from desc);

create table transport_rates (
  id                   uuid primary key default gen_random_uuid(),
  tenant_id            uuid not null references tenants(id),
  from_city_id         uuid not null references cities(id),
  to_city_id           uuid not null references cities(id),
  price_sedan_minor    bigint not null,
  price_suv_minor      bigint not null,
  price_assessment_roundtrip_minor bigint,
  vat_inclusive        boolean not null default false,
  active               boolean not null default true,
  updated_at           timestamptz not null default now(),
  unique (tenant_id, from_city_id, to_city_id)
);
create table storage_rates (
  id                uuid primary key default gen_random_uuid(),
  tenant_id         uuid not null references tenants(id),
  location_id       uuid references locations(id),
  body_type         body_type not null,
  price_day_minor   bigint not null,
  price_month_minor bigint not null,
  vat_inclusive     boolean not null default false,
  unique (tenant_id, location_id, body_type)
);
create table storage_packages (
  id                uuid primary key default gen_random_uuid(),
  tenant_id         uuid not null references tenants(id),
  name              text not null,                       -- «مميّز»
  features          text[] not null default '{}',         -- from the fixed list of 12 (StoragePackages)
  price_day_minor   bigint,
  price_month_minor bigint not null,
  active            boolean not null default true,
  created_at        timestamptz not null default now()
);

-- ---------------- Company approvals & cost centres (wf-15) -------------
create table cost_centres (
  id            uuid primary key default gen_random_uuid(),
  tenant_id     uuid not null references tenants(id),
  branch_id     uuid references branches(id),
  name          text not null,                           -- «فرع العليا»
  budget_minor  bigint,
  period        text not null default 'monthly',
  created_at    timestamptz not null default now(),
  unique (tenant_id, name)
);
alter table vehicles add constraint vehicles_cost_centre_fk foreign key (cost_centre_id) references cost_centres(id);

create table approval_rules (
  id              uuid primary key default gen_random_uuid(),
  tenant_id       uuid not null references tenants(id),
  subject         text not null check (subject in ('order','bulk','auction_bid','auction_consignment','provider_order')),
  service         service_kind,
  min_amount_minor bigint not null default 0,            -- e.g. finance step above 500000 (5,000 SAR); bids above 10000000
  steps           jsonb not null,                        -- [{"seq":1,"role_key":"branch_manager"},{"seq":2,"role_key":"finance"}]
  active          boolean not null default true,
  created_at      timestamptz not null default now()
);
create table approval_requests (
  id            uuid primary key default gen_random_uuid(),
  tenant_id     uuid not null references tenants(id),
  rule_id       uuid references approval_rules(id),
  subject       text not null,
  subject_id    uuid not null,
  subject_code  text,
  amount_minor  bigint,
  status        approval_status not null default 'pending',
  requested_by  uuid references users(id),
  created_at    timestamptz not null default now(),
  decided_at    timestamptz
);
create index approval_requests_open on approval_requests (tenant_id, status) where status = 'pending';
create table approval_steps (
  id           uuid primary key default gen_random_uuid(),
  request_id   uuid not null references approval_requests(id) on delete cascade,
  seq          smallint not null,
  role_key     text not null,
  approver_id  uuid references users(id),
  decision     approval_status not null default 'pending',
  note         text,
  decided_at   timestamptz,
  unique (request_id, seq)
);

create table bulk_batches (
  id             uuid primary key default gen_random_uuid(),
  tenant_id      uuid not null references tenants(id),
  title          text,
  source_file_id uuid references files(id),
  service        service_kind not null,
  rows_total     int not null default 0,
  rows_valid     int not null default 0,
  status         text not null default 'validating' check (status in ('validating','ready','awaiting_approval','submitted','partially_failed','done','cancelled')),
  created_by     uuid references users(id),
  created_at     timestamptz not null default now()
);
create table bulk_rows (
  id          uuid primary key default gen_random_uuid(),
  batch_id    uuid not null references bulk_batches(id) on delete cascade,
  row_no      int not null,
  data        jsonb not null,
  errors      text[] not null default '{}',
  order_id    uuid,                                       -- fk added after orders
  unique (batch_id, row_no)
);

-- ---------------- Orders shell ----------------------------------------
create table orders (
  id                     uuid primary key default gen_random_uuid(),
  code                   text not null unique,            -- TR / ST / AU(sale) / OT / AS(assessment uses TR trip)
  service                service_kind not null,
  source                 order_source not null default 'web',
  customer_kind          customer_kind not null,
  client_tenant_id       uuid references tenants(id),     -- company customer
  customer_user_id       uuid references users(id),       -- individual customer (or company employee who created it)
  provider_customer_id   uuid references provider_customers(id), -- external / manual individual
  provider_tenant_id     uuid not null references tenants(id),
  vehicle_id             uuid not null references vehicles(id),
  created_by_provider    boolean not null default false,
  customer_confirmation  customer_confirmation not null default 'not_required',
  approval_status        approval_status not null default 'not_required',
  cost_centre_id         uuid references cost_centres(id),
  bulk_batch_id          uuid references bulk_batches(id),
  status                 order_status not null default 'draft',
  payment_mode           payment_mode not null default 'escrow',
  currency               char(3) not null default 'SAR',
  price_minor            bigint not null default 0,
  addons_minor           bigint not null default 0,
  discount_minor         bigint not null default 0,
  vat_minor              bigint not null default 0,
  total_minor            bigint not null default 0,
  platform_fee_minor     bigint not null default 0,       -- charged to provider; netted in settlement
  platform_fee_vat_minor bigint not null default 0,
  price_override_reason  text,
  customer_name_snapshot text,                            -- what the provider may see without reading users
  customer_phone_masked  text,
  cancel_reason          text,
  cancel_fee_minor       bigint,
  cancelled_at           timestamptz,
  scheduled_at           timestamptz,
  completed_at           timestamptz,
  created_by             uuid references users(id),
  created_at             timestamptz not null default now(),
  updated_at             timestamptz not null default now(),
  check (total_minor = price_minor + addons_minor - discount_minor + vat_minor),
  check (
    (customer_kind = 'company'    and client_tenant_id is not null) or
    (customer_kind = 'individual' and customer_user_id is not null) or
    (customer_kind = 'external'   and provider_customer_id is not null)
  ),
  check ((service = 'transport' and code like 'TR%') or (service = 'storage' and code like 'ST%')
      or (service = 'auction' and code like 'AU%') or (service = 'ownership' and code like 'OT%')
      or (service = 'assessment' and code like 'TR%'))
);
create index orders_provider on orders (provider_tenant_id, status, created_at desc);
create index orders_client on orders (client_tenant_id, status, created_at desc) where client_tenant_id is not null;
create index orders_customer on orders (customer_user_id, created_at desc) where customer_user_id is not null;
create index orders_vehicle on orders (vehicle_id, created_at desc);
select app.attach_code('orders');
select app.attach_touch('orders');

-- Assign the code from the service when the API leaves it null.
create or replace function app.orders_default_code() returns trigger
language plpgsql as $$
begin
  if new.code is null then
    new.code := app.next_code(case new.service when 'transport' then 'TR' when 'assessment' then 'TR' when 'storage' then 'ST' when 'auction' then 'AU' else 'OT' end);
  end if;
  return new;
end $$;
create trigger trg_aa_orders_code before insert on orders for each row execute function app.orders_default_code();

alter table bulk_rows add constraint bulk_rows_order_fk foreign key (order_id) references orders(id);

create table order_status_history (
  id          bigint generated always as identity primary key,
  order_id    uuid not null references orders(id),
  from_status order_status,
  to_status   order_status not null,
  actor_user_id uuid references users(id),
  note        text,
  at          timestamptz not null default now()
);
create index order_status_history_order on order_status_history (order_id, at);

-- Offers to providers (15-minute response window; job offer.expire)
create table order_offers (
  id           uuid primary key default gen_random_uuid(),
  order_id     uuid not null references orders(id),
  provider_tenant_id uuid not null references tenants(id),
  price_minor  bigint not null,
  eta_minutes  int,
  status       text not null default 'offered' check (status in ('offered','accepted','declined','expired','withdrawn')),
  expires_at   timestamptz not null,
  responded_at timestamptz,
  responded_by uuid references users(id),
  created_at   timestamptz not null default now()
);
create index order_offers_open on order_offers (provider_tenant_id, expires_at) where status = 'offered';

-- Quotes computed for a draft (for audit of the price the customer saw)
create table quotes (
  id                  uuid primary key default gen_random_uuid(),
  requested_by        uuid references users(id),
  client_tenant_id    uuid references tenants(id),
  provider_tenant_id  uuid not null references tenants(id),
  service             service_kind not null,
  input               jsonb not null,             -- route, vehicle class, dates, addons
  price_minor         bigint not null,
  vat_minor           bigint not null,
  eta_minutes         int,
  distance_m          int,                        -- from OSRM via gateway /v1/geo/route
  valid_until         timestamptz not null,
  order_id            uuid references orders(id),
  created_at          timestamptz not null default now()
);

-- ---------------- Fleet ------------------------------------------------
create table trucks (
  id           uuid primary key default gen_random_uuid(),
  tenant_id    uuid not null references tenants(id),
  plate_letters text not null,
  plate_digits  text not null,
  kind         text not null check (kind in ('flatbed','hydraulic_flatbed','enclosed_flatbed','carrier_8')),
  capacity     smallint not null default 1,
  suits        body_type[] not null default '{}',
  branch_id    uuid references branches(id),
  status       text not null default 'available' check (status in ('available','on_task','maintenance','inactive')),
  created_at   timestamptz not null default now(),
  unique (tenant_id, plate_letters, plate_digits)
);
create table driver_profiles (
  user_id            uuid not null references users(id),
  tenant_id          uuid not null references tenants(id),
  licence_number_enc bytea,
  licence_expires_on date,
  licence_file_id    uuid references files(id),
  id_file_id         uuid references files(id),
  selfie_file_id     uuid references files(id),
  truck_id           uuid references trucks(id),
  branch_id          uuid references branches(id),
  status             text not null default 'pending_review' check (status in ('invited','pending_review','active','suspended','left')),
  online             boolean not null default false,
  approved_by        uuid references users(id),
  approved_at        timestamptz,
  created_at         timestamptz not null default now(),
  primary key (tenant_id, user_id)
);
create table driver_invites (
  id            uuid primary key default gen_random_uuid(),
  tenant_id     uuid not null references tenants(id),
  name          text not null,
  phone         text not null,
  national_id_last4 text,
  truck_id      uuid references trucks(id),
  branch_id     uuid references branches(id),
  token_hash    text not null unique,
  expires_at    timestamptz not null,                     -- 72 h
  status        text not null default 'sent' check (status in ('sent','accepted','approved','expired','revoked')),
  user_id       uuid references users(id),
  invited_by    uuid references users(id),
  created_at    timestamptz not null default now()
);

-- ---------------- Transport -------------------------------------------
create table transport_orders (
  order_id           uuid primary key references orders(id),
  vehicle_condition  text not null default 'runs' check (vehicle_condition in ('runs','not_running')),
  truck_kind         text check (truck_kind in ('flatbed','hydraulic_flatbed','enclosed_flatbed','carrier_8')),
  window_start       timestamptz,
  window_end         timestamptz,
  is_assessment_trip boolean not null default false,
  insurance_addon    boolean not null default false,
  notes              text
);
create table transport_stops (
  id            uuid primary key default gen_random_uuid(),
  order_id      uuid not null references orders(id),
  seq           smallint not null,
  role          text not null check (role in ('pickup','stop','final')),
  kind          text not null check (kind in ('warehouse','assessment_centre','workshop','other','map','address')),
  location_id   uuid references locations(id),
  address       text,
  lat           double precision not null,
  lng           double precision not null,
  contact_name  text,
  contact_phone text,
  otp_required  boolean not null default false,
  arrived_at    timestamptz,
  departed_at   timestamptz,
  unique (order_id, seq)
);
create table transport_assignments (
  id             uuid primary key default gen_random_uuid(),
  order_id       uuid not null references orders(id),
  driver_user_id uuid not null references users(id),
  truck_id       uuid references trucks(id),
  assigned_by    uuid references users(id),
  assigned_at    timestamptz not null default now(),
  released_at    timestamptz
);
create unique index transport_assignments_active on transport_assignments (order_id) where released_at is null;

-- Live tracking points (WebSocket /tracking). Partition by month in production.
create table tracking_points (
  id          bigint generated always as identity primary key,
  order_id    uuid not null references orders(id),
  driver_user_id uuid not null references users(id),
  lat         double precision not null,
  lng         double precision not null,
  speed_kmh   real,
  heading     real,
  at          timestamptz not null default now()
);
create index tracking_points_order on tracking_points (order_id, at desc);

create table photos (
  id          uuid primary key default gen_random_uuid(),
  vehicle_id  uuid not null references vehicles(id),
  order_id    uuid references orders(id),
  stop_id     uuid references transport_stops(id),
  stage       photo_stage not null,
  angle       photo_angle not null,
  file_id     uuid not null references files(id),
  taken_at    timestamptz not null,
  lat         double precision,
  lng         double precision,
  taken_by    uuid references users(id),
  created_at  timestamptz not null default now()
);
create index photos_vehicle_stage on photos (vehicle_id, stage, taken_at desc);
create index photos_order on photos (order_id) where order_id is not null;

create table damage_marks (
  id          uuid primary key default gen_random_uuid(),
  vehicle_id  uuid not null references vehicles(id),
  order_id    uuid references orders(id),
  stage       photo_stage not null,
  zone        text not null,                    -- front_bumper, rear_bumper, front_left_door, rear_left_door …
  kind        text not null check (kind in ('scratch','dent','crack','missing','other')),
  severity    text check (severity in ('minor','moderate','major')),
  photo_id    uuid references photos(id),
  note        text,
  created_by  uuid references users(id),
  created_at  timestamptz not null default now()
);

create table handovers (
  id               uuid primary key default gen_random_uuid(),
  order_id         uuid not null references orders(id),
  stop_id          uuid references transport_stops(id),
  kind             text not null check (kind in ('pickup','delivery','exit','auction_delivery')),
  otp_challenge_id uuid references otp_challenges(id),
  recipient_name   text not null,
  recipient_phone  text,
  signature_file_id uuid references files(id),
  confirmed_at     timestamptz not null default now(),
  lat              double precision,
  lng              double precision,
  driver_user_id   uuid references users(id)
);
create table handover_certificates (
  id            uuid primary key default gen_random_uuid(),
  code          text not null unique default app.next_code('HC'),
  handover_id   uuid not null unique references handovers(id),
  order_id      uuid not null references orders(id),
  pdf_file_id   uuid references files(id),
  verify_token  text not null unique default encode(gen_random_bytes(12), 'hex'), -- QR → /certificates/{code}?t=
  issued_at     timestamptz not null default now()
);
select app.attach_code('handover_certificates');

-- ---------------- Storage ---------------------------------------------
create table bays (
  id            uuid primary key default gen_random_uuid(),
  tenant_id     uuid not null references tenants(id),
  location_id   uuid not null references locations(id),
  code          text not null,                  -- B-12 (not a platform ID)
  zone          text not null,                  -- A, B, C (covered/open)
  covered       boolean not null default true,
  suits         body_type[] not null default '{}',
  status        text not null default 'free' check (status in ('free','occupied','reserved','out_temporarily','maintenance')),
  unique (location_id, code)
);

create table storage_orders (
  order_id              uuid primary key references orders(id),
  warehouse_location_id uuid not null references locations(id),
  package_id            uuid references storage_packages(id),
  unit                  text not null check (unit in ('day','month')),
  qty                   int not null check (qty > 0),
  start_date            date not null,
  end_date              date,
  auto_renew            boolean not null default false,
  renew_payment_method_id uuid,                -- fk added after payment_methods
  bay_id                uuid references bays(id),
  pickup_needed         boolean not null default false,
  linked_transport_order_id uuid references orders(id)
);
create unique index bays_one_active_storage on storage_orders (bay_id) where bay_id is not null and end_date is null;

create table intake_inspections (
  id              uuid primary key default gen_random_uuid(),
  order_id        uuid not null unique references orders(id),
  vin_matched     boolean not null,
  plate_matched   boolean not null,
  odometer_km     int,
  fuel_level      smallint check (fuel_level between 0 and 100),
  checklist       jsonb not null,               -- keys, spare tyre, documents, accessories …
  bay_id          uuid not null references bays(id),
  inspected_by    uuid not null references users(id),
  inspected_at    timestamptz not null default now(),
  customer_ack    boolean not null default false
);

create table exit_requests (
  id              uuid primary key default gen_random_uuid(),
  order_id        uuid not null references orders(id),   -- the storage order
  type            text not null check (type in ('temporary','permanent')),
  reason          text not null check (reason in ('assessment','auction_sale','owner_request','package_end','trip','maintenance')),
  linked_order_id uuid references orders(id),             -- transport trip / sale
  recipient_name  text,
  recipient_phone text,
  scheduled_at    timestamptz,
  status          text not null default 'requested' check (status in ('requested','prepared','handed_over','exited','returned','cancelled')),
  amount_due_minor bigint not null default 0,             -- exit blocked while > 0 (wf-24)
  handover_id     uuid references handovers(id),
  created_by      uuid references users(id),
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);
select app.attach_touch('exit_requests');

create table storage_renewals (
  id               uuid primary key default gen_random_uuid(),
  order_id         uuid not null references orders(id),
  period_start     date not null,
  period_end       date not null,
  amount_minor     bigint not null,               -- incl. VAT (850 + 127.50 = 97750)
  status           text not null default 'scheduled' check (status in ('scheduled','paid','failed','grace','daily_rate','collections','cancelled')),
  attempts         smallint not null default 0,
  last_error       text,
  grace_until      date,                          -- +3 days
  daily_rate_minor bigint,                        -- after grace (3500 SUV in demo)
  payment_id       uuid,                          -- fk added after payments
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  unique (order_id, period_start)
);
select app.attach_touch('storage_renewals');

-- >>> migrations/0004_assessment_auctions_ownership.sql
-- =====================================================================
-- Madar · 0004 assessment, auctions, ownership transfer
-- Screens: AssessmentPortal, AuctionActivation, AuctionRequests,
-- AuctionLots, AuctionLot, AuctionEvents, AuctionLive, AuctionBidders,
-- AuctionPricing, AuctionSales, Auctions, AdminAuctions, ClientAuctions,
-- AppSell, AppAuctions, AppAuctionCar, AppMyAuctions, Ownership,
-- OwnershipDocs.
-- =====================================================================

-- ---------------- Assessment ------------------------------------------
create table assessment_jobs (
  id                 uuid primary key default gen_random_uuid(),
  trip_order_id      uuid not null references orders(id),    -- the TR trip (warehouse → centre → warehouse)
  centre_tenant_id   uuid references tenants(id),            -- the centre operator (portal 'assess')
  centre_location_id uuid not null references locations(id),
  vehicle_id         uuid not null references vehicles(id),
  requested_by_tenant_id uuid references tenants(id),         -- insurer / company
  status             text not null default 'expected' check (status in ('expected','arrived','estimating','submitted','handed_back','cancelled')),
  total_minor        bigint,
  report_file_id     uuid references files(id),
  assessor_user_id   uuid references users(id),
  arrived_at         timestamptz,
  submitted_at       timestamptz,
  created_at         timestamptz not null default now()
);
create table assessment_lines (
  id            uuid primary key default gen_random_uuid(),
  job_id        uuid not null references assessment_jobs(id) on delete cascade,
  zone          text,
  part          text not null,
  action        text not null check (action in ('repair','replace','paint','inspect')),
  parts_minor   bigint not null default 0,
  labour_minor  bigint not null default 0
);

-- ---------------- Auction house settings (AuctionPricing) --------------
create table auction_settings (
  tenant_id                uuid primary key references tenants(id),
  buyer_commission_bp      int not null default 250,     -- 2.5%
  seller_commission_bp     int not null default 250,
  deposit_individual_minor bigint not null default 500000,
  deposit_cap_multiplier   int not null default 50,      -- bid cap = deposit × 50
  payment_window_hours     int not null default 48,
  seller_decision_hours    int not null default 24,
  anti_snipe_sec           int not null default 120,
  close_interval_sec       int not null default 60,
  admin_fee_minor          bigint not null default 0,
  updated_at               timestamptz not null default now()
);

-- Platform-wide guard rails the auction house cannot exceed (AdminAuctions → rules)
create table auction_platform_rules (
  id                     smallint primary key default 1 check (id = 1),
  max_commission_bp      int not null default 500,
  min_deposit_minor      bigint not null default 200000,
  max_cap_multiplier     int not null default 50,
  company_bid_approval_minor bigint not null default 10000000,   -- > 100,000 SAR needs CFO approval
  updated_at             timestamptz not null default now()
);

-- ---------------- Listing requests (AR) -------------------------------
create table listing_requests (
  id                 uuid primary key default gen_random_uuid(),
  code               text not null unique default app.next_code('AR'),
  provider_tenant_id uuid not null references tenants(id),    -- the auction house
  source             text not null check (source in ('individual_app','company_consignment','provider_stock')),
  seller_user_id     uuid references users(id),
  seller_tenant_id   uuid references tenants(id),
  vehicle_id         uuid not null references vehicles(id),
  reserve_minor      bigint,
  km                 int,
  condition_note     text,
  needs_transport    boolean not null default false,
  approval_status    approval_status not null default 'not_required',
  proposed_event_id  uuid,                                    -- fk after auction_events
  status             text not null default 'new' check (status in ('new','inspection_booked','need_more_photos','accepted','declined','listed','withdrawn')),
  decline_reason     text,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now(),
  check (seller_user_id is not null or seller_tenant_id is not null)
);
select app.attach_code('listing_requests');
select app.attach_touch('listing_requests');

-- ---------------- Events ----------------------------------------------
create table auction_events (
  id                 uuid primary key default gen_random_uuid(),
  tenant_id          uuid not null references tenants(id),
  title              text not null,                 -- «مزاد سيارات التأجير · نوفمبر»
  format             text not null default 'timed_staggered' check (format in ('timed_staggered','live_hybrid')),
  visibility         text not null default 'both' check (visibility in ('individuals','companies','both')),
  inspection_required boolean not null default true,
  starts_at          timestamptz not null,
  ends_at            timestamptz not null,
  close_interval_sec int not null default 60,
  anti_snipe_sec     int not null default 120,
  status             text not null default 'draft' check (status in ('draft','scheduled','live','paused','closed','suspended','cancelled')),
  suspended_reason   text,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now(),
  check (ends_at > starts_at)
);
select app.attach_touch('auction_events');
alter table listing_requests add constraint listing_requests_event_fk foreign key (proposed_event_id) references auction_events(id);

-- ---------------- Lots (AU) -------------------------------------------
create table listings (
  id                 uuid primary key default gen_random_uuid(),
  code               text not null unique default app.next_code('AU'),
  tenant_id          uuid not null references tenants(id),     -- auction house
  event_id           uuid references auction_events(id),
  lot_no             int,
  listing_request_id uuid references listing_requests(id),
  vehicle_id         uuid not null references vehicles(id),
  source             text not null check (source in ('individual_app','company_consignment','provider_stock')),
  seller_user_id     uuid references users(id),
  seller_tenant_id   uuid references tenants(id),
  start_minor        bigint not null,
  reserve_minor      bigint,                                   -- secret: never returned to bidders
  increment_minor    bigint not null default 50000,
  location_kind      text not null check (location_kind in ('yard','madar_warehouse')),
  location_id        uuid not null references locations(id),
  bay_id             uuid references bays(id),
  viewing_hours      text,
  inspection         jsonb,                                    -- 6 sections × {status, note, defect} + score + inspector + at
  closes_at          timestamptz,
  current_bid_minor  bigint,
  bid_count          int not null default 0,
  status             text not null default 'requested' check (status in ('requested','inspection_booked','inspected','ready','published','live','sold','below_reserve','seller_accepted','relisted','withdrawn','closed')),
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now(),
  unique (event_id, lot_no)
);
create index listings_event on listings (event_id, closes_at);
select app.attach_code('listings');
select app.attach_touch('listings');

-- ---------------- Bidders, deposits, bids ------------------------------
create table bidder_profiles (
  id                 uuid primary key default gen_random_uuid(),
  user_id            uuid references users(id),
  bidder_tenant_id   uuid references tenants(id),              -- company bidder
  kyc                text not null check (kyc in ('nafath','wathq')),
  kyc_verified_at    timestamptz,
  status             text not null default 'pending' check (status in ('pending','active','unpaid','blocked')),
  blocked_reason     text,
  created_at         timestamptz not null default now(),
  check (num_nonnulls(user_id, bidder_tenant_id) = 1)
);
create unique index bidder_profiles_user on bidder_profiles (user_id) where user_id is not null;
create unique index bidder_profiles_tenant on bidder_profiles (bidder_tenant_id) where bidder_tenant_id is not null;

create table deposits (
  id                 uuid primary key default gen_random_uuid(),
  bidder_id          uuid not null references bidder_profiles(id),
  auction_tenant_id  uuid not null references tenants(id),
  event_id           uuid references auction_events(id),
  amount_minor       bigint not null,
  backing            text not null check (backing in ('payment','credit_limit')),  -- companies: credit-backed
  payment_id         uuid,                                     -- fk after payments
  status             text not null default 'held' check (status in ('held','applied','refunded','forfeited')),
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now()
);

create table bids (
  id              bigint generated always as identity primary key,
  listing_id      uuid not null references listings(id),
  bidder_id       uuid not null references bidder_profiles(id),
  placed_by       uuid not null references users(id),
  amount_minor    bigint not null,
  needs_approval  boolean not null default false,              -- company bid above threshold
  approval_request_id uuid references approval_requests(id),
  counted         boolean not null default true,               -- false until approved
  ip              inet,
  device_hash     text,
  at              timestamptz not null default now(),
  retracted_at    timestamptz
);
create index bids_listing on bids (listing_id, amount_minor desc) where retracted_at is null and counted;

create table bid_retractions (
  id          uuid primary key default gen_random_uuid(),
  bid_id      bigint not null unique references bids(id),
  by_user_id  uuid not null references users(id),
  reason      text not null,
  at          timestamptz not null default now()
);
create table bid_flags (
  id          uuid primary key default gen_random_uuid(),
  listing_id  uuid not null references listings(id),
  kind        text not null check (kind in ('shared_device','shared_ip','cap_reached','velocity')),
  bidder_ids  uuid[] not null,
  status      text not null default 'open' check (status in ('open','dismissed','actioned')),
  created_at  timestamptz not null default now()
);

-- ---------------- Sales (after-sale) ----------------------------------
create table sales (
  id                       uuid primary key default gen_random_uuid(),
  listing_id               uuid not null unique references listings(id),
  order_id                 uuid references orders(id),           -- AU order shell for money/invoicing
  winner_bidder_id         uuid references bidder_profiles(id),
  hammer_minor             bigint not null,
  buyer_commission_minor   bigint not null,
  seller_commission_minor  bigint not null,
  platform_fee_minor       bigint not null,                      -- 1.5% on the auction house
  due_at                   timestamptz,                          -- +48h
  seller_decision_due_at   timestamptz,                          -- +24h when below reserve
  stage                    text not null default 'payment' check (stage in ('seller_decision','payment','ownership','delivery','seller_payout','done','defaulted','cancelled')),
  ownership_transfer_id    uuid,                                 -- fk after ownership_transfers
  exit_request_id          uuid references exit_requests(id),
  transport_order_id       uuid references orders(id),
  second_offer_bidder_id   uuid references bidder_profiles(id),
  created_at               timestamptz not null default now(),
  updated_at               timestamptz not null default now()
);
select app.attach_touch('sales');

-- ---------------- Ownership transfer (OT) -----------------------------
create table ownership_doc_templates (
  id               uuid primary key default gen_random_uuid(),
  tenant_id        uuid not null references tenants(id),
  type             text not null check (type in ('individual_to_individual','company_to_individual','post_auction','mortgaged')),
  fee_minor        bigint not null,
  sla_hours        int not null,
  documents        jsonb not null,                  -- [{"key":"seller_id","name_ar":"هوية البائع","required":true}]
  active           boolean not null default true,
  unique (tenant_id, type)
);
create table ownership_transfers (
  order_id           uuid primary key references orders(id),          -- OT code lives on orders
  type               text not null check (type in ('individual_to_individual','company_to_individual','post_auction','mortgaged')),
  seller_user_id     uuid references users(id),
  seller_tenant_id   uuid references tenants(id),
  seller_name        text,
  buyer_user_id      uuid references users(id),
  buyer_tenant_id    uuid references tenants(id),
  buyer_name         text,
  contract_price_minor bigint,
  sale_id            uuid references sales(id),
  attend_mode        text not null default 'office' check (attend_mode in ('office','on_behalf','both_parties')),
  status             text not null default 'documents' check (status in ('documents','verifying','submitted','transferred','rejected','cancelled')),
  authority_ref      text,                                             -- Absher Business / Elm (manual in v1)
  transferred_at     timestamptz
);
alter table sales add constraint sales_ot_fk foreign key (ownership_transfer_id) references ownership_transfers(order_id);

create table ownership_documents (
  id            uuid primary key default gen_random_uuid(),
  order_id      uuid not null references ownership_transfers(order_id) on delete cascade,
  doc_key       text not null,
  file_id       uuid references files(id),
  status        text not null default 'missing' check (status in ('missing','uploaded','verified','rejected')),
  note          text,
  unique (order_id, doc_key)
);

-- >>> migrations/0005_money_claims.sql
-- =====================================================================
-- Madar · 0005 money (ledger, payments, wallet, credit, invoices,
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
  issuer_tenant_id  uuid references tenants(id),     -- null = Madar (platform) is the issuer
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

-- >>> migrations/0006_support_notifications_gateway_audit.sql
-- =====================================================================
-- Madar · 0006 support, sales leads, notifications, gateway, outbox, audit
-- Screens: SupportCenter, AppSupport, AdminSupport, MarketingPricing,
-- MarketingHelp, NotificationsCenter, AppNotifications, AdminPolicies,
-- EmailTemplates, AdminIntegrations, AdminAuditLog.
-- =====================================================================

-- ---------------- Support tickets (SP) --------------------------------
create table tickets (
  id              uuid primary key default gen_random_uuid(),
  code            text not null unique default app.next_code('SP'),
  tenant_id       uuid references tenants(id),         -- requester's tenant (null for individuals / anonymous)
  requester_user_id uuid references users(id),
  requester_name  text,
  requester_contact text,                              -- anonymous contact form
  category        text not null check (category in ('order','billing','auction','account','technical','claim','provider_onboarding','quote','other')),
  subject         text not null,
  linked_ref_type text,
  linked_ref_id   uuid,
  linked_ref_code text,                                -- TR26AM02, IN26AC31 …
  priority        text not null default 'normal' check (priority in ('low','normal','high','urgent')),
  status          ticket_status not null default 'open',
  allow_view      boolean not null default false,      -- customer pre-authorised read-only access
  assignee_id     uuid references users(id),
  sla_due_at      timestamptz,
  first_response_at timestamptz,
  csat            smallint check (csat between 1 and 5),
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  closed_at       timestamptz
);
create index tickets_queue on tickets (status, sla_due_at);
create index tickets_tenant on tickets (tenant_id, created_at desc);
select app.attach_code('tickets');
select app.attach_touch('tickets');

create table ticket_messages (
  id           uuid primary key default gen_random_uuid(),
  ticket_id    uuid not null references tickets(id) on delete cascade,
  author_user_id uuid references users(id),
  author_label text,                                   -- «ريم · الدعم»
  body         text not null,
  internal     boolean not null default false,         -- never visible to the customer
  attachments  uuid[] not null default '{}',
  created_at   timestamptz not null default now()
);

create table impersonation_sessions (
  id            uuid primary key default gen_random_uuid(),
  ref           text not null unique,                  -- IMP-7731 (derived reference)
  admin_user_id uuid not null references users(id),
  tenant_id     uuid references tenants(id),
  target_user_id uuid references users(id),
  ticket_id     uuid not null references tickets(id),
  reason        text not null,
  scope         text not null default 'read' check (scope in ('read','limited_edit')),
  approved_by   uuid references users(id),             -- required for limited_edit
  started_at    timestamptz not null default now(),
  expires_at    timestamptz not null,                  -- started_at + 30 min
  ended_at      timestamptz,
  check (expires_at <= started_at + interval '30 minutes'),
  check (scope = 'read' or (approved_by is not null and approved_by <> admin_user_id)),
  check (num_nonnulls(tenant_id, target_user_id) >= 1)
);
alter table sessions add constraint sessions_impersonation_fk foreign key (impersonation_session_id) references impersonation_sessions(id);

-- ---------------- Sales leads (QT) — public site is quote-only --------
create table quote_requests (
  id              uuid primary key default gen_random_uuid(),
  code            text not null unique default app.next_code('QT'),
  audience        text not null check (audience in ('provider','company','individual')),
  contact_name    text not null,
  org_name        text,
  cr_number       text,
  phone           text not null,
  email           citext,
  services        service_kind[] not null default '{}',
  plan_interest   text,                                -- basic | professional | enterprise
  volume          text,                                -- «6 – 20 سائقاً»
  cities          text,
  notes           text,
  status          text not null default 'new' check (status in ('new','contacted','quoted','won','lost')),
  owner_user_id   uuid references users(id),           -- sales owner
  ticket_id       uuid references tickets(id),         -- shown in AdminSupport queue
  quote_file_id   uuid references files(id),
  quoted_at       timestamptz,
  valid_until     date,                                -- quoted_at + 14 days
  won_tenant_id   uuid references tenants(id),
  consent_privacy boolean not null default true,
  source_ip       inet,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);
select app.attach_code('quote_requests');
select app.attach_touch('quote_requests');

-- ---------------- Notifications (08-notifications.md) -----------------
create table notification_templates (
  id          uuid primary key default gen_random_uuid(),
  event       text not null,                          -- order.placed, storage.renewal_failed …
  channel     channel not null,
  locale      text not null default 'ar',
  subject     text,                                   -- email
  body        text not null,                          -- with {placeholders}; email uses React Email component key in body
  email_component text,                               -- packages/emails component name (Resend)
  mandatory   boolean not null default false,         -- security / OTP cannot be disabled
  active      boolean not null default true,
  updated_at  timestamptz not null default now(),
  unique (event, channel, locale)
);
create table notification_prefs (
  user_id     uuid not null references users(id),
  event       text not null,
  channel     channel not null,
  enabled     boolean not null,
  primary key (user_id, event, channel)
);
create table notifications (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references users(id),
  tenant_id   uuid references tenants(id),
  event       text not null,
  title       text not null,
  body        text not null,
  link        text,
  ref_code    text,
  read_at     timestamptz,
  created_at  timestamptz not null default now()
);
create index notifications_inbox on notifications (user_id, created_at desc);
create index notifications_unread on notifications (user_id) where read_at is null;

-- Every SMS / email / push sent through the gateway
create table outbound_messages (
  id            uuid primary key default gen_random_uuid(),
  channel       channel not null check (channel in ('sms','email','push')),
  user_id       uuid references users(id),
  tenant_id     uuid references tenants(id),
  to_address    text not null,                        -- phone / email / push token (masked in UI)
  event         text not null,
  template_id   uuid references notification_templates(id),
  vendor        text not null,                        -- authentica | resend | expo
  vendor_message_id text,
  status        text not null default 'queued' check (status in ('queued','sent','delivered','bounced','complained','failed')),
  error         text,
  gateway_call_id text,                               -- gw_… correlation id
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
create index outbound_messages_vendor_id on outbound_messages (vendor, vendor_message_id);

-- ---------------- API Gateway (07-integrations-gateway.md) ------------
create table gateway_connectors (
  key           text primary key,                     -- authentica, resend, r2, osm_tiles, nominatim, osrm, payment, zatca, wathq, national_address, nafath, expo_push
  name          text not null,
  capability    text not null,                        -- otp, sms, email, files, maps_tiles, geocode, route, payments, einvoice, kyb, address, identity, push
  adapter       text not null,                        -- adapter class key; 'mock' in dev/CI
  environment   text not null default 'sandbox' check (environment in ('mock','sandbox','production')),
  status        text not null default 'disconnected' check (status in ('connected','degraded','disconnected')),
  config        jsonb not null default '{}'::jsonb,   -- non-secret settings (bucket names, base URLs, sender id)
  secret_ref    text,                                 -- name in the secret manager; values never stored here
  key_suffix    text,                                 -- last 4 for display
  updated_at    timestamptz not null default now()
);
create table gateway_route_policies (
  route          text primary key,                    -- /v1/otp/send
  connector_key  text not null references gateway_connectors(key),
  rate_limit     text,
  timeout_ms     int not null,
  retries        smallint not null default 0,
  backoff        text,
  fallback       text,
  idempotency    text,
  active         boolean not null default true
);
create table gateway_call_logs (
  id             text primary key,                    -- gw_…
  route          text not null,
  connector_key  text not null,
  tenant_id      uuid,
  status_code    int,
  ok             boolean not null,
  duration_ms    int,
  attempt        smallint not null default 1,
  request_redacted  jsonb,
  response_redacted jsonb,
  created_at     timestamptz not null default now()   -- keep 90 days (partition by day/month)
);
create index gateway_call_logs_time on gateway_call_logs (created_at desc);
create table gateway_webhooks (
  id               uuid primary key default gen_random_uuid(),
  vendor           text not null,
  vendor_event_id  text not null,
  type             text not null,
  signature_ok     boolean not null,
  payload          jsonb not null,
  received_at      timestamptz not null default now(),
  processed_at     timestamptz,
  error            text,
  unique (vendor, vendor_event_id)                    -- exactly-once processing
);

-- Transactional outbox for domain events (relayed to BullMQ)
create table outbox_events (
  id           bigint generated always as identity primary key,
  topic        text not null,                         -- order.status_changed, claim.decided …
  aggregate_type text not null,
  aggregate_id uuid not null,
  tenant_ids   uuid[] not null default '{}',
  payload      jsonb not null,
  created_at   timestamptz not null default now(),
  published_at timestamptz,
  attempts     smallint not null default 0
);
create index outbox_unpublished on outbox_events (id) where published_at is null;

create table idempotency_keys (
  key          text primary key,
  scope        text not null,                         -- route / user
  response     jsonb,
  status_code  int,
  created_at   timestamptz not null default now(),
  expires_at   timestamptz not null default now() + interval '24 hours'
);

-- ---------------- Audit (append-only, hash-chained; wf-27) ------------
create table audit_events (
  seq          bigint generated always as identity primary key,
  ref          text not null unique default 'AUD-' || to_char(now() at time zone 'Asia/Riyadh', 'YY') || '-' || lpad((floor(random()*1e6))::int::text, 6, '0') || '-' || substr(gen_random_uuid()::text, 1, 4),
  at           timestamptz not null default now(),
  actor_type   text not null check (actor_type in ('user','admin','system','api_key','anonymous')),
  actor_user_id uuid references users(id),
  actor_label  text,                                  -- «وليد · مشرف عام»
  api_key_id   uuid references api_keys(id),
  impersonation_session_id uuid references impersonation_sessions(id),
  tenant_id    uuid references tenants(id),
  category     text not null check (category in ('auth','finance','config','entitlement','role','api','impersonation','claims','orders','data_export','privacy')),
  action       text not null,                         -- auth.login_success, settlement.approve, fee.update …
  object_type  text,
  object_id    uuid,
  object_ref   text,                                  -- CO26AB02, SE26AW47, fee.storage
  result       text not null check (result in ('ok','warn','denied','error','info')),
  ip           inet,
  device       text,
  reason       text,
  diff         jsonb,                                 -- [{"field":"fee.storage","before":"4%","after":"5%"}]
  details      text,
  prev_hash    text,
  hash         text not null default ''
);
create index audit_events_tenant on audit_events (tenant_id, at desc);
create index audit_events_category on audit_events (category, at desc);

create or replace function app.audit_chain() returns trigger
language plpgsql security definer set search_path = public, app as $$
declare p text;
begin
  perform pg_advisory_xact_lock(hashtext('madar.audit_chain'));
  select hash into p from audit_events order by seq desc limit 1;
  new.prev_hash := coalesce(p, repeat('0', 64));
  new.hash := encode(digest(
      new.prev_hash || '|' || new.ref || '|' || new.at::text || '|' || new.actor_type || '|' ||
      coalesce(new.actor_user_id::text,'') || '|' || coalesce(new.tenant_id::text,'') || '|' ||
      new.action || '|' || coalesce(new.object_ref,'') || '|' || new.result || '|' ||
      coalesce(new.reason,'') || '|' || coalesce(new.diff::text,''), 'sha256'), 'hex');
  return new;
end $$;
create trigger trg_audit_chain before insert on audit_events for each row execute function app.audit_chain();
create trigger trg_audit_append_only before update or delete on audit_events for each row execute function app.forbid_mutation();

-- Verify the whole chain (nightly job). Returns the first broken seq or null.
create or replace function app.audit_verify() returns bigint
language plpgsql stable as $$
declare r record; prev text := repeat('0', 64); h text;
begin
  for r in select * from audit_events order by seq loop
    if r.prev_hash <> prev then return r.seq; end if;
    h := encode(digest(
      r.prev_hash || '|' || r.ref || '|' || r.at::text || '|' || r.actor_type || '|' ||
      coalesce(r.actor_user_id::text,'') || '|' || coalesce(r.tenant_id::text,'') || '|' ||
      r.action || '|' || coalesce(r.object_ref,'') || '|' || r.result || '|' ||
      coalesce(r.reason,'') || '|' || coalesce(r.diff::text,''), 'sha256'), 'hex');
    if h <> r.hash then return r.seq; end if;
    prev := r.hash;
  end loop;
  return null;
end $$;

-- >>> migrations/0007_rls_grants.sql
-- =====================================================================
-- Madar · 0007 row-level security, public views, grants
--
-- Model (01-architecture.md → Multi-tenancy):
--   * The API connects as madar_app and sets app.tenant_id / app.user_id
--     per request (SET LOCAL). RLS is enforced for madar_app.
--   * madar_admin (platform endpoints) and madar_worker (jobs) bypass RLS.
--   * Policy families:
--       T  tenant-owned           tenant_id = app.current_tenant()
--       P  multi-party orders     client tenant OR provider tenant OR customer user
--       C  child rows             inherit visibility from the parent (EXISTS on the
--                                 parent table — the parent's own RLS applies)
--       U  user-owned             user_id = app.current_user_id()
--       R  reference data         readable by everyone, written by admin only
--       S  system tables          no tenant data exposure; API-trusted
-- =====================================================================

-- ---------- helpers ----------
create or replace function app.rls_tenant(p_table regclass, p_col text default 'tenant_id') returns void
language plpgsql as $$
begin
  execute format('alter table %s enable row level security', p_table);
  execute format('create policy p_tenant on %s to madar_app using (%I = app.current_tenant()) with check (%I = app.current_tenant())', p_table, p_col, p_col);
end $$;

create or replace function app.rls_child(p_table regclass, p_parent text, p_fk text, p_parent_pk text default 'id') returns void
language plpgsql as $$
begin
  execute format('alter table %s enable row level security', p_table);
  execute format('create policy p_parent on %s to madar_app using (exists (select 1 from %I x where x.%I = %s.%I)) with check (exists (select 1 from %I x where x.%I = %s.%I))',
                 p_table, p_parent, p_parent_pk, p_table, p_fk, p_parent, p_parent_pk, p_table, p_fk);
end $$;

create or replace function app.rls_reference(p_table regclass) returns void
language plpgsql as $$
begin
  execute format('alter table %s enable row level security', p_table);
  execute format('create policy p_read on %s for select to madar_app using (true)', p_table);
end $$;

-- ---------- R: reference data ----------
select app.rls_reference(t) from unnest(array[
  'cities','brands','models','trims','plans','features','plan_features','addons','addon_features',
  'permissions','platform_fees','platform_settings','legal_documents','notification_templates','auction_platform_rules','locations'
]::regclass[]) t;

-- ---------- T: tenant-owned ----------
select app.rls_tenant(t) from unnest(array[
  'branches','api_keys','tenant_addons','tenant_overrides','module_activations','module_activation_requests',
  'usage_counters','provider_applications','provider_customers','transport_rates','storage_rates','storage_packages',
  'cost_centres','approval_rules','approval_requests','bulk_batches','trucks','driver_invites','bays',
  'auction_events','listings','ownership_doc_templates'
]::regclass[]) t;
select app.rls_tenant('auction_settings');
select app.rls_tenant('credit_accounts');
select app.rls_tenant('statements');
select app.rls_tenant('settlements', 'provider_tenant_id');

-- Customers may read the active ownership fee templates of providers they order from
create policy p_public_read on ownership_doc_templates for select to madar_app using (active);
-- Storage packages are browsable by everyone ordering storage
create policy p_public_read on storage_packages for select to madar_app using (active);
-- Sellers see their own lots
create policy p_seller on listings for select to madar_app
  using (seller_user_id = app.current_user_id() or seller_tenant_id = app.current_tenant());

-- ---------- tenants & users ----------
alter table tenants enable row level security;
create policy p_self on tenants for select to madar_app using (
  id = app.current_tenant()
  or exists (select 1 from memberships m where m.tenant_id = tenants.id and m.user_id = app.current_user_id())
  or (type = 'provider' and status = 'active')                -- provider directory is public (name, city)
);
create policy p_update on tenants for update to madar_app using (id = app.current_tenant()) with check (id = app.current_tenant());

alter table memberships enable row level security;
create policy p_tenant on memberships to madar_app using (tenant_id = app.current_tenant()) with check (tenant_id = app.current_tenant());
create policy p_own on memberships for select to madar_app using (user_id = app.current_user_id());

alter table users enable row level security;
create policy p_self on users to madar_app using (id = app.current_user_id()) with check (id = app.current_user_id());
create policy p_colleagues on users for select to madar_app using (
  exists (select 1 from memberships m where m.user_id = users.id and m.tenant_id = app.current_tenant())
);

alter table platform_staff enable row level security;   -- admin only (no madar_app policy)
alter table roles enable row level security;
create policy p_read on roles for select to madar_app using (tenant_id is null or tenant_id = app.current_tenant());
create policy p_write on roles for all to madar_app using (tenant_id = app.current_tenant()) with check (tenant_id = app.current_tenant());
select app.rls_child('role_permissions', 'roles', 'role_id');

alter table driver_profiles enable row level security;
create policy p_tenant on driver_profiles to madar_app using (tenant_id = app.current_tenant()) with check (tenant_id = app.current_tenant());
create policy p_self on driver_profiles for select to madar_app using (user_id = app.current_user_id());

-- ---------- U: user-owned ----------
alter table devices enable row level security;
create policy p_own on devices to madar_app using (user_id = app.current_user_id()) with check (user_id = app.current_user_id());
alter table sessions enable row level security;
create policy p_own on sessions to madar_app using (user_id = app.current_user_id()) with check (user_id = app.current_user_id());
alter table addresses enable row level security;
create policy p_own on addresses to madar_app using (user_id = app.current_user_id()) with check (user_id = app.current_user_id());
alter table notification_prefs enable row level security;
create policy p_own on notification_prefs to madar_app using (user_id = app.current_user_id()) with check (user_id = app.current_user_id());
alter table notifications enable row level security;
create policy p_own on notifications to madar_app using (user_id = app.current_user_id()) with check (user_id = app.current_user_id());

alter table payment_methods enable row level security;
create policy p_own on payment_methods to madar_app
  using (user_id = app.current_user_id() or tenant_id = app.current_tenant())
  with check (user_id = app.current_user_id() or tenant_id = app.current_tenant());

alter table legal_acceptances enable row level security;
create policy p_own on legal_acceptances to madar_app
  using (user_id = app.current_user_id() or tenant_id = app.current_tenant())
  with check (user_id = app.current_user_id() or tenant_id = app.current_tenant());

-- ---------- files (R2 object metadata) ----------
alter table files enable row level security;
create policy p_owner on files to madar_app
  using (tenant_id = app.current_tenant() or owner_user_id = app.current_user_id())
  with check (tenant_id = app.current_tenant() or owner_user_id = app.current_user_id());
create policy p_via_parent on files for select to madar_app using (
     exists (select 1 from photos p where p.file_id = files.id)
  or exists (select 1 from invoices i where i.pdf_file_id = files.id or i.xml_file_id = files.id)
  or exists (select 1 from handover_certificates h where h.pdf_file_id = files.id)
  or exists (select 1 from claim_evidence e where e.file_id = files.id)
  or exists (select 1 from vehicles v where v.cover_file_id = files.id)
);

-- ---------- vehicles ----------
alter table vehicles enable row level security;
create policy p_owner on vehicles to madar_app
  using (owner_tenant_id = app.current_tenant() or owner_user_id = app.current_user_id()
         or exists (select 1 from provider_customers c where c.id = vehicles.owner_customer_id))
  with check (owner_tenant_id = app.current_tenant() or owner_user_id = app.current_user_id()
         or exists (select 1 from provider_customers c where c.id = vehicles.owner_customer_id));
-- A provider handling an order for the vehicle can read it
create policy p_handler on vehicles for select to madar_app
  using (exists (select 1 from orders o where o.vehicle_id = vehicles.id));
-- Vehicles in published auctions are readable by bidders (through listings_public)
select app.rls_child('vehicle_events', 'vehicles', 'vehicle_id');

-- ---------- P: orders (multi-party) ----------
alter table orders enable row level security;
create policy p_party on orders to madar_app
  using (client_tenant_id = app.current_tenant()
      or provider_tenant_id = app.current_tenant()
      or customer_user_id = app.current_user_id()
      or exists (select 1 from provider_customers c where c.id = orders.provider_customer_id and c.linked_user_id = app.current_user_id()))
  with check (client_tenant_id = app.current_tenant()
      or provider_tenant_id = app.current_tenant()
      or customer_user_id = app.current_user_id());

-- ---------- C: children of orders ----------
select app.rls_child(t, 'orders', 'order_id') from unnest(array[
  'order_status_history','transport_orders','transport_stops','transport_assignments','tracking_points',
  'handovers','handover_certificates','storage_orders','intake_inspections','exit_requests','storage_renewals',
  'ownership_transfers'
]::regclass[]) t;
select app.rls_child('ownership_documents', 'ownership_transfers', 'order_id', 'order_id');

alter table order_offers enable row level security;
create policy p_party on order_offers to madar_app
  using (provider_tenant_id = app.current_tenant() or exists (select 1 from orders o where o.id = order_offers.order_id))
  with check (provider_tenant_id = app.current_tenant() or exists (select 1 from orders o where o.id = order_offers.order_id));

alter table quotes enable row level security;
create policy p_party on quotes to madar_app
  using (requested_by = app.current_user_id() or client_tenant_id = app.current_tenant() or provider_tenant_id = app.current_tenant())
  with check (requested_by = app.current_user_id() or client_tenant_id = app.current_tenant());

alter table photos enable row level security;
create policy p_vehicle on photos to madar_app
  using (exists (select 1 from vehicles v where v.id = photos.vehicle_id))
  with check (exists (select 1 from vehicles v where v.id = photos.vehicle_id));
alter table damage_marks enable row level security;
create policy p_vehicle on damage_marks to madar_app
  using (exists (select 1 from vehicles v where v.id = damage_marks.vehicle_id))
  with check (exists (select 1 from vehicles v where v.id = damage_marks.vehicle_id));

select app.rls_child('bulk_rows', 'bulk_batches', 'batch_id');
select app.rls_child('approval_steps', 'approval_requests', 'request_id');
select app.rls_child('application_documents', 'provider_applications', 'application_id');

-- ---------- assessment ----------
alter table assessment_jobs enable row level security;
create policy p_party on assessment_jobs to madar_app
  using (centre_tenant_id = app.current_tenant() or requested_by_tenant_id = app.current_tenant()
         or exists (select 1 from orders o where o.id = assessment_jobs.trip_order_id))
  with check (centre_tenant_id = app.current_tenant() or exists (select 1 from orders o where o.id = assessment_jobs.trip_order_id));
select app.rls_child('assessment_lines', 'assessment_jobs', 'job_id');

-- ---------- auctions ----------
alter table listing_requests enable row level security;
create policy p_party on listing_requests to madar_app
  using (provider_tenant_id = app.current_tenant() or seller_user_id = app.current_user_id() or seller_tenant_id = app.current_tenant())
  with check (provider_tenant_id = app.current_tenant() or seller_user_id = app.current_user_id() or seller_tenant_id = app.current_tenant());

alter table bidder_profiles enable row level security;
create policy p_own on bidder_profiles to madar_app
  using (user_id = app.current_user_id() or bidder_tenant_id = app.current_tenant())
  with check (user_id = app.current_user_id() or bidder_tenant_id = app.current_tenant());
create policy p_house on bidder_profiles for select to madar_app using (
  exists (select 1 from deposits d where d.bidder_id = bidder_profiles.id and d.auction_tenant_id = app.current_tenant()));

alter table deposits enable row level security;
create policy p_party on deposits to madar_app
  using (auction_tenant_id = app.current_tenant() or exists (select 1 from bidder_profiles b where b.id = deposits.bidder_id and (b.user_id = app.current_user_id() or b.bidder_tenant_id = app.current_tenant())))
  with check (exists (select 1 from bidder_profiles b where b.id = deposits.bidder_id and (b.user_id = app.current_user_id() or b.bidder_tenant_id = app.current_tenant())));

alter table bids enable row level security;
create policy p_house on bids for select to madar_app using (exists (select 1 from listings l where l.id = bids.listing_id and l.tenant_id = app.current_tenant()));
create policy p_own on bids to madar_app
  using (exists (select 1 from bidder_profiles b where b.id = bids.bidder_id and (b.user_id = app.current_user_id() or b.bidder_tenant_id = app.current_tenant())))
  with check (exists (select 1 from bidder_profiles b where b.id = bids.bidder_id and (b.user_id = app.current_user_id() or b.bidder_tenant_id = app.current_tenant())));
select app.rls_child('bid_retractions', 'bids', 'bid_id');
select app.rls_child('bid_flags', 'listings', 'listing_id');

alter table sales enable row level security;
create policy p_party on sales to madar_app
  using (exists (select 1 from listings l where l.id = sales.listing_id)
      or exists (select 1 from bidder_profiles b where b.id = sales.winner_bidder_id and (b.user_id = app.current_user_id() or b.bidder_tenant_id = app.current_tenant())))
  with check (exists (select 1 from listings l where l.id = sales.listing_id and l.tenant_id = app.current_tenant()));

-- Public auction views (owner-executed, so they bypass RLS; reserve is never exposed)
create view auction_events_public as
  select id, tenant_id, title, format, visibility, starts_at, ends_at, status
    from auction_events where status in ('scheduled','live','paused','closed');
create view listings_public as
  select l.id, l.code, l.tenant_id, l.event_id, l.lot_no, l.vehicle_id, l.start_minor, l.increment_minor,
         l.location_kind, l.location_id, l.viewing_hours, l.inspection, l.closes_at, l.current_bid_minor, l.bid_count,
         (l.reserve_minor is not null and coalesce(l.current_bid_minor,0) >= l.reserve_minor) as reserve_met,
         l.status, v.year, v.color, v.odometer_km, v.trim_id, v.cover_file_id
    from listings l join vehicles v on v.id = l.vehicle_id
   where l.status in ('published','live','sold','below_reserve','closed');

-- ---------- money ----------
alter table ledger_accounts enable row level security;
create policy p_own on ledger_accounts for select to madar_app
  using ((owner_type = 'tenant' and tenant_id = app.current_tenant()) or (owner_type = 'user' and user_id = app.current_user_id()));
alter table ledger_entries enable row level security;
create policy p_own on ledger_entries for select to madar_app using (exists (select 1 from ledger_accounts a where a.id = ledger_entries.account_id));
alter table ledger_transactions enable row level security;
create policy p_own on ledger_transactions for select to madar_app using (exists (select 1 from ledger_entries e where e.transaction_id = ledger_transactions.id));
-- Ledger writes happen only in the payments module through madar_worker or a SECURITY DEFINER posting function.

alter table payments enable row level security;
create policy p_party on payments to madar_app
  using (payer_user_id = app.current_user_id() or payer_tenant_id = app.current_tenant() or exists (select 1 from orders o where o.id = payments.order_id))
  with check (payer_user_id = app.current_user_id() or payer_tenant_id = app.current_tenant());
alter table refunds enable row level security;
create policy p_party on refunds for select to madar_app
  using (user_id = app.current_user_id() or exists (select 1 from orders o where o.id = refunds.order_id));

alter table invoices enable row level security;
create policy p_party on invoices for select to madar_app
  using (issuer_tenant_id = app.current_tenant() or buyer_tenant_id = app.current_tenant() or buyer_user_id = app.current_user_id());
select app.rls_child('invoice_lines', 'invoices', 'invoice_id');
select app.rls_child('settlement_lines', 'settlements', 'settlement_id');

-- ---------- claims ----------
alter table claims enable row level security;
create policy p_party on claims to madar_app
  using (claimant_user_id = app.current_user_id() or claimant_tenant_id = app.current_tenant() or provider_tenant_id = app.current_tenant())
  with check (claimant_user_id = app.current_user_id() or claimant_tenant_id = app.current_tenant() or provider_tenant_id = app.current_tenant());
select app.rls_child('claim_evidence', 'claims', 'claim_id');
alter table claim_decisions enable row level security;
create policy p_read on claim_decisions for select to madar_app using (exists (select 1 from claims c where c.id = claim_decisions.claim_id));
create policy p_customer_action on claim_decisions for update to madar_app
  using (exists (select 1 from claims c where c.id = claim_decisions.claim_id and (c.claimant_user_id = app.current_user_id() or c.claimant_tenant_id = app.current_tenant())));

-- ---------- support ----------
alter table tickets enable row level security;
create policy p_party on tickets to madar_app
  using (tenant_id = app.current_tenant() or requester_user_id = app.current_user_id())
  with check (tenant_id = app.current_tenant() or requester_user_id = app.current_user_id());
alter table ticket_messages enable row level security;
create policy p_visible on ticket_messages for select to madar_app
  using (not internal and exists (select 1 from tickets t where t.id = ticket_messages.ticket_id));
create policy p_write on ticket_messages for insert to madar_app
  with check (not internal and exists (select 1 from tickets t where t.id = ticket_messages.ticket_id));
alter table impersonation_sessions enable row level security;
create policy p_subject on impersonation_sessions for select to madar_app
  using (tenant_id = app.current_tenant() or target_user_id = app.current_user_id());

-- Admin/worker-only tables: RLS on, no madar_app policy → invisible to the API's tenant role
alter table quote_requests enable row level security;
alter table gateway_connectors enable row level security;
alter table gateway_route_policies enable row level security;
alter table gateway_webhooks enable row level security;

-- Audit: the API may append (insert) but never read; admins read through madar_admin
alter table audit_events enable row level security;
create policy p_append on audit_events for insert to madar_app with check (true);

-- ---------- S: system tables (API-trusted, no tenant data exposure) ----------
-- otp_challenges, password_resets, idempotency_keys, outbox_events, gateway_call_logs,
-- outbound_messages: no RLS; access only from the identity/gateway/outbox code paths.

-- =====================================================================
-- Grants
-- =====================================================================
grant usage on schema public to madar_app, madar_worker, madar_admin;
grant select, insert, update, delete on all tables in schema public to madar_app, madar_worker, madar_admin;
grant usage, select on all sequences in schema public to madar_app, madar_worker, madar_admin;
grant select on app.issued_codes to madar_admin, madar_worker;
grant execute on all functions in schema app to madar_app, madar_worker, madar_admin;

-- Append-only and admin-only tables: tighten the API role
revoke update, delete on audit_events, vehicle_events, ledger_entries, ledger_transactions, order_status_history, bids from madar_app;
revoke select on audit_events from madar_app;
revoke insert, update, delete on ledger_entries, ledger_transactions from madar_app;
revoke all on quote_requests, gateway_connectors, gateway_route_policies, gateway_webhooks, platform_staff from madar_app;
revoke insert, update, delete on cities, brands, models, trims, plans, features, plan_features, addons, addon_features,
  permissions, platform_fees, platform_settings, legal_documents, notification_templates, auction_platform_rules, locations from madar_app;
-- Reserve price: the API reads it only for the owning auction house (RLS) — never through listings_public.

alter default privileges in schema public grant select, insert, update, delete on tables to madar_app, madar_worker, madar_admin;
