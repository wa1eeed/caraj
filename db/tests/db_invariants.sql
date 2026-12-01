-- =====================================================================
-- CARAJ · database invariant tests (run after migrations + seed)
--   psql -v ON_ERROR_STOP=1 -f db/tests/db_invariants.sql
-- Every block raises on failure. CI must run this on each migration change.
-- These complement (not replace) the API-level RLS tests in 14-acceptance.md.
-- =====================================================================
\set QUIET on
create or replace function pg_temp.ok(cond boolean, msg text) returns void language plpgsql as $$
begin
  if not coalesce(cond, false) then raise exception 'FAILED: %', msg; end if;
  raise notice 'ok  %', msg;
end $$;
create or replace function pg_temp.as_ctx(tenant_code text, user_code text) returns void language plpgsql as $$
begin
  perform set_config('app.tenant_id', coalesce((select id::text from ctx_ids where code = tenant_code), ''), false);
  perform set_config('app.user_id',   coalesce((select id::text from ctx_ids where code = user_code), ''), false);
end $$;
-- Resolve ids as the owner before switching roles
create temp table ids as
  select (select id from tenants where code='CO26AB02') co, (select id from tenants where code='PV26AA03') pv3,
         (select id from tenants where code='PV26AB01') pvh, (select id from users where code='US26AB12') abd,
         (select id from vehicles where code='VH26AC19') camry, (select id from orders where code='TR26AK31') tr31;
grant select on ids to caraj_app;
create temp table ctx_ids as select code, id from tenants union all select code, id from users;
grant select on ctx_ids to caraj_app;

-- ---------- 1. IDs ----------
select pg_temp.ok(app.format_code('TR', 26, 0) = 'TR26AA01', 'first code is TR26AA01');
select pg_temp.ok(app.format_code('TR', 26, 1604) = 'TR26AS21', 'mapping matches AdminBilling (n=1604 → TR26AS21)');
select pg_temp.ok(app.format_code('TR', 26, 57023) = 'TR26ZZ99', 'last 2-digit code is TR26ZZ99');
select pg_temp.ok(app.format_code('TR', 26, 57024) = 'TR26AA100', 'overflow switches to 3 digits');
select pg_temp.ok(app.next_code('CL') not in (select code from claims), 'next_code skips codes inserted explicitly');
do $$ begin
  begin insert into vehicles (code, owner_user_id, year) values ('VH26IO01', (select abd from ids), 2020);
        raise exception 'FAILED: I/O letters accepted';
  exception when others then if sqlerrm like 'FAILED%' then raise; end if; raise notice 'ok  codes with I or O are rejected'; end;
  begin update vehicles set code = 'VH26AA77' where code = 'VH26AC19'; raise exception 'FAILED: code changed';
  exception when others then if sqlerrm like 'FAILED%' then raise; end if; raise notice 'ok  codes are immutable'; end;
  begin insert into tickets (code, category, subject) values ('TR26AM18', 'other', 'dup'); raise exception 'FAILED: duplicate code across tables';
  exception when others then if sqlerrm like 'FAILED%' then raise; end if; raise notice 'ok  a code is unique across all tables'; end;
end $$;

-- ---------- 2. Money invariants ----------
select pg_temp.ok((select balance_minor from wallet_balances where user_id = (select abd from ids)) = 35000, 'wallet of US26AB12 = 350.00 (wf-22)');
select pg_temp.ok((select used_minor from credit_usage where tenant_id = (select co from ids)) = 3842000, 'company credit used = 38,420 (ClientAccount)');
select pg_temp.ok((select net_minor from settlements where code = 'SE26AW47') = 9547500, 'settlement 98,400 − 1,725 − 1,200 = 95,475 (wf-17)');
select pg_temp.ok((select total_minor from invoices where code = 'IN26PF31') = 334650, 'platform-fee invoice 2,910 + VAT = 3,346.50');
select pg_temp.ok((select closing_minor from statements where ref = 'STM-CO26AB02-2611') = 3842000, 'statement closes at 38,420 (wf-28)');
do $$
declare tx uuid;
begin
  begin
    insert into ledger_transactions (kind) values ('test.unbalanced') returning id into tx;
    insert into ledger_entries (transaction_id, account_id, debit_minor) values (tx, (select id from ledger_accounts where owner_type='platform' and kind='escrow'), 100);
    set constraints all immediate;
    raise exception 'FAILED: unbalanced ledger transaction accepted';
  exception when others then if sqlerrm like 'FAILED%' then raise; end if; raise notice 'ok  unbalanced ledger transactions are rejected'; end;
  begin update ledger_entries set debit_minor = debit_minor + 1 where id = (select min(id) from ledger_entries);
        raise exception 'FAILED: ledger entry updated';
  exception when others then if sqlerrm like 'FAILED%' then raise; end if; raise notice 'ok  ledger entries are immutable'; end;
end $$;

-- ---------- 3. Audit chain ----------
select pg_temp.ok(app.audit_verify() is null, 'audit hash chain verifies');
do $$ begin
  begin update audit_events set reason = 'x' where seq = 1; raise exception 'FAILED: audit updated';
  exception when others then if sqlerrm like 'FAILED%' then raise; end if; raise notice 'ok  audit_events are append-only'; end;
end $$;

-- ---------- 4. Business guards ----------
do $$ begin
  begin
    insert into impersonation_sessions (ref, admin_user_id, tenant_id, ticket_id, reason, started_at, expires_at)
    values ('IMP-TEST', (select id from users where code='US26AA01'), (select id from tenants where code='CO26AB02'),
            (select id from tickets where code='SP26AC62'), 'test', now(), now() + interval '45 minutes');
    raise exception 'FAILED: impersonation longer than 30 minutes';
  exception when others then if sqlerrm like 'FAILED%' then raise; end if; raise notice 'ok  impersonation is capped at 30 minutes'; end;
  begin
    insert into claims (order_id, claimant_tenant_id, provider_tenant_id, type, description, requested_minor, deadline_at, opened_at)
    values ((select id from orders where code='TR26AK31'), (select id from tenants where code='CO26AB02'), (select id from tenants where code='PV26AA03'),
            'damage', 'late claim', 1000, now(), '2026-11-20');
    raise exception 'FAILED: claim accepted after 48h';
  exception when others then if sqlerrm like 'FAILED%' then raise; end if; raise notice 'ok  claims after 48h are rejected'; end;
  insert into claim_decisions (claim_id, level, decided_by, outcome, amount_minor, reasoning)
  values ((select id from claims where code='CL26AA03'), 1, (select id from users where code='US26AA01'), 'split', 60000, 'test');
  begin
    insert into claim_decisions (claim_id, level, decided_by, outcome, amount_minor, reasoning)
    values ((select id from claims where code='CL26AA03'), 2, (select id from users where code='US26AA01'), 'uphold', 60000, 'test');
    raise exception 'FAILED: same reviewer decided the appeal';
  exception when others then if sqlerrm like 'FAILED%' then raise; end if; raise notice 'ok  appeal needs a different reviewer'; end;
  delete from claim_decisions where reasoning = 'test';
end $$;

-- ---------- 5. Row-level security (as the API role) ----------
set role caraj_app;

-- ناقلات الحجاز (PV26AB01)
select pg_temp.as_ctx('PV26AB01', 'US26AF20');
select pg_temp.ok((select count(*) from orders where code = 'TR26AK31') = 0, 'provider B cannot read provider A''s order');
select pg_temp.ok((select count(*) from orders where code in ('TR26AM02','TR26AM05')) = 2, 'provider sees its own orders');
select pg_temp.ok((select count(*) from transport_stops s join orders o on o.id = s.order_id where o.code = 'TR26AK31') = 0, 'child rows inherit order visibility');
select pg_temp.ok((select count(*) from invoices) = 0, 'provider without invoices sees none');
select pg_temp.ok((select count(*) from vehicles where code = 'VH26AC19') = 0, 'cannot read another customer''s vehicle');
do $$ begin
  begin
    insert into orders (code, service, customer_kind, client_tenant_id, provider_tenant_id, vehicle_id)
    values ('TR26ZZ01', 'transport', 'company', (select co from ids), (select pv3 from ids), (select camry from ids));
    raise exception 'FAILED: wrote an order for other tenants';
  exception when others then if sqlerrm like 'FAILED%' then raise; end if; raise notice 'ok  cannot create orders for other tenants'; end;
end $$;

-- شركة الأفق (CO26AB02)
select pg_temp.as_ctx('CO26AB02', 'US26AA02');
select pg_temp.ok((select count(*) from orders) = 5, 'company sees exactly its 5 orders');
select pg_temp.ok((select count(*) from invoices where code = 'IN26AC31') = 1 and (select count(*) from invoices where code = 'IN26PF31') = 0, 'company sees its invoice, not the provider fee invoice');
select pg_temp.ok((select count(*) from claims) = 2, 'company sees its claims (CL26AA03, CL26AA06)');
select pg_temp.ok((select count(*) from cost_centres) = 4, 'cost centres are tenant-scoped');
select pg_temp.ok((select count(*) from ticket_messages m join tickets t on t.id = m.ticket_id where t.code = 'SP26AC62') = 2, 'internal ticket notes are hidden from the customer');
select pg_temp.ok((select count(*) from impersonation_sessions) = 1, 'tenant can see impersonation sessions on its account');
select pg_temp.ok((select count(*) from listings where code = 'AU26AB14') = 1, 'seller company sees its consigned lot');

-- عبدالله (individual, no tenant)
select pg_temp.as_ctx(null, 'US26AB12');
select pg_temp.ok((select count(*) from orders) = 6, 'individual sees exactly his 6 orders');
select pg_temp.ok((select count(*) from vehicles where owner_user_id = (select abd from ids)) = 3, 'individual sees his 3 cars');
select pg_temp.ok((select count(*) from listings where code = 'AU26AB14') = 0, 'bidders cannot read lots (reserve) directly');
select pg_temp.ok((select count(*) from listings_public where code = 'AU26AB14') = 1, 'bidders read lots through listings_public');
select pg_temp.ok(not exists (select 1 from information_schema.columns where table_name = 'listings_public' and column_name = 'reserve_minor'), 'listings_public never exposes reserve_minor');
select pg_temp.ok((select balance_minor from wallet_balances) = 35000, 'individual reads his own wallet balance');
select pg_temp.ok((select count(*) from payment_methods) = 3, 'saved cards are user-scoped');
select pg_temp.ok((select count(*) from users) = 1, 'individual cannot list other users');
do $$ begin
  begin perform count(*) from audit_events; raise exception 'FAILED: API role read audit_events';
  exception when insufficient_privilege then raise notice 'ok  API role cannot read the audit log'; end;
  begin perform count(*) from quote_requests; raise exception 'FAILED: API role read quote_requests';
  exception when insufficient_privilege then raise notice 'ok  sales leads are admin-only'; end;
end $$;

reset role;
select set_config('app.tenant_id', '', false), set_config('app.user_id', '', false);
\echo 'ALL DATABASE INVARIANT TESTS PASSED'
