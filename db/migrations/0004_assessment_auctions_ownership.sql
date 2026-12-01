-- =====================================================================
-- CARAJ · 0004 assessment, auctions, ownership transfer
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
  location_kind      text not null check (location_kind in ('yard','caraj_warehouse')),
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
