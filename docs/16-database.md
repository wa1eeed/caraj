# 16 — Database design (PostgreSQL 16)

The database is **designed, written and tested**. Claude Code does not redesign it. It builds the API on top of it and changes it only through new migrations.

## Files

| Path | What it is |
|---|---|
| `db/migrations/0001…0007_*.sql` | **Source of truth.** Ordered migrations: foundation, identity and catalog, vehicles and orders, auctions and ownership, money and claims, support/notifications/gateway/audit, RLS and grants. |
| `db/schema.sql` | Generated concatenation of the migrations (for reading). |
| `db/seed.sql` | Canonical demo data from `docs/15-demo-data.md`. All codes, amounts and names match the design files. |
| `db/tests/db_invariants.sql` | 43 database-level tests: ID format, money invariants, audit chain, business guards, RLS isolation per role. |
| `db/TABLES.md` | Generated catalogue: every table, column, type, default, FK and RLS policy count (114 tables, 287 FKs). |
| `db/ERD.md` | Generated Mermaid ER diagrams per domain. |
| `db/tools/rebuild.sh` | Drop → migrate → seed → test → regenerate the catalogue. |
| `db/tools/catalogue.py` | Regenerates `TABLES.md` and `ERD.md`. |

Run locally:

```bash
PGHOST=localhost PGUSER=postgres db/tools/rebuild.sh madar
# … ALL DATABASE INVARIANT TESTS PASSED
```

All of it was executed against PostgreSQL 16.15 before delivery: migrations, seed and the 43 tests pass with no errors.

## How the API uses it

- **ORM:** Drizzle. Generate the TypeScript schema from the database (`drizzle-kit pull`) after running the migrations, then commit it to `packages/db`. New changes are written as new SQL migration files (`0008_…sql`); never edit an applied migration.
- **Extensions:** `pgcrypto` (UUIDs, digests, encryption), `citext` (emails), `btree_gist`. PostGIS is **not** required: coordinates are `lat`/`lng` doubles and every distance comes from OSRM through the gateway.
- **Money:** `bigint` halalas in every `*_minor` column. VAT basis points in `vat_rate_bp` (1500). Never use floats.
- **Time:** `timestamptz` everywhere; display in `Asia/Riyadh`. Code years (`YY`) are computed in Riyadh time.
- **Naming:** plural `snake_case` tables; `code` for human IDs; `*_id` FKs; `*_at` timestamps; `*_minor` money; `*_bp` basis points; `*_enc` encrypted bytes with a `*_last4` display column.

### Roles

| Role | Used by | RLS |
|---|---|---|
| `madar_owner` (migration owner) | migrations only | owner |
| `madar_app` | every API request | **enforced** |
| `madar_admin` | platform-admin endpoints (`/admin/*`) | bypass; every write must also insert `audit_events` |
| `madar_worker` | BullMQ jobs (settlement, billing, outbox relay, notifications, ZATCA) | bypass; job code never takes tenant ids from user input |

### Request context (every request, inside one transaction)

```sql
select set_config('app.tenant_id', :activeTenantId or '', true);
select set_config('app.user_id',   :userId, true);
```

A Nest interceptor opens the transaction, sets the context, and runs the handler with a Drizzle transaction object. Never run a tenant query outside that wrapper. WebSocket handlers do the same per message.

### RLS policy families (`0007_rls_grants.sql`)

| Family | Rule | Examples |
|---|---|---|
| Tenant-owned | `tenant_id = app.current_tenant()` | branches, cost_centres, trucks, bays, auction_events, settlements |
| Multi-party | client tenant **or** provider tenant **or** customer user | `orders` |
| Child | visible if the parent row is visible (`EXISTS` on the parent; the parent's RLS applies) | transport_stops, storage_orders, handovers, invoice_lines, claim_evidence |
| User-owned | `user_id = app.current_user_id()` | addresses, payment_methods, notifications, sessions |
| Reference | readable by everyone, written by admin | cities, catalog, plans, features, platform_fees, locations |
| Admin-only | RLS on, no `madar_app` policy | quote_requests, gateway_connectors, platform_staff |
| Append-only | triggers block UPDATE/DELETE; API may insert | audit_events (no read), vehicle_events, ledger_* (API reads only) |

Bidders never read `listings` directly. They read `listings_public` and `auction_events_public`, which exclude `reserve_minor` and expose only `reserve_met`.

## Human IDs (CLAUDE.md §5)

- `app.next_code('TR')` returns the next code: `PREFIX + YY + L1 L2 + NN`. It uses the same mapping as `AdminBilling` (n=1604 → `TR26AS21`) and moves to 3 digits after 57,024 per prefix per year.
- Tables with codes get two triggers (`app.attach_code`):
  - every code, generated or explicit, is registered in `app.issued_codes`, so it is unique across all tables and never reused;
  - codes are immutable.
- `orders.code` is assigned from `service` (TR/ST/AU/OT; assessment trips use TR). An auction sale's order shell reuses its lot code (`AU26AA95`).
- Prefixes in use: TR, ST, AU, AR, OT, IN, US, PV, CO, VH, CL, HC, SE, SP, QT.

## Domain map → tables → screens

| Domain | Main tables | Screens |
|---|---|---|
| Identity, tenancy | tenants, users, memberships, roles, role_permissions, platform_staff, sessions, devices, otp_challenges, password_resets, api_keys, branches | Login, AppSignup, AuthRecovery, Team, AccountSettings, AdminTenants |
| Onboarding, legal | provider_applications, application_documents, legal_documents, legal_acceptances | Register, RegisterStatus, AdminProviderReview, LegalPages |
| Entitlements | plans, features, plan_features, addons, addon_features, tenant_addons, tenant_overrides, module_activations, module_activation_requests, usage_counters | AdminEntitlements, ProviderServices, AuctionActivation, Sidebar |
| Catalog, places | cities, brands, models, trims, locations | AdminCatalog, AdminLocations |
| Files (R2) | files | every upload and PDF |
| Vehicles | vehicles, vehicle_events, photos, damage_marks | ClientVehicles, ClientVehicleNew, AppGarage, AppCarFile |
| Customers of providers | provider_customers | ProviderCustomers, ProviderNewOrder |
| Pricing | platform_fees, transport_rates, storage_rates, storage_packages, quotes | AdminBilling, ProviderPricing, StoragePackages |
| Company controls | cost_centres, approval_rules, approval_requests, approval_steps, bulk_batches, bulk_rows | ClientBulk, ClientRequest, Team |
| Orders | orders, order_status_history, order_offers | every order list and detail |
| Transport | transport_orders, transport_stops, transport_assignments, tracking_points, handovers, handover_certificates, trucks, driver_profiles, driver_invites | TransportOrders, ProviderTracking, ProviderFleet, Driver*, HandoverCertificate |
| Storage | storage_orders, bays, intake_inspections, exit_requests, storage_renewals | Warehouse*, AppStorageOrder, AppStorageRenewal |
| Assessment | assessment_jobs, assessment_lines | AssessmentPortal |
| Auctions | auction_settings, auction_platform_rules, listing_requests, auction_events, listings, bidder_profiles, deposits, bids, bid_retractions, bid_flags, sales | Auction*, AdminAuctions, ClientAuctions, AppAuctions, AppMyAuctions |
| Ownership | ownership_doc_templates, ownership_transfers, ownership_documents | Ownership, OwnershipDocs |
| Money | ledger_accounts, ledger_transactions, ledger_entries, payments, refunds, payment_methods, addresses, credit_accounts, invoices, invoice_lines, statements, settlements, settlement_lines | AppCheckout, AppWallet, AppPaymentMethods, ClientAccount, ClientInvoices, TaxInvoice, AccountStatement, ProviderFinance, AdminFinance |
| Claims | claims, claim_evidence, claim_decisions | AppClaim, AppClaimDecision, ClientClaims, ProviderClaims, AdminClaims |
| Support, sales | tickets, ticket_messages, impersonation_sessions, quote_requests | SupportCenter, AppSupport, AdminSupport, MarketingPricing, MarketingHelp |
| Notifications | notification_templates, notification_prefs, notifications, outbound_messages | NotificationsCenter, AppNotifications, AdminPolicies, EmailTemplates |
| Gateway | gateway_connectors, gateway_route_policies, gateway_call_logs, gateway_webhooks, outbox_events, idempotency_keys | AdminIntegrations |
| Audit | audit_events | AdminAuditLog |

## Invariants enforced in the database

| Invariant | Mechanism |
|---|---|
| Ledger transactions balance | deferred constraint trigger `trg_ledger_balanced` |
| Ledger, audit, vehicle timeline cannot change | `app.forbid_mutation` triggers + revoked grants |
| Audit log is tamper-evident | SHA-256 hash chain (`app.audit_chain`); nightly `select app.audit_verify()` must return null |
| Order totals add up | `check (total = price + addons − discount + vat)` |
| Invoice, statement, settlement arithmetic | check constraints |
| A customer is exactly one kind | check on `orders` (company / individual / external) and `vehicles` (one owner) |
| Claims open within 48h of delivery | trigger `trg_claims_window` |
| Appeal reviewed by a different person | trigger `trg_claim_appeal_reviewer` |
| Impersonation ≤ 30 min; edit needs a second admin | check constraints on `impersonation_sessions` |
| One bay holds one active storage order | partial unique index |
| One default card / address per user | partial unique indexes |
| Webhooks processed once | `unique (vendor, vendor_event_id)` |
| No card numbers stored | `payment_methods.gateway_token` only (tokenised at the gateway) |

Rules that need the clock or several services stay in the API: 15-minute offers, 48h auction payment, 24h seller decision, 3-day renewal grace, 7-day appeal window, deposit × 50 bid cap, company bids over 100,000 needing approval. Each is a BullMQ job or a guard with an E2E test (`14-acceptance.md`).

## Ledger postings (reference)

Accounts are per owner: platform (`escrow`, `revenue`, `vat_output`, `claims_hold`, `gateway_clearing`, `bank`), tenant (`payable`, `receivable`, `credit_receivable`), user (`wallet`).

| Event | Debit | Credit |
|---|---|---|
| Customer pays an order (card) | platform `gateway_clearing` | platform `escrow` |
| Wallet used at checkout | user `wallet` | platform `escrow` |
| Company order on credit | tenant `credit_receivable` | platform `escrow` |
| Delivery confirmed (OTP + signature) | platform `escrow` | provider `payable` (price) |
| Platform fee | provider `payable` | platform `revenue` + `vat_output` |
| Claim hold | provider `payable` | platform `claims_hold` |
| Claim compensation to wallet | platform `claims_hold` | user `wallet` |
| Hold released (claim rejected) | platform `claims_hold` | provider `payable` |
| Refund to wallet | platform `escrow` | user `wallet` |
| Weekly payout sent | provider `payable` | platform `bank` |

Use one `ledger_transactions` row per business event, with an `idempotency_key`. Read balances from `ledger_balances`, `wallet_balances` and `credit_usage`; never store running balances.

## Production notes

- **Partitioning:** `tracking_points` (monthly), `gateway_call_logs` (daily, keep 90 days), `audit_events` (yearly, keep 5 years), `outbox_events` (delete when published plus 7 days).
- **Encryption:** `*_enc` columns use application-level envelope encryption (KMS key per environment). Only `*_last4` is shown in the UI.
- **Backups:** daily base backup plus WAL archiving (point-in-time recovery). Run a restore drill before launch (Phase 8).
- **Hosting:** inside the Kingdom (PDPL). Postgres 16 managed or self-hosted, `max_connections` sized for PgBouncer in transaction mode. `SET LOCAL` context works with transaction pooling.
- **Seeding environments:** `seed.sql` is demo data for dev, staging and visual tests. Production gets reference data only (cities, catalog, plans, features, permissions, platform fees, templates, connectors), split into `db/seed/reference.sql` when you build the deploy pipeline.
