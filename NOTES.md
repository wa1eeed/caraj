# NOTES.md — decisions, deviations, open questions

Claude Code: keep this file updated at the end of every phase.

## Open questions (owner to answer)
- [ ] Payment gateway vendor (adapter interface fixed in docs/07). Until then: MockPaymentAdapter.
- [ ] Invoice issuer model (provider-issued service invoice + Madar fee invoice, or Madar issues all). Default: the former.
- [ ] Authentica sender ID + approved SMS templates; Resend domain DNS for madar.sa.
- [ ] ZATCA production onboarding (CSID).
- [ ] Nafath / Wathq / National Address credentials.
- [ ] Ownership transfer integration route (Absher/Elm). v1 = manual-assisted.
- [ ] Company bid approval threshold (design: 100,000 → CFO) and credit-backed deposits for companies.
- [ ] Anti-sniping window for auctions (default 2 min / +2 min).

## Decisions log
| Date | Decision | Why |
|---|---|---|
| design | Platform fee per service (transport 15, assessment 10, storage 5%, auction 1.5% on the auction house, ownership 20) + VAT | AdminBilling is the source |
| design | Open claims hold the requested amount from the provider payout until decided | Protects the customer without punishing the provider early |
| design | Provider-created orders for registered companies require company confirmation before accruing | Prevents unilateral billing |
| design | Manual individuals must confirm by consent OTP before the order is saved | Phone ownership + PDPL consent |

## Deviations from the design (must be justified)
| Screen | Difference | Reason | Approved by |
|---|---|---|---|

## Decisions added in the completion round (Dec 2026)
- Public pricing: **quote request only**, no prices on the website (owner's decision). Plan prices in `AdminEntitlements` are internal list prices.
- Wallet = store credit only (refunds + claim compensation). No top-up/cash-out until a SAMA review says otherwise.
- Legal page texts are design drafts; a Saudi lawyer must review them before launch.
- English UI: not in the first release; keep all strings in i18n files (`ar` only) so `en` can be added without code changes.

## Database and integrations (Dec 2026)
- Database delivered as SQL migrations (`db/`), tested on PostgreSQL 16.15: 114 tables, 287 FKs, RLS on all tenant data, 43 invariant tests passing.
- Integrations confirmed by the owner, all through the API Gateway: OpenStreetMap (MapLibre + self-hosted PMTiles, Nominatim, OSRM), Cloudflare R2 (files), Resend (email). Authentica (OTP/SMS) as decided earlier.
- Two tenants were added to the seed because screens reference them without a code: «ساحة الجنوب» PV26AB05 (TR26AJ88, CL26AA01) and the assessment centre «مركز تقدير معتمد · الملز» PV26AA15 (provider with the assessment module).
- Claims CL26AA01, CL26AA02 and CL26AA04 have no order in the design, so they are not seeded as rows; CL26AA02 appears only as the wallet compensation entry. Add stub orders if a screen needs them as rows.
- Data residency: Cloudflare R2 has no in-Kingdom region. Confirm with the owner/legal that storing photos and documents on R2 meets PDPL (options: R2 with a jurisdiction setting plus a transfer assessment, or an in-Kingdom S3-compatible store behind the same FilesAdapter).
