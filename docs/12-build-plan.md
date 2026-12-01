# 12 — Build plan

Work in phases. Each phase ends with:
1. Green tests.
2. A visual-diff report for the phase's screens (`tools/visual-diff.py`).
3. An updated `NOTES.md`.
4. A short demo script: which persona, which steps.
5. **Stop for review.**

Phase numbers match the "Phase" column in `11-screen-inventory.md`.

## Phase 0 — Foundations

- **Repo:** monorepo, CI (lint, typecheck, test, build), environments, secret manager wiring.
- **`packages/ui`:**
  - tokens (`09-design-system.md`);
  - fonts;
  - `Sidebar`, `Topbar`, `AppNav`, `Plate` (exact port), all **state components**;
  - Button, Input, Select, Toggle, Tabs, FilterChips, StatusPill, Card, KpiTile, DataTable, OtpInput, Timeline, RouteStops, PhotoGrid, DamageDiagram.
  - A Storybook page that mirrors `StatesShowcase` and `PlateShowcase`, compared to the PNGs.
- **Identity:**
  - OTP login (Authentica adapter + mock);
  - password login and recovery (Resend adapter + mock);
  - MFA, sessions/devices;
  - `AuthRecovery`, `Login`, `AppSignup`, `AccountSettings`.
- **Database:** apply `db/migrations`, run `db/tools/rebuild.sh` in CI (migrations + seed + invariant tests), `drizzle-kit pull` into `packages/db`, the request-context interceptor (`16-database.md`), PgBouncer in transaction mode.
- **Tenancy:** tenants, memberships, roles and permissions, **RLS**, tenant context, audit log (`AdminAuditLog`).
- **Entitlements:** full engine + `AdminEntitlements` + `ProviderServices` + guards and hooks.
- **Gateway:** module skeleton and adapters (each with a mock): Authentica (OTP, SMS), Resend (email + webhooks), **R2** (files: presign, complete, scan, variants), **OSM** (Nominatim geocode, OSRM route/matrix, MapLibre styles `madar-light`/`madar-dark` with PMTiles), payments (mock), call log, webhooks, `AdminIntegrations`.
- **ID generator:** `packages/domain/ids`, with tests for the 57,024 capacity, I/O excluded, and overflow.
- **Marketing site:** `Main`. Provider `Register` with document upload and contract, plus `RegisterStatus` (applicant tracking and re-upload).
- **Admin:** `AdminTenants`.

## Phase 1 — Catalog, vehicles, locations, pricing, onboarding review

- `AdminCatalog`, `AdminLocations`, `AdminBilling` (fee model + ID view), `AdminBundles`, `AdminProviderReview` (with Wathq and National Address checks).
- Vehicles: `ClientVehicles`, `ClientVehicleNew`, `AppGarage`, `AppCarFile` (the timeline is empty until later phases).
- Pricing: `ProviderPricing`, the quote service.

## Phase 2 — Transport end to end

- `ClientRequest` (multi-stop with templates), `AppTransport`, order shell, offers with the 15-min timer.
- Provider: `ProviderHome` (incoming, with the «عميل فرد» tag), `TransportOrders`, `ProviderFleet`, `ProviderTracking` (realtime).
- Driver app: `DriverTasks`, `DriverApp` (photos), `DriverHandover` (OTP + signature).
- `HandoverCertificate` (web + PDF), `AppTrack`, `ClientOrders`, `ClientHome` live cards, `AdminOrders` (intervene, with a reason).
- `AssessmentPortal` + the multi-stop assessment derivation (wf-05).

## Phase 3 — Storage

`ProviderNewOrder` + `ProviderCustomers` (manual orders and customer directory), `StoragePackages`, `AppStorage`, `AppStorageOrder` (extend / pick up / deliver), `ClientServiceRequest` (storage tab), `WarehouseIntake`, `WarehouseBays`, `WarehouseVehicle` (multi-stop trip panel), `WarehouseExits` (OTP exits + monthly billing).

## Phase 4 — Money

- Payments adapter (the chosen gateway), `AppCheckout`, wallet, escrow ledger, refunds per cancellation policy (`AdminPolicies`).
- Invoices + ZATCA; `ClientInvoices`, `ClientAccount` (credit, statement, cost centres, approval rules).
- Weekly settlement + payouts: `AdminFinance`, `ProviderFinance`.
- Claims: `AppClaim`, `ClientClaims`, `ProviderClaims`, `AdminClaims`, deductions.

## Phase 5 — Auctions and ownership

- `AuctionActivation` + `AdminAuctions` (activation, rules, events, defaults), `AppSell` and company consignment (`ClientAuctions` → نبيع) → `AuctionRequests` → `AuctionLots` / `AuctionLot` (inspection, pricing, location) → `AuctionEvents`, `Auctions`, `AuctionLive` (realtime console).
- `AuctionPricing`, `AuctionBidders` (KYC via Nafath), deposits.
- `AppAuctions`, `AppAuctionCar`, `AppMyAuctions`, `ClientAuctions` → نشتري (realtime bidding, company credit-backed bidding with approval, win, 48h payment).
- `AuctionSales` after-sale pipeline (seller decision → payment → OT → delivery → seller payout).
- Results, `Ownership`, `OwnershipDocs`, `ClientServiceRequest` (ownership tab).

## Phase 6 — Company scale

`ClientBulk` (Excel template + validation + approval queue), approval chains, cost-centre budgets, `ClientReports`, `ClientOrderDetail`.

## Phase 7 — Experience completion

`AppWallet`, `AppPaymentMethods`, `AppClaimDecision` and `TaxInvoice` / `AccountStatement` belong to Phase 4; `AppStorageRenewal` to Phase 3; `DriverOnboarding` to Phase 2; `AdminAuditLog`, `LegalPages` and `EmailTemplates` to Phase 0. Phase 7 adds `SupportCenter`, `AppSupport`, `AdminSupport` (tickets + impersonation), `MarketingPricing` (quote request, no public prices) and `MarketingHelp`.

`AppOrders` (the «طلباتي» tab: every service in one list), `AppOrderDetail` (reschedule / cancel), `AppHome` (smart suggestions), `AppAssistant` (structured intents → service forms; no free-form actions without confirmation), `AppServices`, `AppNotifications`, `AppProfile`, `NotificationsCenter`, `AdminOverview` KPIs, all notification templates.

## Phase 8 — Hardening

- Load test: tracking and bidding sockets, quote endpoint.
- Security review: OWASP ASVS L2; RLS fuzz tests.
- PDPL: export and delete for individuals; retention policies.
- Accessibility pass: keyboard, screen-reader labels as in the markup, contrast.
- Disaster recovery: backups, restore drill.
- Production vendor credentials and ZATCA production onboarding.
