# 01 — Architecture

## Shape

A **modular monolith** API (NestJS) plus separate clients:
- the web app (Next.js) serves every portal and the marketing site;
- two Expo apps (customer, driver).

The modules below are bounded contexts with their own folders, services and tables. They talk through **domain events** (in-process event bus, persisted to an outbox table and relayed via BullMQ). They never reach into each other's tables.

```
apps/
  web/                 Next.js — marketing, auth, admin, client, provider, assessment portals
  api/                 NestJS — REST /api/v1 + WebSocket
  mobile-customer/     Expo — individuals
  mobile-driver/       Expo — drivers
packages/
  ui/                  tokens, primitives, Plate, states, layout (Sidebar, Topbar, AppNav)
  domain/              types, state machines, ids, money, vat
  i18n/                ar.json (verbatim copy from design)
  entitlements/        can()/limit() client + React hook
  gateway-client/      typed client for the gateway module
  db/                  Drizzle schema pulled from db/migrations (see 16-database.md)
  emails/              React Email templates (EmailTemplates.dc.html) sent via Resend
  config/ eslint/ tsconfig/
```

### API modules

| Module | Owns |
|---|---|
| `identity` | users, sessions, OTP login, password login/recovery, MFA, devices |
| `tenancy` | tenants (CO/PV), memberships, roles, permissions, teams, **RLS context** |
| `onboarding` | provider registration, documents, verification, e-contract |
| `entitlements` | features, plans, add-ons, overrides, usage counters |
| `gateway` | all third-party calls, webhooks, retries, idempotency, logs |
| `catalog` | brands → models → trims, body types, fuel, transmission; cities; approved locations |
| `vehicles` | vehicles, plates, VIN, ownership link, `vehicle_event` timeline, photos |
| `pricing` | provider price lists (transport city→city by vehicle class; storage by body type, day/month, VAT flag), quotes |
| `transport` | transport orders, stops, offers, assignment, driver tasks, tracking, handover |
| `storage` | warehouses, bays, packages, storage orders, intake inspections, exits, monthly billing |
| `assessment` | assessment jobs, estimates, line items, handover back |
| `auctions` | listing requests (AR), listings (AU), events, bidders, deposits, bids, results, after-sale |
| `ownership` | transfer requests (OT), required document sets, steps |
| `orders` | the cross-service order shell (id, customer, provider, status, money) used by lists, search and finance |
| `payments` | checkout, wallet, escrow ledger, refunds, provider payouts, credit accounts, statements |
| `invoicing` | invoices (IN), credit notes, ZATCA e-invoicing |
| `claims` | claims (CL), evidence, decisions, deductions |
| `notifications` | templates, preferences, dispatch (in-app, SMS, email, push), notification centre |
| `reports` | client reports, admin KPIs |
| `audit` | `audit_event` append-only log |

## Multi-tenancy

- Every tenant-scoped table has `tenant_id uuid not null`.
- RLS policy: `tenant_id = current_setting('app.tenant_id')::uuid`.
- Cross-tenant relations, such as an order between client CO and provider PV, live in tables with **both** ids. Their policy allows either party:
  `client_tenant_id = ctx OR provider_tenant_id = ctx`.
- Individuals have `customer_user_id` instead of a client tenant.
- The platform admin connects with a role that has `BYPASSRLS`, but **only** through admin endpoints that write audit events.
- The API sets the tenant context in a transaction-scoped setting at the start of every request. Use a Nest interceptor plus a Prisma/Drizzle transaction wrapper.
- Tests must include "tenant A cannot read tenant B" for every resource.

## Realtime

WebSocket namespaces:
- `/tracking`: driver location every 10s while on a task. Subscribe per order or per provider.
- `/auctions`: bids, countdown, outbid notices.

Authorise on connect with the same session plus tenant checks.

## Files

- Stored on **Cloudflare R2** through the gateway's `FilesAdapter` (`07-integrations-gateway.md` → «Files on R2»).
- Upload via pre-signed PUT URLs. Files are scanned, then attached.
- Photo records carry `angle` (front, back, left, right, odometer, fuel, interior, damage-zone), `stage` (pickup, delivery, intake, exit, assessment) and `taken_at`/`geo`.
- These are what the claims comparison screen pairs up.

## Background jobs (BullMQ)

| Job | Purpose |
|---|---|
| `offer.expire` | A provider must respond to an incoming order within 15 min (configurable). On expiry, re-offer or flag. |
| `otp.expire` | Login OTP lasts 5 min; handover OTP lasts until the task closes, regenerable. |
| `auction.close` | Closes the event, picks the winner, starts the 48h payment window. |
| `settlement.weekly` | Sunday: compute provider payouts (net of fees, claims) → admin approval → payout via the gateway. |
| `storage.bill.monthly` | Monthly storage invoices for company clients. |
| `einvoice.report` | ZATCA reporting with retry. |
| `notifications.dispatch` | Fan-out per channel with preferences. |
| `gateway.retry` | Queued vendor calls (SMS, email, ZATCA). |

## Security baseline

- Sessions: httpOnly secure cookies (web); rotating refresh tokens (mobile).
- MFA via SMS OTP (Authentica). Mandatory for owners and finance roles.
- Rate limits on auth, OTP and public endpoints.
- Brute-force lockout: 5 failed OTPs → 15 min (as shown in `AuthRecovery`).
- PII encrypted at rest (national id, IBAN). Masked in UI, as the design shows (`05• ••• 7731`, `•••• 4410`).
- PDPL: data residency in KSA; consent capture at signup (`AppSignup` checkbox); data export and delete flows for individuals.
