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
