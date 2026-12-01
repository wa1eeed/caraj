# ER diagrams (generated, relationships only)

Mermaid source; GitHub and most editors render it. Columns are in `TABLES.md`.

## identity

```mermaid
erDiagram
  files ||--o{ tenants : "logo_file_id"
  plans ||--o{ tenants : "plan_id"
  files ||--o{ users : "avatar_file_id"
  branches ||--o{ memberships : "branch_id"
  users ||--o{ memberships : "invited_by"
  roles ||--o{ memberships : "role_id"
  tenants ||--o{ memberships : "tenant_id"
  users ||--o{ memberships : "user_id"
  tenants ||--o{ roles : "tenant_id"
  tenants ||--o{ branches : "tenant_id"
  users ||--o{ api_keys : "created_by"
  tenants ||--o{ api_keys : "tenant_id"
  tenants ||--o{ sessions : "active_tenant_id"
  devices ||--o{ sessions : "device_id"
  users ||--o{ sessions : "user_id"
  users ||--o{ devices : "user_id"
  users ||--o{ files : "created_by"
  users ||--o{ files : "owner_user_id"
  tenants ||--o{ files : "tenant_id"
  roles ||--o{ platform_staff : "role_id"
  users ||--o{ platform_staff : "user_id"
```

## orders

```mermaid
erDiagram
  provider_customers ||--o{ orders : "provider_customer_id"
  vehicles ||--o{ orders : "vehicle_id"
  provider_customers ||--o{ vehicles : "owner_customer_id"
  orders ||--o{ transport_orders : "order_id"
  locations ||--o{ transport_stops : "location_id"
  orders ||--o{ transport_stops : "order_id"
  orders ||--o{ transport_assignments : "order_id"
  trucks ||--o{ transport_assignments : "truck_id"
  bays ||--o{ storage_orders : "bay_id"
  orders ||--o{ storage_orders : "linked_transport_order_id"
  orders ||--o{ storage_orders : "order_id"
  locations ||--o{ storage_orders : "warehouse_location_id"
  locations ||--o{ bays : "location_id"
  handovers ||--o{ exit_requests : "handover_id"
  orders ||--o{ exit_requests : "linked_order_id"
  orders ||--o{ exit_requests : "order_id"
  bays ||--o{ intake_inspections : "bay_id"
  orders ||--o{ intake_inspections : "order_id"
  orders ||--o{ handovers : "order_id"
  transport_stops ||--o{ handovers : "stop_id"
  handovers ||--o{ handover_certificates : "handover_id"
  orders ||--o{ handover_certificates : "order_id"
  orders ||--o{ photos : "order_id"
  transport_stops ||--o{ photos : "stop_id"
  vehicles ||--o{ photos : "vehicle_id"
  orders ||--o{ storage_renewals : "order_id"
  orders ||--o{ order_offers : "order_id"
  trucks ||--o{ driver_profiles : "truck_id"
```

## auctions

```mermaid
erDiagram
  auction_events ||--o{ listings : "event_id"
  listing_requests ||--o{ listings : "listing_request_id"
  vehicles ||--o{ listings : "vehicle_id"
  auction_events ||--o{ listing_requests : "proposed_event_id"
  vehicles ||--o{ listing_requests : "vehicle_id"
  bidder_profiles ||--o{ deposits : "bidder_id"
  auction_events ||--o{ deposits : "event_id"
  bidder_profiles ||--o{ bids : "bidder_id"
  listings ||--o{ bids : "listing_id"
  listings ||--o{ sales : "listing_id"
  orders ||--o{ sales : "order_id"
  ownership_transfers ||--o{ sales : "ownership_transfer_id"
  bidder_profiles ||--o{ sales : "second_offer_bidder_id"
  orders ||--o{ sales : "transport_order_id"
  bidder_profiles ||--o{ sales : "winner_bidder_id"
  orders ||--o{ ownership_transfers : "order_id"
  sales ||--o{ ownership_transfers : "sale_id"
  ownership_transfers ||--o{ ownership_documents : "order_id"
  vehicles ||--o{ orders : "vehicle_id"
```

## money

```mermaid
erDiagram
  orders ||--o{ payments : "order_id"
  payment_methods ||--o{ payments : "payment_method_id"
  orders ||--o{ refunds : "order_id"
  payments ||--o{ refunds : "payment_id"
  ledger_accounts ||--o{ ledger_entries : "account_id"
  ledger_transactions ||--o{ ledger_entries : "transaction_id"
  orders ||--o{ invoices : "order_id"
  invoices ||--o{ invoice_lines : "invoice_id"
  orders ||--o{ invoice_lines : "order_id"
  invoices ||--o{ settlements : "fee_invoice_id"
  orders ||--o{ settlement_lines : "order_id"
  settlements ||--o{ settlement_lines : "settlement_id"
  ledger_transactions ||--o{ claims : "hold_transaction_id"
  orders ||--o{ claims : "order_id"
  claims ||--o{ claim_decisions : "claim_id"
  claims ||--o{ claim_evidence : "claim_id"
```

## support

```mermaid
erDiagram
  users ||--o{ tickets : "assignee_id"
  users ||--o{ tickets : "requester_user_id"
  tenants ||--o{ tickets : "tenant_id"
  users ||--o{ ticket_messages : "author_user_id"
  tickets ||--o{ ticket_messages : "ticket_id"
  users ||--o{ impersonation_sessions : "admin_user_id"
  users ||--o{ impersonation_sessions : "approved_by"
  users ||--o{ impersonation_sessions : "target_user_id"
  tenants ||--o{ impersonation_sessions : "tenant_id"
  tickets ||--o{ impersonation_sessions : "ticket_id"
  users ||--o{ quote_requests : "owner_user_id"
  tickets ||--o{ quote_requests : "ticket_id"
  tenants ||--o{ quote_requests : "won_tenant_id"
  users ||--o{ audit_events : "actor_user_id"
  impersonation_sessions ||--o{ audit_events : "impersonation_session_id"
  tenants ||--o{ audit_events : "tenant_id"
  tenants ||--o{ notifications : "tenant_id"
  users ||--o{ notifications : "user_id"
  tenants ||--o{ outbound_messages : "tenant_id"
  users ||--o{ outbound_messages : "user_id"
```
