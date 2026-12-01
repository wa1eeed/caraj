-- =====================================================================
-- CARAJ · 0006 support, sales leads, notifications, gateway, outbox, audit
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
  perform pg_advisory_xact_lock(hashtext('caraj.audit_chain'));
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
