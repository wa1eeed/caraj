-- =====================================================================
-- CARAJ · 0007 row-level security, public views, grants
--
-- Model (01-architecture.md → Multi-tenancy):
--   * The API connects as caraj_app and sets app.tenant_id / app.user_id
--     per request (SET LOCAL). RLS is enforced for caraj_app.
--   * caraj_admin (platform endpoints) and caraj_worker (jobs) bypass RLS.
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
  execute format('create policy p_tenant on %s to caraj_app using (%I = app.current_tenant()) with check (%I = app.current_tenant())', p_table, p_col, p_col);
end $$;

create or replace function app.rls_child(p_table regclass, p_parent text, p_fk text, p_parent_pk text default 'id') returns void
language plpgsql as $$
begin
  execute format('alter table %s enable row level security', p_table);
  execute format('create policy p_parent on %s to caraj_app using (exists (select 1 from %I x where x.%I = %s.%I)) with check (exists (select 1 from %I x where x.%I = %s.%I))',
                 p_table, p_parent, p_parent_pk, p_table, p_fk, p_parent, p_parent_pk, p_table, p_fk);
end $$;

create or replace function app.rls_reference(p_table regclass) returns void
language plpgsql as $$
begin
  execute format('alter table %s enable row level security', p_table);
  execute format('create policy p_read on %s for select to caraj_app using (true)', p_table);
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
create policy p_public_read on ownership_doc_templates for select to caraj_app using (active);
-- Storage packages are browsable by everyone ordering storage
create policy p_public_read on storage_packages for select to caraj_app using (active);
-- Sellers see their own lots
create policy p_seller on listings for select to caraj_app
  using (seller_user_id = app.current_user_id() or seller_tenant_id = app.current_tenant());

-- ---------- tenants & users ----------
alter table tenants enable row level security;
create policy p_self on tenants for select to caraj_app using (
  id = app.current_tenant()
  or exists (select 1 from memberships m where m.tenant_id = tenants.id and m.user_id = app.current_user_id())
  or (type = 'provider' and status = 'active')                -- provider directory is public (name, city)
);
create policy p_update on tenants for update to caraj_app using (id = app.current_tenant()) with check (id = app.current_tenant());

alter table memberships enable row level security;
create policy p_tenant on memberships to caraj_app using (tenant_id = app.current_tenant()) with check (tenant_id = app.current_tenant());
create policy p_own on memberships for select to caraj_app using (user_id = app.current_user_id());

alter table users enable row level security;
create policy p_self on users to caraj_app using (id = app.current_user_id()) with check (id = app.current_user_id());
create policy p_colleagues on users for select to caraj_app using (
  exists (select 1 from memberships m where m.user_id = users.id and m.tenant_id = app.current_tenant())
);

alter table platform_staff enable row level security;   -- admin only (no caraj_app policy)
alter table roles enable row level security;
create policy p_read on roles for select to caraj_app using (tenant_id is null or tenant_id = app.current_tenant());
create policy p_write on roles for all to caraj_app using (tenant_id = app.current_tenant()) with check (tenant_id = app.current_tenant());
select app.rls_child('role_permissions', 'roles', 'role_id');

alter table driver_profiles enable row level security;
create policy p_tenant on driver_profiles to caraj_app using (tenant_id = app.current_tenant()) with check (tenant_id = app.current_tenant());
create policy p_self on driver_profiles for select to caraj_app using (user_id = app.current_user_id());

-- ---------- U: user-owned ----------
alter table devices enable row level security;
create policy p_own on devices to caraj_app using (user_id = app.current_user_id()) with check (user_id = app.current_user_id());
alter table sessions enable row level security;
create policy p_own on sessions to caraj_app using (user_id = app.current_user_id()) with check (user_id = app.current_user_id());
alter table addresses enable row level security;
create policy p_own on addresses to caraj_app using (user_id = app.current_user_id()) with check (user_id = app.current_user_id());
alter table notification_prefs enable row level security;
create policy p_own on notification_prefs to caraj_app using (user_id = app.current_user_id()) with check (user_id = app.current_user_id());
alter table notifications enable row level security;
create policy p_own on notifications to caraj_app using (user_id = app.current_user_id()) with check (user_id = app.current_user_id());

alter table payment_methods enable row level security;
create policy p_own on payment_methods to caraj_app
  using (user_id = app.current_user_id() or tenant_id = app.current_tenant())
  with check (user_id = app.current_user_id() or tenant_id = app.current_tenant());

alter table legal_acceptances enable row level security;
create policy p_own on legal_acceptances to caraj_app
  using (user_id = app.current_user_id() or tenant_id = app.current_tenant())
  with check (user_id = app.current_user_id() or tenant_id = app.current_tenant());

-- ---------- files (R2 object metadata) ----------
alter table files enable row level security;
create policy p_owner on files to caraj_app
  using (tenant_id = app.current_tenant() or owner_user_id = app.current_user_id())
  with check (tenant_id = app.current_tenant() or owner_user_id = app.current_user_id());
create policy p_via_parent on files for select to caraj_app using (
     exists (select 1 from photos p where p.file_id = files.id)
  or exists (select 1 from invoices i where i.pdf_file_id = files.id or i.xml_file_id = files.id)
  or exists (select 1 from handover_certificates h where h.pdf_file_id = files.id)
  or exists (select 1 from claim_evidence e where e.file_id = files.id)
  or exists (select 1 from vehicles v where v.cover_file_id = files.id)
);

-- ---------- vehicles ----------
alter table vehicles enable row level security;
create policy p_owner on vehicles to caraj_app
  using (owner_tenant_id = app.current_tenant() or owner_user_id = app.current_user_id()
         or exists (select 1 from provider_customers c where c.id = vehicles.owner_customer_id))
  with check (owner_tenant_id = app.current_tenant() or owner_user_id = app.current_user_id()
         or exists (select 1 from provider_customers c where c.id = vehicles.owner_customer_id));
-- A provider handling an order for the vehicle can read it
create policy p_handler on vehicles for select to caraj_app
  using (exists (select 1 from orders o where o.vehicle_id = vehicles.id));
-- Vehicles in published auctions are readable by bidders (through listings_public)
select app.rls_child('vehicle_events', 'vehicles', 'vehicle_id');

-- ---------- P: orders (multi-party) ----------
alter table orders enable row level security;
create policy p_party on orders to caraj_app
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
create policy p_party on order_offers to caraj_app
  using (provider_tenant_id = app.current_tenant() or exists (select 1 from orders o where o.id = order_offers.order_id))
  with check (provider_tenant_id = app.current_tenant() or exists (select 1 from orders o where o.id = order_offers.order_id));

alter table quotes enable row level security;
create policy p_party on quotes to caraj_app
  using (requested_by = app.current_user_id() or client_tenant_id = app.current_tenant() or provider_tenant_id = app.current_tenant())
  with check (requested_by = app.current_user_id() or client_tenant_id = app.current_tenant());

alter table photos enable row level security;
create policy p_vehicle on photos to caraj_app
  using (exists (select 1 from vehicles v where v.id = photos.vehicle_id))
  with check (exists (select 1 from vehicles v where v.id = photos.vehicle_id));
alter table damage_marks enable row level security;
create policy p_vehicle on damage_marks to caraj_app
  using (exists (select 1 from vehicles v where v.id = damage_marks.vehicle_id))
  with check (exists (select 1 from vehicles v where v.id = damage_marks.vehicle_id));

select app.rls_child('bulk_rows', 'bulk_batches', 'batch_id');
select app.rls_child('approval_steps', 'approval_requests', 'request_id');
select app.rls_child('application_documents', 'provider_applications', 'application_id');

-- ---------- assessment ----------
alter table assessment_jobs enable row level security;
create policy p_party on assessment_jobs to caraj_app
  using (centre_tenant_id = app.current_tenant() or requested_by_tenant_id = app.current_tenant()
         or exists (select 1 from orders o where o.id = assessment_jobs.trip_order_id))
  with check (centre_tenant_id = app.current_tenant() or exists (select 1 from orders o where o.id = assessment_jobs.trip_order_id));
select app.rls_child('assessment_lines', 'assessment_jobs', 'job_id');

-- ---------- auctions ----------
alter table listing_requests enable row level security;
create policy p_party on listing_requests to caraj_app
  using (provider_tenant_id = app.current_tenant() or seller_user_id = app.current_user_id() or seller_tenant_id = app.current_tenant())
  with check (provider_tenant_id = app.current_tenant() or seller_user_id = app.current_user_id() or seller_tenant_id = app.current_tenant());

alter table bidder_profiles enable row level security;
create policy p_own on bidder_profiles to caraj_app
  using (user_id = app.current_user_id() or bidder_tenant_id = app.current_tenant())
  with check (user_id = app.current_user_id() or bidder_tenant_id = app.current_tenant());
create policy p_house on bidder_profiles for select to caraj_app using (
  exists (select 1 from deposits d where d.bidder_id = bidder_profiles.id and d.auction_tenant_id = app.current_tenant()));

alter table deposits enable row level security;
create policy p_party on deposits to caraj_app
  using (auction_tenant_id = app.current_tenant() or exists (select 1 from bidder_profiles b where b.id = deposits.bidder_id and (b.user_id = app.current_user_id() or b.bidder_tenant_id = app.current_tenant())))
  with check (exists (select 1 from bidder_profiles b where b.id = deposits.bidder_id and (b.user_id = app.current_user_id() or b.bidder_tenant_id = app.current_tenant())));

alter table bids enable row level security;
create policy p_house on bids for select to caraj_app using (exists (select 1 from listings l where l.id = bids.listing_id and l.tenant_id = app.current_tenant()));
create policy p_own on bids to caraj_app
  using (exists (select 1 from bidder_profiles b where b.id = bids.bidder_id and (b.user_id = app.current_user_id() or b.bidder_tenant_id = app.current_tenant())))
  with check (exists (select 1 from bidder_profiles b where b.id = bids.bidder_id and (b.user_id = app.current_user_id() or b.bidder_tenant_id = app.current_tenant())));
select app.rls_child('bid_retractions', 'bids', 'bid_id');
select app.rls_child('bid_flags', 'listings', 'listing_id');

alter table sales enable row level security;
create policy p_party on sales to caraj_app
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
create policy p_own on ledger_accounts for select to caraj_app
  using ((owner_type = 'tenant' and tenant_id = app.current_tenant()) or (owner_type = 'user' and user_id = app.current_user_id()));
alter table ledger_entries enable row level security;
create policy p_own on ledger_entries for select to caraj_app using (exists (select 1 from ledger_accounts a where a.id = ledger_entries.account_id));
alter table ledger_transactions enable row level security;
create policy p_own on ledger_transactions for select to caraj_app using (exists (select 1 from ledger_entries e where e.transaction_id = ledger_transactions.id));
-- Ledger writes happen only in the payments module through caraj_worker or a SECURITY DEFINER posting function.

alter table payments enable row level security;
create policy p_party on payments to caraj_app
  using (payer_user_id = app.current_user_id() or payer_tenant_id = app.current_tenant() or exists (select 1 from orders o where o.id = payments.order_id))
  with check (payer_user_id = app.current_user_id() or payer_tenant_id = app.current_tenant());
alter table refunds enable row level security;
create policy p_party on refunds for select to caraj_app
  using (user_id = app.current_user_id() or exists (select 1 from orders o where o.id = refunds.order_id));

alter table invoices enable row level security;
create policy p_party on invoices for select to caraj_app
  using (issuer_tenant_id = app.current_tenant() or buyer_tenant_id = app.current_tenant() or buyer_user_id = app.current_user_id());
select app.rls_child('invoice_lines', 'invoices', 'invoice_id');
select app.rls_child('settlement_lines', 'settlements', 'settlement_id');

-- ---------- claims ----------
alter table claims enable row level security;
create policy p_party on claims to caraj_app
  using (claimant_user_id = app.current_user_id() or claimant_tenant_id = app.current_tenant() or provider_tenant_id = app.current_tenant())
  with check (claimant_user_id = app.current_user_id() or claimant_tenant_id = app.current_tenant() or provider_tenant_id = app.current_tenant());
select app.rls_child('claim_evidence', 'claims', 'claim_id');
alter table claim_decisions enable row level security;
create policy p_read on claim_decisions for select to caraj_app using (exists (select 1 from claims c where c.id = claim_decisions.claim_id));
create policy p_customer_action on claim_decisions for update to caraj_app
  using (exists (select 1 from claims c where c.id = claim_decisions.claim_id and (c.claimant_user_id = app.current_user_id() or c.claimant_tenant_id = app.current_tenant())));

-- ---------- support ----------
alter table tickets enable row level security;
create policy p_party on tickets to caraj_app
  using (tenant_id = app.current_tenant() or requester_user_id = app.current_user_id())
  with check (tenant_id = app.current_tenant() or requester_user_id = app.current_user_id());
alter table ticket_messages enable row level security;
create policy p_visible on ticket_messages for select to caraj_app
  using (not internal and exists (select 1 from tickets t where t.id = ticket_messages.ticket_id));
create policy p_write on ticket_messages for insert to caraj_app
  with check (not internal and exists (select 1 from tickets t where t.id = ticket_messages.ticket_id));
alter table impersonation_sessions enable row level security;
create policy p_subject on impersonation_sessions for select to caraj_app
  using (tenant_id = app.current_tenant() or target_user_id = app.current_user_id());

-- Admin/worker-only tables: RLS on, no caraj_app policy → invisible to the API's tenant role
alter table quote_requests enable row level security;
alter table gateway_connectors enable row level security;
alter table gateway_route_policies enable row level security;
alter table gateway_webhooks enable row level security;

-- Audit: the API may append (insert) but never read; admins read through caraj_admin
alter table audit_events enable row level security;
create policy p_append on audit_events for insert to caraj_app with check (true);

-- ---------- S: system tables (API-trusted, no tenant data exposure) ----------
-- otp_challenges, password_resets, idempotency_keys, outbox_events, gateway_call_logs,
-- outbound_messages: no RLS; access only from the identity/gateway/outbox code paths.

-- =====================================================================
-- Grants
-- =====================================================================
grant usage on schema public to caraj_app, caraj_worker, caraj_admin;
grant select, insert, update, delete on all tables in schema public to caraj_app, caraj_worker, caraj_admin;
grant usage, select on all sequences in schema public to caraj_app, caraj_worker, caraj_admin;
grant select on app.issued_codes to caraj_admin, caraj_worker;
grant execute on all functions in schema app to caraj_app, caraj_worker, caraj_admin;

-- Append-only and admin-only tables: tighten the API role
revoke update, delete on audit_events, vehicle_events, ledger_entries, ledger_transactions, order_status_history, bids from caraj_app;
revoke select on audit_events from caraj_app;
revoke insert, update, delete on ledger_entries, ledger_transactions from caraj_app;
revoke all on quote_requests, gateway_connectors, gateway_route_policies, gateway_webhooks, platform_staff from caraj_app;
revoke insert, update, delete on cities, brands, models, trims, plans, features, plan_features, addons, addon_features,
  permissions, platform_fees, platform_settings, legal_documents, notification_templates, auction_platform_rules, locations from caraj_app;
-- Reserve price: the API reads it only for the owning auction house (RLS) — never through listings_public.

alter default privileges in schema public grant select, insert, update, delete on tables to caraj_app, caraj_worker, caraj_admin;
