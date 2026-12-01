# 07 — API Gateway (integrations)

**Screen:** `AdminIntegrations` (connectors, route policies, webhooks, call log)

## Principle

Feature modules call **internal routes** such as `POST /v1/otp/send` on the gateway module. The gateway picks the configured **adapter** for that capability, applies the policy, calls the vendor, normalises the response and logs everything. **Swapping a vendor changes one adapter.**

```
feature module → gateway.call('otp.send', payload, {idempotencyKey})
   → policy (auth, rate limit, timeout, retry, fallback, idempotency)
   → adapter (Authentica | …)
   → normalized result + gw_ correlation id
   → gateway_call_log
```

## Capabilities and adapters

| Capability | Internal route | v1 adapter | Notes |
|---|---|---|---|
| OTP send / verify | `/v1/otp/send`, `/v1/otp/verify` | **Authentica** (authentica.sa) | 4-digit codes; purposes: login, signup, mfa, handover, phone_change. Rate limit: 5 per phone per 10 min; 5 verify attempts. |
| SMS (transactional) | `/v1/sms` | **Authentica** | Templates from `notification_template`; sender ID «Madar». Counts against `sms.monthly`. |
| Email | `/v1/email/send` | **Resend** (resend.com) | Notifications, password recovery, invoices and statements. Domain `madar.sa` (SPF/DKIM/DMARC). Webhooks: delivered, bounced, complained. |
| Payments | `/v1/payments`, `/v1/refunds`, `/v1/payouts` | **TBD**: build `PaymentAdapter` + `MockPaymentAdapter` | Methods: mada, Apple Pay, STC Pay, cards. Webhook `payment.captured`/`refunded` is the source of truth. |
| E-invoicing | `/v1/einvoice/report`, `/clear` | ZATCA Fatoora | Onboarding (CSID) per environment; queue + 5 retries over 24h. |
| Company verification | `/v1/kyb/cr/{number}` | Wathq | Fallback: manual review. |
| Address verification | `/v1/address/verify` | National Address | |
| Identity / e-signature | `/v1/identity/nafath` | Nafath | Bidder KYC; contract signature. |
| Files | `/v1/files/presign`, `/v1/files/complete`, `/v1/files/sign-get`, `/v1/files/delete` | **Cloudflare R2** (S3-compatible API) | Vehicle photos, documents, signatures, invoice PDF/XML, certificates, reports, exports. Private buckets; browsers and apps upload with presigned PUT and read with short-lived signed GET. See «Files on R2» below. |
| Geocoding | `/v1/geo/geocode`, `/v1/geo/reverse`, `/v1/geo/search` | **OpenStreetMap · Nominatim** (self-hosted, Saudi extract) | Address search in order forms, reverse geocode for map pins, `AdminLocations`. Arabic first (`accept-language=ar`, `countrycodes=sa`). |
| Routing | `/v1/geo/route`, `/v1/geo/matrix`, `/v1/geo/eta` | **OpenStreetMap · OSRM** (self-hosted, car profile) | Distances and durations for quotes, multi-stop routes, ETA in tracking, driver sorting. |
| Map tiles | `/v1/geo/style/{name}` (style JSON only) | **OpenStreetMap vector tiles** (Protomaps PMTiles of Saudi Arabia, stored on R2, served through Cloudflare) | Rendered with MapLibre GL (web) and MapLibre React Native (Expo). Two styles drawn from the design: `madar-light` and `madar-dark`. See «Maps on OpenStreetMap» below. |
| Push | `/v1/push` | Expo Push / FCM / APNs | |

## Adapter interface (TypeScript)

```ts
interface OtpAdapter {
  send(i: { phone: string; purpose: OtpPurpose; locale: 'ar' }): Promise<{ ref: string; expiresAt: Date }>
  verify(i: { ref: string; code: string }): Promise<{ ok: boolean; attemptsLeft: number }>
}
interface EmailAdapter {
  send(i: { to: string; template: TemplateKey; data: Record<string, string>; attachments?: FileRef[] }): Promise<{ id: string }>
}
interface FilesAdapter {           // Cloudflare R2 (S3 API: endpoint https://<account>.r2.cloudflarestorage.com, region "auto")
  presignPut(i: { bucket: Bucket; key: string; contentType: string; maxBytes: number; ttlSec: number }): Promise<{ url: string; headers: Record<string, string> }>
  head(i: { bucket: Bucket; key: string }): Promise<{ size: number; etag: string; contentType: string } | null>
  presignGet(i: { bucket: Bucket; key: string; ttlSec: number; downloadName?: string }): Promise<{ url: string }>
  put(i: { bucket: Bucket; key: string; body: Uint8Array; contentType: string }): Promise<void>   // server-generated PDFs, variants
  delete(i: { bucket: Bucket; key: string }): Promise<void>
}
interface GeoAdapter {             // Nominatim + OSRM
  geocode(i: { q: string; city?: string; limit?: number }): Promise<Array<{ label: string; lat: number; lng: number; osmRef: string }>>
  reverse(i: { lat: number; lng: number }): Promise<{ label: string; district?: string; city?: string }>
  route(i: { points: Array<{ lat: number; lng: number }> }): Promise<{ distanceM: number; durationS: number; legs: Array<{ distanceM: number; durationS: number }>; polyline: string }>
  matrix(i: { sources: LatLng[]; destinations: LatLng[] }): Promise<{ durationsS: number[][]; distancesM: number[][] }>
}
interface PaymentAdapter {
  createPayment(i: { orderId: string; amountMinor: number; method: PayMethod; returnUrl: string }): Promise<{ id: string; redirectUrl?: string }>
  refund(i: { paymentId: string; amountMinor: number; reason: string }): Promise<{ id: string }>
  payout(i: { settlementId: string; iban: string; amountMinor: number; beneficiary: string }): Promise<{ id: string }>
  verifyWebhook(headers: Headers, body: string): WebhookEvent
}
```

Every adapter ships with a **mock** used in dev, CI and E2E, so workflows run without credentials.

## Route policies (seed values from the design)

| Route | Vendor | Rate limit | Timeout | Retry | Fallback | Idempotency key |
|---|---|---|---|---|---|---|
| /v1/otp/send | Authentica | 5 per number / 10 min | 8s | 2× exponential | — | phone + purpose |
| /v1/otp/verify | Authentica | 5 attempts per code | 5s | no | — | otp_id |
| /v1/sms | Authentica | 100/min per tenant | 8s | 3× | queue | message_id |
| /v1/email/send | Resend | 300/min | 10s | 3× | queue | template + entity |
| /v1/payments | payment | — | 20s | no (webhook confirms) | — | order_id |
| /v1/payouts | payment | weekly batch | 60s | manual after review | — | settlement_id |
| /v1/einvoice/report | ZATCA | — | 30s | 5× within 24h | queue | invoice_uuid |
| /v1/kyb/cr/{n} | Wathq | 20/min | 15s | 2× | manual review | cr_number |
| /v1/files/presign | R2 | 600/min per user | 3s | 1× | — | file_id |
| /v1/files/sign-get | R2 | 1,200/min per user | 2s | 1× | — | — |
| /v1/geo/geocode | Nominatim | 10/s | 4s | 1× | manual map pin | query hash (cached 30 days) |
| /v1/geo/reverse | Nominatim | 10/s | 4s | 1× | — | lat,lng rounded to 5 dp (cached) |
| /v1/geo/route | OSRM | 50/s | 3s | 1× | straight line × 1.3 (flagged as estimate) | coordinates hash (cached 24h) |
| /v1/geo/matrix | OSRM | 10/s | 5s | 1× | — | coordinates hash |

The same values are seeded in `gateway_route_policies` (`db/seed.sql`).

## Webhooks

- Endpoint: `/api/v1/webhooks/{vendor}`.
- Verify the signature, then store it raw (`gateway_webhook`).
- Process **exactly once** (unique vendor event id), then emit a domain event.

## Call log

`gateway_call_log` stores:
- `gw_` id, time, route, vendor, tenant, HTTP status, duration, attempt number;
- request and response **with secrets and PII redacted**.

It is visible to the admin with filters (`AdminIntegrations` → سجل الاستدعاءات). Keep it for 90 days.

## Secrets

- Per environment in the secret manager. Rotatable without deploy.
- The admin UI only shows status and masked key suffixes («الإعدادات والمفاتيح» opens a drawer to set or rotate keys; values are write-only).

## Files on R2

**Buckets** (one set per environment, prefixed: `dev-`, `stg-`, none in production):

| Bucket | Content | Access |
|---|---|---|
| `madar-private` | vehicle photos, handover/intake/claim evidence, signatures, avatars | signed GET only (5 min) |
| `madar-documents` | onboarding documents, IDs, licences, invoice PDF + XML, statements, certificates, quotes, exports | signed GET only (5 min); lifecycle per retention rule |
| `madar-public` | tenant logos, public marketing assets, map tiles (`maps/saudi.pmtiles`) | public through Cloudflare (custom domain `cdn.madar.sa`) |

**Object keys:** `{kind}/{tenantCode|userCode|platform}/{yyyy}/{mm}/{fileId}.{ext}`, e.g. `vehicle_photo/PV26AA03/2026/11/5c1e….jpg`. Never put names, phones or plates in keys.

**Upload flow** (all clients):
1. `POST /api/v1/files` with `{kind, contentType, size, sha256}` → the API checks permission and limits (images ≤ 15 MB, PDF ≤ 20 MB), creates a `files` row (`pending`) and returns a presigned PUT (10 min).
2. The client uploads directly to R2. The driver app queues uploads offline and retries.
3. `POST /api/v1/files/{id}/complete` → the API `head`s the object, checks size and hash, sets `scanning`, and enqueues `files.process`.
4. Job `files.process`: virus scan (ClamAV sidecar), strip EXIF except `taken_at` and GPS for evidence photos, write variants (`thumb` 320 px, `md` 1280 px, WebP) with `put`, then set `ready`. Infected → `infected`, object deleted, uploader notified.
5. Domain rows (`photos`, `application_documents`, `claim_evidence` …) reference `files.id` only.

**Reading:** the API returns signed GET URLs only after the caller passes RLS on the parent row (`files` policies in `0007`). Server-rendered PDFs (invoices, certificates, statements) are written by jobs with `put` into `madar-documents`.

**Retention:** invoices, statements and ledger documents 10 years (ZATCA / commercial law); evidence photos 2 years after the order closes, unless a claim is open; IDs and licences until the account closes plus 1 year; exports 7 days.

## Maps on OpenStreetMap

- **Tiles:** a Protomaps PMTiles extract of Saudi Arabia (OSM data, vector) stored at `madar-public/maps/saudi.pmtiles`, refreshed monthly by a job. Web uses `maplibre-gl` + the `pmtiles` protocol; Expo uses `@maplibre/maplibre-react-native`. Do not use the public `tile.openstreetmap.org` servers in production (their usage policy forbids it).
- **Styles** live in `packages/ui/maps/` and copy the design's map drawings:
  - `madar-dark` (operations: `ProviderTracking`): land `#0B1620`; minor roads `#1F2C37`, `#22303C`; major roads `#2F4352`, `#2C3E4D`; active route `#F2B33D`; labels `#8FA1AD`.
  - `madar-light` (customer: `AppTrack`, `AppTransport`, `AdminLocations`, order forms): land `#F6F4EF`; roads `#D3DBD5` / `#D6DDD8`; secondary `#9FB7AE`; route `#0F5C4D`; vehicle marker `#0E1B24`.
  - Markers, the truck pin and the route line are the same SVGs as in the design.
  - Arabic labels: `name:ar` first, then `name`. Use the design fonts (IBM Plex Sans Arabic glyphs served as a glyph PBF set from `madar-public/maps/fonts/`).
  - Attribution «© OpenStreetMap contributors» must stay visible (small, bottom-left in RTL).
- **Geocoding and routing:** self-hosted Nominatim and OSRM containers built from the Geofabrik GCC-states extract, refreshed monthly. Both are internal-only; clients reach them only through the gateway routes above.
- **Location in tracking:** drivers send points every 10 s over WebSocket (`/tracking`) while a task is active and they are online. ETA = OSRM duration from the last point to the next stop, recalculated each minute.

## Email on Resend

- **Domain:** `madar.sa` verified in Resend with SPF, DKIM and DMARC (`p=quarantine` after warm-up). Sender `مدار <noreply@madar.sa>`, reply-to `help@madar.sa`.
- **Templates:** React Email components in `packages/emails`, one per layout in `EmailTemplates.dc.html` (password reset, order placed, invoice issued, settlement sent) plus the other email events in `08-notifications.md`. RTL, 600 px, the design's header bar and single CTA. Rendered to HTML by the API and sent with `EmailAdapter.send`.
- **Attachments:** invoice PDF and XML, statements. The gateway reads them from R2 and attaches them (or links with a 7-day signed URL above 10 MB).
- **Webhooks** (`/api/v1/webhooks/resend`, Svix signature): `email.delivered`, `email.bounced`, `email.complained`, `email.delivery_delayed` → update `outbound_messages`. A hard bounce marks the address unverified and shows a warning in `AccountSettings`.
- **Password recovery:** `password_resets` token (32 random bytes, stored hashed), link valid 30 min, single use; all other sessions are revoked after the reset (wf-02).
