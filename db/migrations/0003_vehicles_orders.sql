-- =====================================================================
-- CARAJ · 0003 vehicles, provider customers, pricing, approvals,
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
