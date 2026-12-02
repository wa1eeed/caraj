-- 0009 — auction watchlist (AppMyAuctions → أتابعها): a buyer follows lots they want to
-- track. A plain user↔listing join, owned by the user (p_own RLS, like devices/addresses).

create table auction_watchlist (
  user_id    uuid not null references users(id) on delete cascade,
  listing_id uuid not null references listings(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, listing_id)
);
create index auction_watchlist_listing on auction_watchlist (listing_id);

alter table auction_watchlist enable row level security;
create policy p_own on auction_watchlist to caraj_app
  using (user_id = app.current_user_id()) with check (user_id = app.current_user_id());

grant select, insert, delete on auction_watchlist to caraj_app, caraj_worker, caraj_admin;
