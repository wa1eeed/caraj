-- =====================================================================
-- CARAJ · 0002 identity, tenancy, catalog, files, entitlements, onboarding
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

-- ---------------- Platform identity (CARAJ as invoice issuer) ---------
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
  bucket         text not null check (bucket in ('caraj-private','caraj-public','caraj-documents')),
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
