# 03 — Workflows and state machines

> **App navigation note:** the «طلباتي» tab opens `AppOrders`, one list of everything the individual has going on: transport, storage, auction buy/sell, claims. Each item deep-links to its screen: `AppTrack`, `AppStorageOrder`, `AppMyAuctions`, `AppCheckout`, `AppClaim`, the certificate, the car file.

This is the business heart of the platform. Implement each state machine in `packages/domain` as a pure function `transition(state, event, ctx) → {state, effects[]}`, with exhaustive tests. Effects are things like: write `vehicle_event`, notify, ledger entry, schedule a job.

Every workflow below has:
- an E2E test named `wf-XX` (Playwright);
- the screens that implement it.

---

## wf-01 Provider onboarding and verification
**Screens:** `Register`, `AdminProviderReview`, `AdminTenants`, `ProviderServices`

1. **Register.** The applicant:
   - picks the modules (transport, storage, auction, ownership);
   - picks the fee model (per order, 15 SAR; or monthly, 1,200 SAR);
   - enters company data;
   - **uploads 7 documents**: CR, VAT certificate, national address, IBAN letter, insurance, signatory ID, authorization letter;
   - **accepts the e-contract.** In production the signature goes via Nafath in the authorized signatory's name.
   - The submit button stays disabled until all 7 documents are uploaded and the contract is accepted. The disabled label reads `أكمل المستندات (n/7)` or `وافق على العقد للإرسال`.
2. **Automatic checks** run through the gateway:
   - CR via Wathq;
   - national address via the National Address API.
   - The results pre-fill the review.
3. **Admin review** (`AdminProviderReview`):
   - The admin approves or rejects each document, with a note when rejecting.
   - **Activation is enabled only when every document is approved.**
   - On rejection, the applicant gets SMS and email with the reason, and can re-upload.
4. **Activation:**
   - the tenant becomes `active`;
   - the modules are enabled in entitlements;
   - welcome notifications are sent;
   - the sidebar shows only the activated modules.

**States:** `draft → submitted → in_review → (changes_requested ↔ in_review) → approved → active | rejected`.

**Applicant view** (`RegisterStatus`): progress (submitted → document review → approval → activation), per-document status, rejected documents with the reviewer's reason and «رفع نسخة جديدة», then «الدخول إلى البوابة» when activated.

---

## wf-02 Customer sign-up and login
**Screens:** `AppSignup`, `Login`, `AuthRecovery`, `AccountSettings`

**Individual signup:**
1. Phone number.
2. OTP via Authentica: 4 digits, 5 min, 5 attempts, resend after 60s.
3. Name and optional email.
4. Nafath verification is optional now; it is **required later for bidding and selling**.
5. Done → "add my car".

**Dashboard login:**
- **Primary:** phone or email → OTP.
- **Alternative:** email + password → OTP if the device is new and MFA is on.

**Password recovery:**
1. The user enters an email.
2. Resend sends a **single-use link valid 30 minutes**.
3. The response is the same whether or not the email exists.
4. The user sets a new password. Strength rules: ≥12 characters, upper and lower case, a digit, and a symbol.
5. **On save, all other sessions are revoked.**
6. Recovery requests are rate-limited to 5 per hour.

**New-device sign-in:** send a security email and SMS («تسجيل دخول من جهاز جديد»).

---

## wf-03 Vehicle registration
**Screens:** `ClientVehicles`, `AppGarage`, `AppCarFile`

- Companies add vehicles one at a time in `ClientVehicleNew`, or in bulk from an Excel template (via `ClientBulk` → «إضافة إلى أسطولي فقط»). The form captures the current location: with the company, in a warehouse on the platform (linked to the warehouse's record), or elsewhere. It also captures the cost centre, the responsible person, and documents (registration card, insurance, driving authorisation).
- Add a vehicle by:
  - catalog pick (brand → model → year → trim);
  - VIN;
  - plate (letters + digits + type);
  - or "scan the registration card" (OCR, simulated in the design).
- VIN must be unique per owner. The plate is validated against the allowed letter set (see `10-saudi-plate.md`).
- A company vehicle list shows status chips: in warehouse, in transit, at assessment centre, in auction, with owner. It also shows per-vehicle quoted prices from the company's providers.
- The car file shows the full `vehicle_event` history grouped by service, with the total spent.

---

## wf-04 Transport order (single, multi-stop)
**Screens:** `ClientRequest`, `AppTransport`, `AppCheckout`, `ProviderHome`, `TransportOrders`, `ProviderTracking`, `DriverTasks`, `DriverApp`, `DriverHandover`, `HandoverCertificate`, `AppTrack`, `ClientOrders`, `AdminOrders`

### Building the route
- A route is ≥2 stops. Stop 1 is the pickup; the last is the final destination; the ones in between are intermediate stops.
- Each stop has a **type**:
  - warehouse (from the client's warehouses / approved list);
  - assessment centre;
  - maintenance workshop;
  - other location (from the approved locations directory);
  - map pin.
- Shortcuts (templates) fill the stops but **never lock them**:
  - warehouse → assessment → warehouse;
  - warehouse → workshop → assessment → warehouse;
  - pin → assessment → workshop;
  - warehouse → other location.
- Also captured: pickup date, time window, vehicle condition (runs, or not running so a flatbed is needed) and notes for the carrier.

### Quoting
- For each eligible provider (one that serves the cities and whose transport module is active), compute:

  `price = Σ legs (rate[from_city → to_city][vehicle class])`

  Use the round-trip assessment rate when the route matches `X → assessment → X`.
- Show the provider name, meta (truck type and ETA) and price.
- **Company:** the order total shows subtotal + VAT 15% + total.
- **Individual:** goes to `AppCheckout`.

### States

```
draft → pending_approval (company chain, if rule matches) → placed
placed → offered (to chosen provider; 15-min response timer)
offered → accepted | declined | expired  (declined/expired → re-offer to next best or back to customer)
accepted → assigned (driver + truck)
assigned → en_route_pickup → at_pickup → picked_up (pickup photos ×6, OTP from sender if warehouse)
picked_up → at_stop[n] → … → at_final
at_final → delivered (recipient OTP + signature) → completed
any pre-pickup state → cancelled (policy fee applies)
completed → claim_window (48h) → closed
```

### Rules
- **Response window.** The provider sees incoming orders with a 15-minute countdown. Individual orders carry the tag «عميل فرد».
- **Assignment.**
  - Assign from the list or the tracking map: pick an available driver, who is sorted by distance.
  - A driver cannot have overlapping active tasks unless the truck is a multi-car carrier.
- **Pickup proof.** 6 photos (front, back, left, right, odometer, fuel), geo- and time-stamped. Existing damage is marked on the diagram.
- **Handover.**
  - The recipient gets an OTP by SMS (`رمز استلام سيارتك {اللوحة} هو {الرمز}. لا تعطه للسائق إلا بعد معاينة السيارة.`).
  - The driver enters the OTP and captures the recipient's signature.
  - Both are required to confirm, as in `DriverHandover`.
  - On confirmation:
    - generate the **handover certificate** `HC…` (PDF layout = `HandoverCertificate.dc.html`, QR verify URL `madar.sa/v/HC…`);
    - write `vehicle_event`;
    - move the money from escrow to provider payable;
    - notify the customer and the warehouse.
- **Warehouse stops.** When a stop is a warehouse, the warehouse side gets an exit or intake task automatically (wf-06/wf-07). The handover between driver and warehouse uses OTP as well.
- **Tracking.**
  - Live driver positions (`ProviderTracking`): map in the centre; orders panel (unassigned, assigned, completed) and drivers panel (available, busy, offline), both collapsible.
  - Customers see a simplified tracker (`AppTrack`, `ClientHome` live card).

---

## wf-05 Assessment trip (multi-stop, derived)
**Screens:** `ClientRequest`, `WarehouseVehicle`, `WarehouseExits`, `AssessmentPortal`, `DriverApp`

**There is no special "assessment order".** The client builds a multi-stop route that includes an assessment centre and/or a workshop (wf-04). The system then derives:

| Route ends at the origin warehouse? | Exit type | After the final stop |
|---|---|---|
| yes | **temporary** exit | re-intake into **the same bay**; the storage order continues |
| no | **permanent** exit | the storage order closes at handover; the bay is freed |

- **Steps shown to the warehouse.** Generated from the route (`WarehouseVehicle`, panel «رحلة متعددة الوجهات»):
  1. customer request;
  2. prepare for exit (temporary or permanent);
  3. carrier pickup (OTP);
  4. one step per stop (e.g. «التقدير في المركز», «الإصلاح في الورشة»);
  5. if the route returns, «العودة وإعادة الجرد».
- **Assessment centre side** (`AssessmentPortal`):
  1. today's expected arrivals;
  2. mark arrived;
  3. write the estimate (line items: part and labour, with add-line);
  4. submit the report, which notifies the client and attaches the PDF to the vehicle file;
  5. hand back to the carrier with OTP.
- The workshop is treated like the assessment centre but has no estimate form in v1. It only marks arrived and ready.
- **Bay status.** While the vehicle is out temporarily, the bay shows `خارج مؤقتاً` and stays reserved (`WarehouseBays`).

---

## wf-06 Storage order and intake
**Screens:** `AppStorage`, `StoragePackages`, `ClientRequest` (storage), `WarehouseIntake`, `WarehouseBays`, `WarehouseVehicle`

- **Individuals** choose a **package**: the provider defines its features from a fixed list of 12 and its price per day or per month. They pick a start date and a duration (days or months). Price = unit price × qty (+ VAT).
- **Companies** request storage from `ClientServiceRequest` → «تخزين»: start date, monthly or by days, arrival by a linked Madar transport order or by themselves, cost centre, and a choice between warehouse offers priced from each provider's storage rate. They are billed monthly.
- **Individuals manage an active storage** from `AppStorageOrder`:
  - **extend** the package (pay via checkout);
  - **pick up myself**: book a slot, then gate exit with OTP, which closes the storage;
  - **deliver to me**: creates a linked transport order; the warehouse hands over to the driver by OTP, and the customer receives by OTP.
- **Intake** (`WarehouseIntake`, 5 steps):
  1. match the arriving vehicle: VIN ✓ and plate ✓ against the order;
  2. checklist (10 points: odometer, fuel, keys, registration card, spare tyre, …);
  3. damage zones: clickable car diagram;
  4. **8 photos** (required angles);
  5. assign a bay (suggested free bay, e.g. C-07), then confirm.
- Intake → `vehicle_event`, storage clock starts, customer notified.

**Storage states:** `booked → awaiting_arrival → in_storage → (out_temporarily ↔ in_storage) → exit_requested → exited → closed`.

---

## wf-07 Warehouse exits and monthly billing
**Screens:** `WarehouseExits`, `WarehouseVehicle`

- **Exit request sources:**
  - temporary for a trip (wf-05);
  - permanent for an auction sale (after the buyer pays);
  - owner request;
  - package end.
- **Flow:**
  1. prepare (the vehicle is brought to the gate);
  2. **OTP handover** to the collector (driver, buyer's carrier, or the owner);
  3. exited ✓.
- Every exit writes the timeline and the bay state.
- **Monthly billing tab:** one line per client with vehicles × days × rate. «إصدار الفواتير» issues invoices (IN) through invoicing and ZATCA.

---

## wf-08 Licensed modules (auctions, ownership): activation → setup (provider)
**Screens:** `ProviderServices`, `AuctionActivation`, `AdminAuctions` (activation tab), `AuctionPricing`, `Team`, `Auctions`

The auction and ownership-transfer modules are **not** simple toggles like transport/storage. They need extra verification. `AuctionActivation` has one tab per licensed module, each with its own requirements; ownership requirements are listed in `06-entitlements.md`. On approval, the module's menu group and pages appear in the provider's sidebar (`06-entitlements.md` → Modules).

1. The provider opens «طلب التفعيل» from `ProviderServices`. This can also happen at registration if "auctions" was selected.
2. **Requirements** (`AuctionActivation`):
   - **auction-activity licence** (PDF, matched to the CR);
   - **display location**: an approved auction yard from the locations directory, **and/or** permission to display cars from Madar warehouses without moving them;
   - **settlement IBAN** in the company's name;
   - **bidder terms and conditions** (Madar template or own text);
   - **pricing** (`AuctionPricing`): buyer and seller commission, listing fee, deposits by price band;
   - **team roles**: who may run live auctions, retract bids and see finance.
3. «إرسال طلب التفعيل» is disabled until every requirement is complete.
4. **Admin review** (`AdminAuctions` → طلبات التفعيل):
   - each item is approved or rejected;
   - pricing must be within the platform caps (rules tab);
   - **activation is disabled until every item is approved.**
5. **On activation:**
   - the entitlement `auction.*` module is on, so the sidebar group «المزادات» appears (Sidebar portal `auction`);
   - the provider becomes selectable in `AppSell` and `ClientAuctions`;
   - its published events appear in `AppAuctions` and `ClientAuctions` → «نشتري», according to the event's visibility setting.

**States:** `not_requested → draft → submitted → (changes_requested ↔ submitted) → active → suspended`. The admin can suspend the module or a single event, with a reason.

## wf-09 Supply: lots from three sources
**Screens:** `AppSell`, `ClientAuctions` (نبيع), `AuctionRequests`, `AuctionLots`, `AuctionLot`

| Source | Created from | Tag in lists |
|---|---|---|
| Individual (app) | `AppSell` → listing request `AR…` | «فرد · التطبيق» (purple) |
| Company consignment | `ClientAuctions` → «نبيع» → select fleet vehicles → consign. Uses the company **approval chain**. | «إيداع شركة» (blue) |
| Provider's own stock | `AuctionLots` → «+ لوت من مخزوني» | «مخزون المزوّد» (neutral) |

1. Every request lands in `AuctionRequests`. The auction house can:
   - **accept** and book an inspection, optionally creating a linked transport order to the yard;
   - **ask for more photos**;
   - **decline**, with a reason.
2. Accepted → a **lot** `AU…` is created (`AuctionLot`). The lot file has:
   - **inspection report** (6 sections × سليم / ملاحظة / عيب; overall score). **Mandatory** per platform rules;
   - **pricing**: opening price, **secret reserve** (from the seller), increment; the deposit is derived from the price band;
   - **location**: the yard, **or the car's current bay in a Madar warehouse**. In that case it is shown from there, viewings are booked in the app, and it leaves the warehouse only as a permanent exit after the sale (wf-07);
   - **log**: every step to the vehicle timeline.
3. **Publish readiness** checklist: inspection complete, ≥8 photos, seller reserve, seller accepted the terms, viewing location set. Then the lot is assigned to an event.

**Lot states:** `requested → inspection_booked → inspected → ready → published → live → (sold | below_reserve → seller_accepted | relisted | withdrawn) → closed`.

## wf-10 Events and live operation
**Screens:** `AuctionEvents`, `AuctionLive`, `Auctions`

- **Event settings:**
  - name, yard/city, start and end;
  - **format**: timed online with **staggered lot closing** (one lot per minute), or live-hybrid;
  - deposit, seller commission;
  - mandatory inspection;
  - anti-sniping (+2 min if a bid lands in the last 2 min);
  - **visibility**: individuals in the app / companies in the portal / both.
- **Live console** (`AuctionLive`):
  - the current lot with the high bid and a reserve indicator («تجاوز الحد الأدنى» or «تحت الحد الأدنى بـ X»);
  - the live bid feed (bidder, individual or company, channel: app or company portal);
  - the closing queue.
- **Controls:**
  - +2 min;
  - pause/resume;
  - **retract the last bid**: a written reason is required, audited, and visible to the admin;
  - close the lot now.
- **Monitoring alerts:**
  - suspicious patterns, e.g. two bidders on the same device or IP: flag, then review;
  - bidders who hit their cap: send a link to raise the deposit.

## wf-11 Bidding (individuals and companies)
**Screens:** `AppAuctions`, `AppAuctionCar`, `AppMyAuctions`, `ClientAuctions` (نشتري), `AuctionBidders`

**Eligibility:**
- **Individuals:** Nafath KYC + a **deposit** by price band (2,000 SAR for 50k–150k), paid online and held by Madar.
- **Companies:** Wathq-verified; the deposit is **guaranteed by the credit limit** (no prepayment).
- **Bid cap = deposit × 50.** For companies, the cap is the remaining credit allocation (250,000 in the demo). Company bids above 100,000 need **CFO approval** before they count.

**Bidding:**
- Increments of 500, realtime.
- Outbid → push and SMS.
- Watchlist.

**Tracking:**
- `AppMyAuctions` tabs: «مزايداتي» (leading/outbid), «فزت بها» (pay/delivered), «أتابعها», «أبيعها».
- «أبيعها» is the seller tracker with 6 steps: request → accepted + inspection booked → inspected → published → sold → paid out.

## wf-12 Close, after-sale and settlement
**Screens:** `AuctionSales`, `ClientAuctions`, `AppCheckout`, `Ownership`, `WarehouseExits`, `ProviderFinance`, `AdminAuctions` (التعثرات)

**When a lot closes:**
- ≥ reserve → **sold** to the highest bidder.
- < reserve → **seller decision within 24h** (`ClientAuctions` shows «قبول» / «إعادة الإدراج»; the app shows the same in «أبيعها»): accept the highest bid, or relist in the next event.
- No bids → unsold → relist or return.

**After-sale pipeline per sold lot** (`AuctionSales`, each step with a deep link):
1. **Seller decision** (only if below reserve).
2. **Buyer payment** within **48h**.
   - Individual: `AppCheckout`; remainder = hammer − deposit + buyer commission 2.5% + VAT.
   - Company: charged to credit, or by transfer.
3. **Ownership transfer**: an `OT…` is auto-created with the post-auction document set (wf-13).
4. **Delivery:**
   - gate pass from the yard, **or a permanent exit from the Madar warehouse**, both with OTP;
   - optionally a linked transport order to the buyer.
5. **Seller payout:**

   `hammer − (seller commission 2.5% + VAT)`

   This is part of the weekly settlement, released only after delivery. The platform's auction fee (1.5% + VAT) is charged to the auction house in its own settlement, never to the seller.

**Defaults:**
- No payment in 48h → **deposit forfeited**, then offered to the second-highest bidder (or relisted), and the bidder is flagged «متأخر في السداد».
- Disputes (e.g. "the inspection report missed a gearbox noise") → `AdminAuctions` → التعثرات والنزاعات → neutral inspection → claims flow.

**Platform rules** (`AdminAuctions` → القواعد العامة), binding on all auction houses:
- max commissions 5% / 5%;
- min deposit 1,000;
- cap = deposit × 50;
- 48h payment; 24h seller decision;
- anti-snipe 2 min;
- inspection mandatory;
- platform fee 1.5% of the hammer + VAT, charged to the auction house (from `AdminBilling`).

## wf-13 Ownership transfer
**Screens:** `Ownership`, `OwnershipDocs`, `ClientServiceRequest` (company request)

- **Companies and post-auction only.** Individuals do not see this service in the app.
- Companies request it from `ClientServiceRequest` → «نقل ملكية». They pick the type and buyer; the required documents list updates per type. Post-auction transfers are created automatically by wf-12.
- The document checklist depends on the type. Each document has a submitter and a verification method (Nafath, Wathq, automatic, manual), and is required or optional (`OwnershipDocs`).
- **States:** `requested → documents_pending → documents_complete → submitted_to_authority → completed | rejected`.
- v1: the "submitted to authority" step is manual-assisted. The provider marks it and uploads the result.
- The request cannot move to `submitted` until every required document is verified.

---

## wf-14 Checkout, wallet and escrow (individuals)
**Screens:** `AppCheckout`

- **Summary:** price + VAT 15% (e.g. 150.00 + 22.50).
- **Wallet:** toggle "use wallet balance", which deducts up to the balance.
- **Methods:** Apple Pay, mada, STC Pay, card.
- **Cancellation policy** (shown in an expandable block):
  - free before driver assignment;
  - 25 SAR after assignment;
  - 75 SAR after the driver arrives.
- **Escrow note:** the money is held by Madar until the recipient confirms with OTP.
- **Success** → the order is placed (wf-04 from `placed`).
- A failed payment uses the "payment failed" state from `StatesShowcase`.

---

## wf-15 Company: bulk orders, approval chain, cost centres
**Screens:** `ClientBulk`, `ClientAccount`, `ClientInvoices`, `ClientOrders`, `ClientOrderDetail`, `ClientReports`

**Bulk upload:**
1. Excel template (one row per vehicle: VIN or plate, from, to, date, cost centre).
2. Row-level validation preview: OK, warning, error with reason.
3. Submit the valid rows as orders.

**Approval chain:**
- employee requests → branch manager → finance **above 5,000 SAR**.
- Approvers see a queue with approve/reject.
- An order that would exceed its cost-centre budget is **blocked** (setting).

**Credit account:**
- limit 150,000; terms 30 days;
- used, available, monthly statement, statement lines.
- Card for orders beyond the limit.

**Reports** (`ClientReports`): spend by service, by cost centre (with budget %), and provider performance (orders, on-time %, claims, average price), for this month / 3 months / year, with Excel export.

**Order detail** (`ClientOrderDetail`): timeline, pickup and delivery photos, documents (handover certificate, ZATCA invoice, vehicle file), amount and cost centre, claim window countdown, «فتح مطالبة», and «إعادة الطلب بنفس المسار».

---

## wf-16 Claims and disputes
**Screens:** `AppClaim`, `ClientClaims` (companies), `ProviderClaims` (provider response), `AdminClaims`, `ClientOrderDetail` («فتح مطالبة»)

1. **Opening.** The customer opens a claim **within 48h of completion**:
   - type;
   - damage zones;
   - photos;
   - amount (e.g. a workshop estimate).
2. **Evidence.** The platform builds the **pickup vs delivery photo comparison** by angle.
3. **Hold:** the requested amount is held from the provider's next payout until the decision.
4. **Provider response** (`ProviderClaims`): accept in full, dispute with evidence (their own pickup photos), or offer a partial settlement, all within 48h. With no response, the claim goes to decision with the available evidence. Auto-reminders are sent; if there is no response, the claim goes to decision.
5. **Admin decision:**
   - provider pays in full (amount deducted from the next payout and credited to the customer, as wallet credit for individuals or a credit note for companies);
   - split 50/50;
   - reject with a reason. The customer can escalate within 7 days.
6. The decision → ledger entries + notifications + audit.

---

## wf-17 Weekly settlement and platform invoices
**Screens:** `AdminFinance`, `ProviderFinance`

- **Every Sunday**, per provider:

  `gross completed (released from escrow) − platform fees (per service, or the monthly plan) − claim holds and approved claims − fees on off-platform manual orders = net`

  Demo: 98,400 − 1,725 − 1,200 = **95,475**.
- **Admin:** approves the payout. The gateway sends it to the provider's IBAN. The status is tracked by webhook.
- **Monthly:** platform-fee invoice to each provider (ZATCA-reported). Storage invoices to clients.
- **Refunds:** handled in the AdminFinance refunds tab, per the cancellation policy.

---

## wf-18 Entitlements in action
**Screens:** `ProviderServices`, `AdminEntitlements`, `StatesShowcase`

- **Turning a module on or off** updates the sidebar and API guards immediately.
- **Approaching a limit (≥85%)** shows the amber warning. **Reaching it** shows the "limit reached" state with "add pack" / "compare plans".
- **Add-ons** are added to the next invoice.
- **Admin overrides** need a reason and an expiry, and are audited.

---

## wf-19 Provider-created (manual) orders and customer directory
**Screens:** `ProviderNewOrder`, `ProviderCustomers`, `WarehouseIntake`, `WarehouseExits`, `ClientBulk` (approvals), `StatesShowcase`

Use cases: a customer walks into the warehouse; a vehicle is already on site with no order; a carrier takes a phone order.

**Entry points:**
- the sidebar «طلب يدوي جديد» (provider) / «طلب تخزين يدوي» (storage portal);
- WarehouseBays «+ طلب تخزين يدوي»;
- «طلب جديد لهذا العميل» in `ProviderCustomers`.

**Steps:**
1. **Service tab:** storage or transport. Only activated modules are shown.
2. **Customer**, one of three types:
   - **Registered company:** search by name, CR or `CO` code.
     - The order goes to the company for **confirmation**: it appears in `ClientBulk` → «بانتظار اعتمادي» as «طلب من المزوّد · تأكيدكم مطلوب».
     - Billing is on the company's Madar account after confirmation.
   - **Unregistered company:** name, CR, VAT number, contact person, phone, billing email.
     - The CR is verified via Wathq. An unverified CR blocks B2B tax invoices.
     - Optional **invitation** to join Madar. On registration, orders and vehicles are linked automatically by CR.
   - **Individual:** full name, national ID / iqama (stored encrypted, shown masked), phone, optional email.
     - **Consent OTP** to the customer's phone (Authentica). It is required before saving and confirms phone ownership, acceptance of the terms, and PDPL consent.
     - Optional app invitation. On signup the order links to the account by phone.
3. **Vehicle:**
   - VIN, auto-decoded against the catalog; brand, model, trim, year, body type, colour;
   - plate letters, digits and type, with a live `Plate` preview.
   - If the VIN or plate already belongs to another owner on the platform, **reject** the entry and ask for a transfer from the owner.
4. **Details:**
   - **Storage:** unit (daily / monthly / individual package), start date, expected duration, price from the provider's own rate table. A price override requires a reason and is shown to the customer.
   - **Transport:** from, to, slot, price from the city table.
5. **Billing:** see `04-money.md` → Manual orders.
6. **Summary:** the generated code (`ST…` / `TR…`), totals and VAT, the platform fee note, and a readiness checklist.
   - The CTA becomes «حفظ ومتابعة لجرد الدخول» (→ `WarehouseIntake`), «حفظ وإسناد سائق» (→ tracking) or «إرسال للشركة للتأكيد».

**Afterwards** the order is identical to any other: intake inspection, bay, timeline, monthly billing, exit with OTP to the customer's verified phone, invoices.

**Customer directory** (`ProviderCustomers`):
- tenant-scoped list of every customer the provider serves: registered companies, unregistered companies, manual individuals, app individuals;
- columns: verification, vehicles on site, amount due, membership status (registered / invited / not invited);
- detail panel: vehicles list, notes, «طلب جديد لهذا العميل», «إرسال دعوة».

## wf-20 Individual: reschedule or cancel an order
**Screens:** `AppOrders`, `AppOrderDetail`

- Before driver assignment the order shows «تغيير الموعد» (free; the carrier is notified) and «إلغاء الطلب».
- **Cancellation:**
  1. reason chips;
  2. the fee by stage from the policy (free → 25 → 75 + VAT);
  3. refund amount and method (original method in 3–5 business days, or wallet instantly);
  4. confirm → refund job + notification to the carrier.
- After pickup, cancellation is not offered. The order shows tracking only.
- Companies follow the same rules from `ClientOrderDetail`. Cancellation shows only while the order is cancellable.

## wf-21 Notifications
**Screens:** `AdminPolicies` (templates), `NotificationsCenter`, `AppNotifications`, `AccountSettings`

Every domain event in this file that involves a person maps to a template (`08-notifications.md`). Dispatch respects user preferences. Security and OTP messages cannot be turned off.

## wf-22 Wallet («رصيد مدار») and saved payment methods
**Screens:** `AppWallet`, `AppPaymentMethods`, `AppCheckout`, `AppProfile`

- The wallet is **store credit**, not a stored-value e-wallet. It is funded only by refunds and claim compensation; no top-up and no cash-out (this avoids a SAMA e-money licence). Record the legal review in `NOTES.md`.
- Balance = Σ ledger entries on the user's `wallet` account. The demo history reconciles: +350 (CL26AA02) + 143.75 (TR26AK12 refund after the 25 fee) − 143.75 (ST26AB40 extension) = **350.00**.
- «إعادة الرصيد لبطاقتي» creates a refund to the original payment method(s), FIFO by source payment, 3–5 business days. On account closure the balance is refunded automatically.
- Cards are tokenised at the payment gateway (3-D Secure on add). Madar stores only `token`, brand, last4 and expiry. One default method per user; Apple Pay is device-bound.
- Addresses: label, text, national short address (validated through the gateway's national-address adapter when available) or a map pin. One default.

## wf-23 Claim decision and appeal (individual side)
**Screens:** `AppClaim` → `AppClaimDecision`; admin side `AdminClaims`

1. After the decision (`claim.decided`) the claim shows the decision amount, the reasoning and the evidence pair.
2. The customer can **accept** → amount credited to the wallet (or the original method if chosen) and deducted from the provider's held amount; the rest of the hold is released; claim `closed`.
3. Or **appeal within 7 days** (reason chips + optional new evidence) → `appealed`; a second reviewer who did not take the first decision is assigned; answer within 5 business days; that decision is final inside the platform. The provider's hold stays until then.
4. No action for 7 days → the decision is accepted automatically.
- The demo screen shows **CL26AA05** at a later moment than the seed: partial compensation 600 of the 1,200 requested.

## wf-24 Storage auto-renewal failure
**Screens:** `AppStorageOrder` → `AppStorageRenewal`

- Packages renew automatically on the end date with the default method (demo: 850 + VAT = **977.50** on 2 December).
- On failure: `storage.renewal_failed` notification; **3-day grace** with the package still active; daily retry; the customer can pay with another method.
- After the grace: billing switches to the provider's **daily rate** (35 SAR/day for SUV in the demo) until paid.
- Exit is not authorised while an amount is due (exit OTP is not issued).
- After 60 days unpaid: formal notice and collection according to the terms. The platform never lets the provider dispose of the vehicle without a court order or written agreement.

## wf-25 Driver onboarding
**Screens:** `ProviderFleet` («+ دعوة سائق») → `DriverOnboarding` → `DriverTasks`

1. The provider enters the driver's name, ID/iqama, phone, assigned truck and branch. An SMS invite with a single-use link (72 h) is sent through Authentica.
2. The driver opens the app → OTP (demo code 7302) → confirms the details entered by the provider.
3. Uploads the licence (both sides, expiry captured), the ID and a selfie (the selfie is shown to the customer at pickup).
4. Grants permissions: location (required, **only while a task is active and the driver is online**), camera (required), notifications. Accepts driver terms.
5. Status `pending_review` until the provider approves the licence; then tasks can be assigned. Licence expiry 30 days ahead → reminder; expired → unassignable.

## wf-26 Support tickets and restricted impersonation
**Screens:** `SupportCenter` (client and provider portals, Topbar help), `AppSupport`, `AdminSupport`, `AdminAuditLog`

- Tickets (`SP…`) can be linked to an order, invoice or claim. Categories route to the right queue. First-response SLA: 2 working hours (Sun–Thu 8 am–10 pm); tickets on active orders first. Admin KPIs: open, SLA breached, first response, CSAT.
- In-app chat is the ticket thread. Internal notes are never visible to the customer. Macros insert canned replies.
- **Impersonation («عرض بصلاحية العميل»)**:
  - only from a ticket, with a mandatory reason shown to the customer;
  - read-only by default; «limited edit» needs a second admin's approval;
  - 30 minutes, then ends automatically; a yellow bar is shown throughout; the tenant owner gets an email;
  - never shows card data and can never approve payments, cancellations or bids;
  - start, every write and end are audit events (`IMP…` session id).
- A customer may pre-authorise read-only access in the ticket form.

## wf-27 Audit log
**Screens:** `AdminAuditLog`

- Append-only `audit_event`: actor (user, role, API key or system job), action, object code, tenant, IP/device, result, before/after diff, reason.
- Each row stores `hash = sha256(prev_hash + row)`; a nightly job verifies the chain. No update or delete grants exist, not even for super admin. Retention: 5 years.
- Logged at minimum: sign-ins and failures, lockouts, role changes, fee/policy changes, module approvals, settlements, claim holds, API-key rotation, impersonation, data exports.
- Signed CSV export (itself an audit event).

## wf-28 Tax invoice and account statement
**Screens:** `TaxInvoice` (B2B / B2C / platform fee), `AccountStatement`, links from `ClientInvoices`, `ClientAccount`, `ProviderFinance`, `AppProfile`

- Layout is a printable A4 page (794 × 1123 px). The same template produces the PDF; the preview toggle buttons are not printed.
- Required fields: seller and buyer with VAT and CR numbers and national address (B2B), invoice and supply dates, lines with unit price/taxable/VAT/total, totals, QR (TLV), UUID, ICV, PIH, ZATCA status (cleared for standard, reported for simplified).
- Monthly statement per company: opening balance, invoices, payments and credits, closing balance, aging buckets and per-cost-centre totals. Demo November: 26,310 + 38,570 − 26,460 = **38,420** (equals the used credit in `ClientAccount`).

## wf-29 Public pages: quote request, help, legal
**Screens:** `MarketingPricing`, `MarketingHelp`, `LegalPages`; leads land in `AdminSupport`

- **No public prices.** The pricing page describes plans and what affects the price, and collects a **quote request** (`QT…`): audience (provider / company / individual), contact, CR, services, volume, cities, notes.
- The request creates a lead in the sales queue (`AdminSupport`, category «طلب عرض سعر») with a 1-working-day SLA. Sales sends a written quote by email (plan, add-ons, payment terms, validity 14 days). On acceptance the admin creates the tenant invitation with the agreed plan and per-tenant prices (entitlement override in `AdminEntitlements`).
- Individuals are told prices are set per request by providers and shown in full before payment.
- Help: FAQ by audience + contact form (anonymous) → ticket. Logged-in users are pointed to portal tickets.
- Legal: terms, privacy (PDPL), cancellation/refund, auction terms; versioned with effective date; changes notified 30 days ahead; acceptance stored per user with version. **The text is a draft for design; it must be reviewed by a lawyer before launch.**
