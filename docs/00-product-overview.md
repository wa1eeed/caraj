# 00 — Product overview

## One sentence

Madar is the operating system for everything that happens to a vehicle between owners in Saudi Arabia:
- it gets **moved** (transport);
- **parked** (storage);
- **assessed** (damage assessment);
- **sold** (auction);
- **re-registered** (ownership transfer).

All of it hangs off a single vehicle file with a full, auditable timeline.

## Who uses it

| Actor | Tenant type | What they do |
|---|---|---|
| **Super-admin** (Madar staff) | platform | Runs the marketplace: catalog, cities and locations, provider onboarding and verification, fees, plans and add-ons, policies, finance, claims, integrations. |
| **Client company** (insurer, rental, leasing, dealer) | `CO` | Registers its fleet, orders services (single or bulk via Excel), approves internally, pays on credit with a monthly statement, tracks everything. |
| **Provider** | `PV` | One company can activate any of four **modules**:<br>• **Transport**: drivers, trucks, city→city price lists, live tracking.<br>• **Storage**: warehouses, bays, intake/exits, packages for individuals.<br>• **Auction**: events, bidders, listing requests from individuals.<br>• **Ownership transfer**: requests and documents. |
| **Assessment centre** | `PV` (assess role) | Receives vehicles, writes the damage estimate, hands back to the carrier. |
| **Driver** | user under a `PV` | Mobile app: today's tasks, pickup photos, OTP handover, recipient signature. |
| **Individual** | `US` (no tenant org) | Customer app: garage of cars, services (transport, storage packages, sell in auction, bid), checkout with wallet, tracking, claims. **Ownership transfer is NOT offered to individuals.** |

## Core ideas that shape everything

1. **One vehicle file.**
   - Every order, photo, inspection, bay move, estimate, auction and transfer writes to `vehicle_event`.
   - Companies see it in `ClientVehicles`; warehouses in `WarehouseVehicle`; individuals in `AppCarFile`.
2. **Multi-stop routes, not fixed flows.**
   - A transport order is an ordered list of stops. Each stop is one of:
     - warehouse;
     - assessment centre;
     - maintenance workshop;
     - other approved location;
     - map pin.
   - "Assessment trip" is just a route such as `warehouse → assessment → warehouse`. The warehouse side derives its exit type from the route: temporary if the route returns to the warehouse, permanent if it does not.
3. **Transparent pricing before ordering.**
   - The customer sees each provider's price, computed from that provider's own price lists, before choosing.
   - Platform fees are separate and invisible to the end customer unless configured otherwise.
   - **The public website shows no price list.** Providers and companies request a quote (`MarketingPricing`, wf-29); individuals see each provider's price on their own request.
4. **Escrow and proof.**
   - The customer's money is captured and **held** by the platform.
   - It is released to the provider only after the recipient confirms delivery with an **OTP** (plus signature). The handover produces a PDF **handover certificate**.
   - Providers are paid weekly, net of platform fees and approved claims.
5. **Modules and entitlements.**
   - What a tenant can see and do is computed by the entitlement engine: plan + add-ons + manual overrides + activated modules.
   - UI hides what's not entitled and shows the "feature locked" state where relevant.
6. **Individuals are first-class but separate.**
   - Requests from individuals appear in provider inboxes with the tag «عميل فرد».
   - Auction houses have a dedicated inbox for individuals' listing requests (`AuctionRequests`).

## Prototype entry points

- `Login.dc.html` lists personas. Each opens its portal:
  - client company → `ClientHome`
  - carrier → `ProviderHome`
  - warehouse → `WarehouseBays`
  - auctions → `Auctions`
  - assessment centre → `AssessmentPortal`
  - super-admin → `AdminOverview`
  - individual → `AppHome`
  - new individual → `AppSignup`
  - driver → `DriverTasks`
  - workflow → `Workflow`
- `Workflow.dc.html` is the swimlane overview of the vehicle journey across actors.

## Out of scope for v1

These are recorded on the canvas page «بعد الإطلاق» and in `docs/13-post-launch.md`:
- return-trip discounts;
- AI photo damage detection;
- web tracking link for recipients without the app;
- WhatsApp ordering bot;
- provider ratings and badges;
- demand heat-map;
- the digital vehicle passport.

Design the data model so these drop in without migrations that break things. In particular:
- keep `vehicle_event` complete;
- keep photos tagged by angle;
- keep the route geometry.
