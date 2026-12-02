-- 0008 — Phase 8 hardening: break the bidder_profiles ↔ deposits RLS recursion.
--
-- The 0007 policies mutually recurse: bidder_profiles.p_house queries deposits (whose
-- p_party policy queries bidder_profiles, whose p_house queries deposits, …). Any read of
-- bidder_profiles — or of sales, whose p_party references the winning bidder's profile —
-- raises «infinite recursion detected in policy for relation "bidder_profiles"».
--
-- Fix: move the cross-table checks into SECURITY DEFINER functions. Running as the
-- (BYPASSRLS) owner, their inner selects skip RLS, so the policies no longer re-enter each
-- other. The visibility semantics are unchanged; app.current_user_id()/current_tenant()
-- still read the caller's per-transaction context.

create or replace function app.bidder_is_mine(p_bidder uuid) returns boolean
language sql stable security definer set search_path = app, public as $$
  select exists (
    select 1 from bidder_profiles b
    where b.id = p_bidder
      and (b.user_id = app.current_user_id() or b.bidder_tenant_id = app.current_tenant())
  );
$$;

create or replace function app.bidder_has_deposit_here(p_bidder uuid) returns boolean
language sql stable security definer set search_path = app, public as $$
  select exists (
    select 1 from deposits d
    where d.bidder_id = p_bidder and d.auction_tenant_id = app.current_tenant()
  );
$$;

grant execute on function app.bidder_is_mine(uuid), app.bidder_has_deposit_here(uuid) to caraj_app;

-- bidder_profiles: the auction house sees the bidders who hold a deposit with it.
drop policy if exists p_house on bidder_profiles;
create policy p_house on bidder_profiles for select to caraj_app
  using (app.bidder_has_deposit_here(id));

-- deposits: the auction house and the bidder (individual or company) see the deposit.
drop policy if exists p_party on deposits;
create policy p_party on deposits to caraj_app
  using (auction_tenant_id = app.current_tenant() or app.bidder_is_mine(bidder_id))
  with check (app.bidder_is_mine(bidder_id));

-- bids: the bidder sees their own bids (the house keeps its separate p_house select policy).
drop policy if exists p_own on bids;
create policy p_own on bids to caraj_app
  using (app.bidder_is_mine(bidder_id))
  with check (app.bidder_is_mine(bidder_id));

-- sales: the listing's auction house and the winning bidder.
drop policy if exists p_party on sales;
create policy p_party on sales to caraj_app
  using (exists (select 1 from listings l where l.id = sales.listing_id)
      or app.bidder_is_mine(sales.winner_bidder_id))
  with check (exists (select 1 from listings l where l.id = sales.listing_id and l.tenant_id = app.current_tenant()));
