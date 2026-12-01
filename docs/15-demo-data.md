# 15 — Canonical demo data (seed)

The screens tell **one consistent story**. Seed the database with exactly this data, so that:
- every screen renders with the same values as its design file;
- visual comparison against `screens/` is meaningful.

The full detail of each record is in the `<script>` of the screen that shows it. This file is the cross-screen index, so that the same entity has the same values everywhere.

> **Rule:** if two design files disagree on the same entity, report it in `NOTES.md`. Do not pick one silently.

## Tenants

| Code | Name | Type | Modules / notes |
|---|---|---|---|
| CO26AB02 | شركة الأفق لتأجير السيارات | company | Credit limit 150,000 (38,420 used), 30 days. Ops manager **نورة السبيعي**. Cost centres: فرع العليا, فرع الدمام, المركز الرئيسي, فرع جدة. |
| CO26AA05 | تأمين الخليج | company | Credit account |
| PV26AA03 | النقل الآمن للخدمات اللوجستية | provider | Transport + storage. Plan: professional. Owner **خالد المطيري**. Drivers: فهد العتيبي, سلمان القحطاني, محمد الشهري. |
| PV26AA07 | مستودعات الشرقية · فرع السلي | provider | Storage. Keeper **أحمد الزهراني**. |
| PV26AA12 | مزادات الخليج للمركبات | provider | Auction + ownership. Manager **سعد العنزي**. Buyer/seller commission 2.5% / 2.5%; listing fee 150. |
| PV26AB01 | ناقلات الحجاز | provider | Transport |
| — | مركز تقدير معتمد · الملز | assessment | Assessor **ماجد** |

## Platform staff

**وليد** (super-admin). Admin roles counts as in `AdminPolicies`.

## Individual persona: «عبدالله الغامدي» (US26AB12)

- **Phone:** +966 50 318 2218. Nafath-verified.
- **Wallet:** 350 SAR.
- **Deposit at مزادات الخليج:** 5,000 → bid cap 250,000.

**Cars (3):**

| Car | Plate | Status |
|---|---|---|
| هيونداي إلنترا 2022 (sedan, black, 47,300 km) | DRS 8812 | **At home.** Transport **TR26AM18** النرجس → الملز (النقل الآمن, paid 172.50, accepted, pickup today 2–4 pm). Listing request **AR26AA07** to مزادات الخليج (reserve 42,000; status: new, awaiting acceptance; proposed for the December event). Claim **CL26AA05** on **TR26AM09** (delivered yesterday 4:31 pm, driver سلمان القحطاني, rear-left door scratch, 1,200, awaiting provider, 31h left). Estimated value 47–52k. |
| شيفروليه تاهو 2022 | SAD 4410 | **In transit** **TR26AM02** النرجس → الدمام الشاطئ by **ناقلات الحجاز** (driver ياسر الحربي, closed flatbed), 1,138.50, ETA 4:30 pm. |
| هيونداي توسان 2023 | BKR 2207 | **In storage** **ST26AC31** at مستودعات الشرقية, bay **C-03**, package «مميّز» 850/month, ends 2 December. |

**Auctions:**
- leading on **باترول 2021** (lot 16, AU26AB21, 158,000, below reserve 165,000);
- outbid on **توسان 2023** (lot 15, AU26AB15, 73,500);
- won **كامري GLE 2024** in an earlier event (**AU26AA95**, 92,000, seller شركة الأفق) → paid → ownership transfer **OT26AA47** in progress (docs complete; plate HRD 5521).

## Company fleet (شركة الأفق): key vehicles

| Vehicle | Plate | Facts |
|---|---|---|
| كامري GLE 2024 · VH26AC19 · VIN 4T1B11HK5RU123456 | ABJ 1234 | **Storage ST26AC12** at bay **B-12** (daily since 12 Nov). **TR26AK31** (العليا → السلي, 180 + 27 = 207, delivered 12 Nov 08:51, certificate HC26AA09). **Claim CL26AA03** opened 13 Nov (rear bumper scratch, 1,200): the provider did not answer, so it is **awaiting the admin decision**, and **1,200 is held** in النقل الآمن's settlement. Today: assessment trip **TR26AK47** (warehouse → assessment → warehouse). |
| كامري GLE 2024 (consigned) · VIN 4T1B11HK8RU204417 | LTD 6630 | Lot **AU26AB14** (lot 14), at bay **B-14** (shown from the warehouse), inspection 9.1, opening 62,000, reserve 88,000, high **87,000** (42 bids), closes 9:05 pm. |
| توسان 2023 | KZD 5580 | Lot **AU26AB15** (lot 15), bay **C-04**, reserve 71,000, high **73,500** (28 bids). |
| تاهو 2020 | — | **AU26AB11**: below reserve (112,000 vs 118,000); the seller decision is pending. |
| هايلكس 2022 | TNR 3307 | **TR26AM05** الرياض → الدمام (ناقلات الحجاز, 1,138.50, in progress) |
| إلنترا 2022 | NSR 4120 | **TR26AJ88** الرياض → القصيم (ساحة الجنوب, 747.50, delivered 18 Nov): the claimable demo order for `ClientClaims` (new claim **CL26AA06**) |

## Live auction event: «مزاد سيارات التأجير · نوفمبر» (مزادات الخليج)

- 42 lots, 318 registered bidders, staggered close from 21:05.
- Lots 14–19 as in `AuctionLive`.
- Suspicious-pattern alert on lot 14.

## Claims (canonical)

| Code | Order | Parties | Status |
|---|---|---|---|
| CL26AA01 | — | تأمين الخليج ← ساحة الجنوب | rejected |
| CL26AA02 | — | individual ← مستودعات الشرقية | compensated 350 |
| CL26AA03 | TR26AK31 | شركة الأفق ← النقل الآمن | awaiting decision, 1,200 held |
| CL26AA04 | — | individual ← ناقلات الحجاز | new |
| CL26AA05 | TR26AM09 | عبدالله الغامدي ← النقل الآمن | awaiting provider |

## Support, wallet and documents

- Wallet of US26AB12: **350.00** (see wf-22 history). Cards: Apple Pay (default), مدى •• 4410, STC Pay. Addresses: المنزل RNHA2917 (default), العمل RMLA6634, استراحة الدمام (pin).
- Tickets: **SP26AC62** شركة الأفق, invoice IN26AC31 not in the November statement (dated 1 Dec UTC → December statement); **SP26AC71** US26AB12, TR26AM02 driver late; **SP26AC58** مزادات الخليج licence update; **SP26AC30** closed deposit refund; client history SP26AB90, SP26AB01.
- Quote request **QT26AA14**: سطحات العمري (CR 4030512276), Jeddah, 6 drivers, transport, plan احترافية requested.
- Impersonation session **IMP-7731** on CO26AB02, read-only, 10:42–11:12.
- Driver invite: فهد بن سعد العتيبي (US26AF12), hydraulic flatbed **RSD 4721** (ر س د), branch السلي, licence expires 14 March 2028 (as in `ProviderFleet`).
- Storage renewal: ST26AC31, 977.50 due 2 December, grace to 5 December, daily 35.
- Settlement id for the demo week: **SE26AW47** (95,475).
- Statement **STM-CO26AB02-2611** and payment reference **PAY-2611-02** are derived document references, not platform IDs.

## Platform fees (`AdminBilling`)

| Service | Fee |
|---|---|
| Transport | 15 |
| Assessment trip | 10 |
| Storage | 5% |
| Auction | 1.5% |
| Ownership | 20 |

VAT is added on top of each. The monthly alternative is 1,200 SAR.

## Manual-order demo (`ProviderNewOrder`, `ProviderCustomers`)

- External company **مؤسسة الريان لتأجير السيارات** (EX-0007): 4 cars on site, 2,415 due, invited.
- Manual individual **سلطان بن فهد العنزي** (EX-0011): consent OTP at 09:42; إلنترا 2022 RKB 7340; new order **ST26AC45**.
- Unverified external **ورشة الجزيرة للصيانة**.
- Customer codes for unregistered customers use the provider-scoped format `EX-0000`. They are not platform IDs.
