# 04 — Money, pricing, VAT, escrow, settlement

## Units and rounding

- Store **integer halalas** (`bigint`).
- VAT is 15%:

  `vat = round_half_up(net × 15 / 100)`

  It is computed per line, then summed.
- Prices can be configured as VAT-inclusive or exclusive per price list (`vat_inclusive`). The UI shows both columns when "VAT" is on (`ProviderPricing`).
- Display: `1,200 ر.س` (Western digits, thousands separator, `ر.س` after the number). Decimals only when non-zero or in invoices (`172.50 ر.س`).

## Who pays what

| Item | Payer | Payee | Example (from design) |
|---|---|---|---|
| Service price | customer | provider (via escrow) | Transport 150 + VAT 22.50 = 172.50 |
| Platform fee per order (per service, set in `AdminBilling`) | provider | Madar | **Transport:** 15 + VAT = **17.25** per order (provider net on a 150 order = 132.75). **Assessment trip:** 10 + VAT. **Storage:** 5% of storage revenue + VAT. **Auction:** 1.5% of the hammer price + VAT, charged to the auction house, **never** to the seller. **Ownership transfer:** 20 + VAT. Each fee is fixed or percentage, as the admin configures it. |
| Platform monthly plan | provider | Madar | 1,200 SAR/month instead of per-order fees (the admin decides which models are offered: per order, monthly, or both, in `AdminBilling`) |
| Add-ons | provider | Madar | e.g. 10 extra drivers 250/month; 1,000-SMS pack 90 |
| Cancellation fee | customer | provider (minus fee) | 0 / 25 / 75 by stage |
| Auction deposit | bidder | held | 2,000 (band 50k–150k) |
| Buyer commission | buyer | auction house | 2.5% of the hammer + VAT |
| Seller commission | seller | auction house | 2.5% of the hammer + VAT |
| Listing fee (individual) | seller | auction house | 150 |
| Claim compensation | provider | customer | Decided amount, deducted from the payout |

**Visibility of the platform fee:**
- configurable (`AdminBilling`);
- default: shown to the provider and the admin;
- hidden from customers.

## Claim holds

When a claim is opened, the **requested amount is held** from the provider's next payout ("محجوز لمطالبة قيد القرار" in `ProviderFinance`; "محجوز لمطالبات" in `AdminFinance`).
- After the decision, the hold is either deducted (credited to the customer) or released to the provider.
- The demo week: 98,400 − 1,725 fees − **1,200 held for CL26AA03** = 95,475.

## Manual (provider-created) orders

These are orders created by the provider in `ProviderNewOrder` for walk-in customers or vehicles already on site.
- **Registered company:** the order is billed to the company's Madar account, but **only after the company confirms it** (it appears in the company's approvals queue). Nothing accrues before confirmation.
- **Unregistered company / individual**, three payment options:
  1. **Madar payment link** (SMS): normal escrow.
  2. **Pay at exit / at delivery**: the exit (OTP) is blocked until paid.
  3. **Bank transfer / cash recorded manually**: proof attached; the invoice is still issued by the platform (ZATCA).
- **Platform fees apply to manual orders like any order.** For off-platform payments (option 3) the fee cannot come from escrow: it is **netted from the provider's next payout**, and if the payout is insufficient, invoiced monthly.

## Escrow ledger (double entry)

| Moment | Entry |
|---|---|
| Checkout captured | Dr `gateway_clearing` / Cr `escrow:order` |
| Delivered (OTP confirmed) | Dr `escrow:order` / Cr `provider_payable:PV`, and Dr `provider_payable:PV` / Cr `platform_revenue` + `vat_output` for the fee |
| Claim decided | Dr `provider_payable:PV` / Cr `customer_wallet` (or `credit_note`) |
| Payout sent | Dr `provider_payable:PV` / Cr `gateway_clearing` |
| Refund | Reverse of capture minus the cancellation fee |

- Balances are always derived from entries.
- Nightly reconciliation compares the ledger against gateway settlement reports. Mismatches go to an admin queue.

## Wallet (individuals)

- Shown as «رصيد مدار». It is **store credit**: funded only by refunds and claim compensation. No top-up, no cash-out (no SAMA e-money licence needed). Refund to the original card on request or on account closure.
- It can pay all or part of an order (`AppCheckout` toggle).
- Screens and rules: `AppWallet`, wf-22.

## Company credit

- `credit_account.limit` with terms (30 days).
- Orders on credit increase `used` and add statement lines.
- The monthly statement is issued on the last day. Payment is due within the terms.
- **Over the limit:**
  - block, unless a card on file is set for the excess;
  - **cost-centre budgets** can block orders (setting).

## Invoicing and ZATCA (Fatoora phase 2)

- Each customer order produces an invoice (`IN…`):
  - B2C simplified for individuals;
  - B2B standard for companies;
  - monthly storage invoices for companies;
  - monthly platform-fee invoices for providers;
  - credit notes for refunds and claims.
- Every invoice goes through `gateway /v1/einvoice/report` (simplified) or `/clear` (standard). It stores the UUID, hash chain, QR (TLV) and status.
- PDFs follow `TaxInvoice.dc.html` (A4, three variants: B2B standard, B2C simplified, platform fee) and `AccountStatement.dc.html`. See wf-28.
- **Marketplace model** (to confirm with the accountant): does the provider invoice the customer, with Madar invoicing only its fee? Or does Madar invoice everything? Build the invoice issuer as configurable per service; the default is **provider-issued service invoice + Madar fee invoice**. Record the decision in `NOTES.md`.

## Weekly settlement

- **Job:** Sunday 06:00 Riyadh.
- **Per provider:** completed and released orders for the week, minus fees, minus approved claims, minus refunds charged to the provider. The result is a draft payout.
- **Admin:**
  - reviews it in `AdminFinance` → «تسويات المزوّدين»;
  - approves;
  - sends it to the gateway, with idempotency key `settlement_id`.
- The provider sees the statement in `ProviderFinance`; it must reconcile to the cent.

## Storage renewal failure

Auto-renewal charge → failure → 3-day grace → daily rate until paid → exit blocked while due → collection after 60 days. See wf-24.

## Public pricing

The website shows **no prices**. Provider plans, add-ons and per-tenant fees are agreed through a quote (wf-29) and set in `AdminEntitlements` / `AdminBilling`. The plan prices in `AdminEntitlements` are internal list prices for sales, never shown publicly.
