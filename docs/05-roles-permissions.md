# 05 — Roles and permissions

## Layers

1. **Entitlements** (what the tenant has bought or activated).
2. **Role permissions** (what this member may do).
3. **Row ownership** (RLS + party checks).

An action is allowed only if all three pass. The UI hides items that fail layer 1 and disables or hides items that fail layer 2. The API enforces all three.

## Permission keys

The format is `resource.action`. Examples:

```
orders.view orders.create orders.cancel orders.assign
fleet.manage pricing.manage storage.intake storage.exit storage.bays
auctions.events auctions.bidders auctions.requests ownership.manage
finance.view finance.payouts claims.view claims.decide
team.manage settings.manage reports.view approvals.approve
```

## Tenant roles

Defaults per tenant; editable in `Team.dc.html`.

| Role | Typical permissions |
|---|---|
| Owner | everything + `team.manage` + billing. MFA mandatory. |
| Operations manager | orders.*, fleet.manage, storage.*, tracking |
| Dispatcher | orders.view/assign, tracking |
| Warehouse keeper | storage.intake/exit/bays, vehicles.view |
| Finance | finance.view, invoices, statements. MFA mandatory. |
| Driver (mobile only) | own tasks, photos, handover |
| Company employee | orders.create (subject to approvals), vehicles.view |
| Branch manager / company finance | approvals.approve within thresholds |

## Platform roles (`AdminPolicies` → roles tab)

| Role | Tenants | Orders | Claims | Finance | Settings | Overrides |
|---|---|---|---|---|---|---|
| Super admin (2) | full | full | full | full | full | with written reason |
| Operations (6) | view | full | view | — | — | with written reason |
| Claims and quality (3) | view | view | full | view | — | — |
| Finance (2) | view | view | view | full | — | — |
| Support (8) | view | view | open only | — | — | read only |

Every admin action on tenant data writes `audit_event` with the reason.

- **Impersonation** is available to Support and Super admin only, from a ticket, read-only by default; limited edit needs approval by a second admin (wf-26).
- **Audit log** is readable by Super admin and Finance; nobody can edit or delete it (wf-27).
- Tenant permission key `support.tickets`: see and open the tenant's tickets (`SupportCenter`).
