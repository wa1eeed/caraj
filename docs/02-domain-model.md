# 02 — Domain model

> **The executable design is `db/` (see `16-database.md`).** This page is the readable overview. Where names differ (the SQL uses plural tables: `users`, `orders`, `vehicles` …), the SQL wins.

The tables below are the minimum. Common columns on every table are **not** repeated:
- `id uuid pk`
- `created_at`, `updated_at`
- `created_by`
- `tenant_id` (where tenant-scoped)

Codes (`code`) are the human IDs from CLAUDE.md §5. They are unique, never reused and indexed.

## Identity and tenancy

| Table | Key fields |
|---|---|
| `user` | `code US…`, `phone` (E.164, unique), `email?`, `name`, `password_hash?`, `national_id_enc?`, `nafath_verified_at?`, `locale`, `status` |
| `tenant` | `code CO…/PV…`, `type` (company, provider), `name`, `cr_number`, `vat_number`, `city_id`, `status` (pending, active, suspended), `fee_model` (per_order, monthly), `plan_id` |
| `membership` | `user_id`, `tenant_id`, `role_id`, `status` |
| `role` / `permission` / `role_permission` | Tenant-defined roles (see `Team.dc.html`). Platform roles: super-admin, operations, claims and quality, finance, support (see `AdminPolicies`). |
| `session` / `device` | Active sessions list in `AccountSettings`. |
| `otp_challenge` | `phone`, `purpose` (login, signup, mfa, handover, phone_change), `hash`, `attempts`, `expires_at`, `gateway_ref` |
| `password_reset` | `user_id`, `token_hash`, `expires_at` (30 min), `used_at` |

## Provider customers (manual orders)

| Table | Key fields |
|---|---|
| `provider_customer` | Tenant-scoped (the provider). `kind` (registered_company, external_company, individual, app_individual), `linked_tenant_id?` / `linked_user_id?`, `name`, `cr_number?`, `cr_verified_at?`, `vat_number?`, `national_id_enc?`, `contact_name`, `phone`, `phone_verified_at?` (consent OTP), `email?`, `invite_status` (none, sent, joined), `invited_at?`. When a user or company registers with a matching phone or CR, `linked_*` is set and their past orders and vehicles are attached. |

## Onboarding

| Table | Key fields |
|---|---|
| `provider_application` | `tenant_id`, `modules[]` (transport, storage, auction, ownership), `fee_model`, `status` (draft, submitted, in_review, approved, rejected) |
| `application_document` | `type` (cr, vat_cert, national_address, iban_letter, insurance, signatory_id, authorization_letter), `file_id`, `auto_check` (wathq, national_address, none), `status` (uploaded, ok, rejected), `reviewer_note` |
| `contract_acceptance` | `tenant_id`, `version`, `signed_by`, `nafath_ref`, `signed_at` |

## Entitlements

`feature`, `plan`, `plan_feature`, `addon`, `addon_feature`, `tenant_addon`, `tenant_override`, `usage_counter`. See `06-entitlements.md`.

## Catalog and locations

| Table | Key fields |
|---|---|
| `brand` → `model` → `trim` | Trim carries: `body_type` (sedan, hatchback, suv, pickup, van, truck, coupe), `fuel` (petrol, diesel, hybrid, ev), `transmission` (auto, manual). See `AdminCatalog`. |
| `city` | `name_ar`, `region` |
| `location` | Approved locations. `type` (warehouse, assessment_centre, workshop, auction_yard, other), `name`, `city_id`, `district`, `geo`, `hours`, `capacity`, `owner_tenant_id?`, `visible_in_order_form bool`, `status`. See `AdminLocations`. |

## Vehicles

| Table | Key fields |
|---|---|
| `vehicle` | `code VH…`, `owner_tenant_id?`, `owner_user_id?`, `trim_id`, `year`, `color`, `vin` (17, unique per owner), `plate_letters` (Latin, 1–3), `plate_digits` (1–4), `plate_type` (private, transport, truck), `odometer`, `status` (computed: with owner, in warehouse, in transit, at assessment, in auction, sold) |
| `vehicle_event` | Append-only. `vehicle_id`, `type`, `ref_type`, `ref_id`, `actor`, `at`, `data jsonb`. Feeds every timeline. |
| `photo` | `vehicle_id`, `order_id?`, `stage`, `angle`, `file_id`, `taken_at`, `geo`, `taken_by` |
| `damage_mark` | `vehicle_id`, `stage`, `zone` (front bumper, rear bumper, front-left door, …), `kind` (scratch, dent, crack, missing), `photo_id?` |

## Pricing

| Table | Key fields |
|---|---|
| `transport_rate` | `provider_tenant_id`, `from_city_id`, `to_city_id`, `price_sedan`, `price_suv_pickup`, `price_assessment_roundtrip?`, `vat_inclusive bool`, `active`. See `ProviderPricing`, transport tab. |
| `storage_rate` | `provider_tenant_id`, `body_type`, `price_day`, `price_month`, `vat_inclusive`. See the storage tab. |
| `storage_package` | `provider_tenant_id`, `name`, `features[]` (from a fixed list of 12), `price_day`, `price_month`, `active`. See `StoragePackages`. |
| `quote` | Computed offers for an order draft: `provider`, `price`, `eta`, `meta`. Stored for audit. |

## Orders (shared shell + per-service detail)

| Table | Key fields |
|---|---|
| `order` | `code` (TR/ST/AU/OT), `service`, `customer_kind` (company, individual, external), `client_tenant_id?`, `customer_user_id?`, `provider_customer_id?`, `created_by_provider bool`, `customer_confirmation` (not_required, pending, confirmed, rejected), `payment_mode` (escrow, credit, pay_at_exit, offline_recorded), `price_override_reason?`, `provider_tenant_id`, `vehicle_id`, `status`, `price_minor`, `vat_minor`, `total_minor`, `platform_fee_minor`, `cost_centre_id?`, `approval_status?`, `source` (web, app, bulk, api) |
| `transport_order` | `order_id`, `vehicle_condition` (runs, not running/needs flatbed), `truck_type`, `window_start`, `window_end`, `notes` |
| `transport_stop` | `order_id`, `seq`, `role` (pickup, stop, final), `kind` (warehouse, assessment_centre, workshop, other, map), `location_id?`, `address`, `geo`, `arrived_at`, `departed_at`, `otp_required bool` |
| `transport_assignment` | `order_id`, `driver_user_id`, `truck_id`, `assigned_at` |
| `driver` / `truck` | See `ProviderFleet`. Truck: `plate` (type truck → yellow strip), `kind` (flatbed, hydraulic flatbed, enclosed flatbed, 8-car carrier), `capacity`. |
| `storage_order` | `order_id`, `warehouse_location_id`, `package_id?`, `unit` (day, month), `qty`, `start_date`, `end_date`, `bay_id?` |
| `bay` | `warehouse_location_id`, `code` (e.g. B-12), `zone`, `status` (free, occupied, reserved, out_temporarily) |
| `intake_inspection` | `storage_order_id`, `checklist jsonb`, `damage_marks`, `photos` (8 required angles), `bay_id`, `inspected_by` |
| `exit_request` | `storage_order_id`, `type` (temporary, permanent), `reason` (assessment, auction_sale, owner_request, package_end, trip), `linked_order_id?`, `status` (requested, prepared, handed_over, exited, returned) |

## Assessment, auctions, ownership, claims

| Table | Key fields |
|---|---|
| `assessment_job` | `order_id` (the trip), `centre_location_id`, `vehicle_id`, `status` (expected, arrived, estimating, submitted, handed_back), `estimate_lines[]` (part, labour, amount), `total_minor`, `report_file_id` |
| `module_activation_request` | `tenant_id`, `module` (auction, ownership, storage…), `items jsonb` (licence, location, iban, terms, pricing, roles, each with status and note), `status` (draft, submitted, changes_requested, approved, rejected), `reviewed_by` |
| `listing_request` | `code AR…`. `source` (individual_app, company_consignment, provider_stock), `seller_user_id?` / `seller_tenant_id?`, `approval_status?` (company chain). `vehicle_id`, `reserve_minor`, `condition`, `km`, `needs_transport`, `photos`, `status` (new, inspection_booked, need_more_photos, declined, listed) |
| `auction_event` | `provider_tenant_id`, `title`, `starts_at`, `ends_at`, `status` |
| `listing` (lot) | `code AU…`, `lot_no`, `event_id?`, `vehicle_id`, `source`, `seller`, `start_minor`, `reserve_minor` (secret), `increment_minor`, `location_kind` (yard, madar_warehouse), `location_id`, `bay_id?`, `viewing_hours`, `inspection` (jsonb: 6 sections × ok/note/defect + score + inspector + at), `status` (requested, inspection_booked, inspected, ready, published, live, sold, below_reserve, seller_accepted, relisted, withdrawn, closed) |
| `auction_event` settings | `format` (timed_staggered, live_hybrid), `close_interval_sec` (60), `anti_snipe_sec` (120), `visibility` (individuals, companies, both), `inspection_required`, `suspended_reason?` |
| `bid_retraction` | `bid_id`, `by`, `reason`, `at` (audited) |
| `bid_flag` | `listing_id`, `kind` (shared_device, shared_ip, cap_reached), `bidders[]`, `status` |
| `bidder_profile` | `user_id` / `tenant_id`, `kyc` (nafath/wathq), `deposit_minor`, `status` (active, pending, unpaid, blocked) |
| `deposit` | `bidder`, `amount_minor`, `payment_ref`, `status` (held, applied, refunded, forfeited) |
| `bid` | `listing_id`, `bidder`, `amount_minor`, `at` |
| `sale` | `listing_id`, `winner`, `hammer_minor`, `buyer_commission_minor`, `seller_commission_minor`, `due_at` (+48h), `seller_decision_due_at?` (+24h when below reserve), `stage` (seller_decision, payment, ownership, delivery, seller_payout, done, defaulted), `ownership_transfer_id?`, `exit_request_id?`, `transport_order_id?` |
| `ownership_transfer` | `code OT…`, `type` (individual→individual, company→individual, post_auction, mortgaged), `parties`, `status`, `docs[]` per `OwnershipDocs` template |
| `claim` | `code CL…`, `order_id`, `type`, `description`, `zones[]`, `evidence[]`, `requested_minor`, `hold_ledger_entry_id`, `status` (new, awaiting_provider, awaiting_decision, compensated, rejected, escalated), `decision` (provider_full, split, reject), `decided_amount_minor`, `deadline_at` |

## Money

| Table | Key fields |
|---|---|
| `ledger_account` | Per tenant/user/platform: wallet, escrow, receivable, payable, revenue, vat_output. |
| `ledger_entry` | Double-entry, immutable. `account`, `debit_minor`, `credit_minor`, `ref`. |
| `payment` | `order_id`, `method` (mada, apple_pay, stc_pay, card, wallet, credit), `gateway_ref`, `status` (initiated, authorized, captured, refunded, failed) |
| `payout` | `provider_tenant_id`, `period`, `gross`, `fees`, `claims`, `net`, `status` (draft, approved, sent, failed), `gateway_ref` |
| `credit_account` | `client_tenant_id`, `limit_minor`, `terms_days` (30), `used_minor` |
| `statement` | Monthly, per client. |
| `cost_centre` | `client_tenant_id`, `name`, `budget_minor`, `used_minor` |
| `approval_rule` / `approval_step` | Chain: employee → branch manager → finance above a threshold (5,000 SAR in the demo). |
| `invoice` | `code IN…`, `kind` (customer, platform_fee, storage_monthly, credit_note), `zatca_uuid`, `zatca_status`, `qr`, `pdf_file_id` |

## Support, audit, sales

| Table | Key fields |
|---|---|
| `ticket` | `code SP…`, `tenant_id`, `requester_id`, `category`, `linked_ref` (order/invoice/claim code), `status` (open, pending_customer, resolved, closed), `sla_due_at`, `assignee_id`, `allow_view` |
| `ticket_message` | `ticket_id`, `author_id`, `body`, `internal` (bool), attachments |
| `impersonation_session` | `code IMP…`, `admin_id`, `tenant_id`, `ticket_id`, `reason`, `scope` (read, limited_edit), `approved_by`, `started_at`, `expires_at`, `ended_at` |
| `audit_event` | append-only: `actor_type`, `actor_id`, `action`, `object_ref`, `tenant_id`, `ip`, `device`, `result`, `diff` (jsonb), `reason`, `prev_hash`, `hash` |
| `quote_request` | `code QT…`, `audience`, `contact`, `cr_number`, `services[]`, `volume`, `cities`, `status` (new, contacted, quoted, won, lost), `quote_file_id`, `valid_until` |
| `legal_document` / `legal_acceptance` | versioned terms per kind; acceptance per user × version × timestamp |
| `payment_method` | `user_id`, `gateway_token`, `brand`, `last4`, `exp`, `is_default` (no PAN stored) |
| `address` | `user_id`, `label`, `text`, `national_address_code`, `lat`, `lng`, `is_default` |
| `driver_invite` | `provider_tenant_id`, `phone`, `token`, `expires_at`, `status` (sent, accepted, approved, expired) |

## Notifications

`notification_template` (event, channel, body with `{placeholders}`), `notification_pref` (user × event × channel), `notification` (in-app inbox: read_at, link).
