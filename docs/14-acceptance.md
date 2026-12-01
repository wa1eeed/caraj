# 14 — Acceptance criteria

A phase is done only when **all** of the following pass for its screens and workflows.

## A. Visual fidelity (per screen)

1. Run the app with seed data matching the design demo data. Seed with the same names, codes, plates and amounts as in each `.dc.html` script.
2. `python3 tools/visual-diff.py --base screens --build <your screenshots dir>`:
   - Screenshots are taken at the same viewport as the board (1440 wide for pages, 390×844 for app screens). The tool lists the size of each.
   - Pass threshold: **≤ 2% of pixels differ** after a 1px anti-alias tolerance.
   - Text differences caused by the font are expected (the PNGs use a fallback font). For any screen above threshold, attach the diff image and explain each difference in `NOTES.md`.
3. Manual checklist per screen:
   - [ ] every string identical to the design file;
   - [ ] the same sections in the same order;
   - [ ] the same controls (type, size, state);
   - [ ] the same colours and status tones;
   - [ ] RTL correct;
   - [ ] LTR islands (IDs, plates, phones) correct;
   - [ ] works at phone width (dashboard pages reflow as in the design's flex-wrap rules);
   - [ ] every interactive behaviour in the file's `<script>` reproduced (tabs, toggles, totals, enable/disable rules, state flows);
   - [ ] empty, loading and error states use the unified state components.

## B. Workflow E2E (Playwright, per `03-workflows.md`)

| Test | Must prove |
|---|---|
| wf-01 | Submit stays disabled until 7 documents and the contract are done; activation stays disabled until all documents are approved; modules appear in the sidebar after activation. |
| wf-02 | OTP signup; wrong code error; lockout after 5; password reset link single-use and expires after 30 min; other sessions revoked. |
| wf-04 | Multi-stop order → quote = Σ legs; offer expires after 15 min; assignment; 6 pickup photos required; handover needs OTP **and** signature; certificate PDF generated with QR; escrow released on confirmation only. |
| wf-05 | Route ending at the origin warehouse → temporary exit + re-intake into the same bay; route ending elsewhere → permanent exit + bay freed; assessment estimate attached to the vehicle file. |
| wf-06/07 | Intake requires VIN+plate match, checklist, 8 photos, bay; exit requires OTP; monthly billing totals = Σ vehicles × days × rate. |
| wf-08 (menus) | Activating a module adds exactly its menu group and pages; deactivating removes them; licensed modules go off → review → on only after admin approval; pages of inactive modules return 403 / feature-locked. |
| wf-08 | Auction module cannot be activated until licence, location, IBAN and terms are approved; pricing outside platform caps is rejected; after activation the auction sidebar group and public listing appear. |
| wf-09 | Lots from the 3 sources carry the correct source tag; a lot cannot be published until the readiness checklist passes; a lot in a Madar warehouse is not moved until sold. |
| wf-10 | Staggered closing; anti-snipe extension; bid retraction requires a reason and writes audit; pause/resume. |
| wf-11 | Bid blocked without KYC + deposit (individual) or Wathq + credit (company); cap = deposit × 50; company bids > 100,000 wait for approval; outbid notification. |
| wf-12 | Below reserve → seller decision (24h); sold → 48h payment; OT auto-created; delivery by OTP; seller paid only after delivery = hammer − (2.5% + VAT); the 1.5% + VAT platform fee is charged to the auction house; default forfeits the deposit and offers to the 2nd bidder. |
| wf-19 | Manual order: individual cannot be saved without the consent OTP; unregistered company without a verified CR blocks B2B invoices; registered company orders accrue nothing until confirmed in their approvals; a VIN/plate owned by another customer is rejected; a price override needs a reason; platform fee recorded for manual orders and netted for off-platform payments; on signup with the same phone/CR, past orders link automatically. |
| wf-20 | Reschedule free before assignment; cancellation fee by stage 0/25/75 + VAT and refund amount = paid − fee; no cancel after pickup. |
| wf-13 | Transfer cannot be submitted until required documents are verified; not visible to individuals. |
| wf-14 | 150 + 22.50 = 172.50; wallet partial payment; cancellation fees 0/25/75 by stage. |
| wf-15 | Bulk Excel validation per row; order > 5,000 goes through finance approval; cost-centre budget block. |
| wf-16 | Claim only within 48h; photo pairs by angle; decision amounts flow to the ledger and the payout. |
| wf-17 | Provider statement reconciles: 98,400 − 1,725 − 1,200 (held for CL26AA03) = 95,475 for the demo week; the hold is released or deducted after the decision. |
| wf-22 | Wallet balance equals the ledger sum; no top-up or cash-out path exists; refund-to-card goes to original methods FIFO; no PAN in the database. |
| wf-23 | Accept credits the wallet and closes the claim; appeal only within 7 days and assigned to a different reviewer; auto-accept after 7 days; hold kept until final. |
| wf-24 | Failed renewal → 3-day grace with retries → daily rate; exit OTP refused while an amount is due. |
| wf-25 | Invite link single-use and expires in 72 h; tasks cannot be assigned before licence approval; location is not sent while offline. |
| wf-26 | Impersonation impossible without a ticket and reason; read-only blocks every write; auto-ends at 30 min; owner emailed; audit rows for start, actions, end. |
| wf-27 | No UPDATE/DELETE grant on `audit_event`; hash chain verifies; every listed sensitive action produces a row. |
| wf-28 | Invoice PDF matches `TaxInvoice` for all 3 variants; QR decodes to valid TLV; statement closing = opening + invoices − credits. |
| wf-29 | No price appears on public pages; a quote request creates a `QT…` lead in the admin queue; legal acceptance stored with version. |
| wf-18 | Module off → sidebar item and API 403; limit at 85% → warning; 100% → blocked with the limit-reached state; override expires. |

## C. Platform

- [ ] Database: `db/tools/rebuild.sh` passes on a clean Postgres 16 (migrations + seed + 43 invariant tests); the Drizzle schema matches the database (no drift).
- [ ] Files: uploads only through presigned R2 URLs; nothing readable without a signed GET issued after an RLS check; infected files never become `ready`.
- [ ] Maps: both MapLibre styles match the map drawings in `ProviderTracking` / `AppTrack` (visual diff on the map area ≤ 5%); OSM attribution visible; no requests to public OSM tile servers.
- [ ] Email: every Resend template matches `EmailTemplates`; bounces and complaints update `outbound_messages`; the password-reset link is single-use and expires after 30 min.
- [ ] RLS: an automated test per tenant-scoped table proves cross-tenant reads and writes fail.
- [ ] IDs: format, I/O excluded, no reuse, overflow to 3 digits.
- [ ] Money: integer halalas, VAT rounding tests, ledger always balances.
- [ ] Gateway: every vendor call logged with `gw_` id; retries and idempotency proven with the mock adapters; webhook processed exactly once.
- [ ] Entitlements: resolution order plan → add-ons → override → module.
- [ ] Notifications: security and OTP messages cannot be disabled; preferences respected; quiet hours.
- [ ] Accessibility: axe-core with no serious violations on every screen.
- [ ] Performance: dashboard pages under 2.5s LCP on 4G profile; tracking updates under 2s end to end.
