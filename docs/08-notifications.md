# 08 — Notifications

**Screens:** `AdminPolicies` (templates and channels), `NotificationsCenter` (web inbox), `AppNotifications`, `AccountSettings` (preferences), `AppProfile` (toggles)

## Channels

| Channel | Delivered via |
|---|---|
| In-app (web) | inbox |
| Push (apps) | Expo/FCM/APNs |
| SMS | Authentica |
| Email | Resend |
| WhatsApp | (template column exists in the admin; adapter **post-launch**) |

## Rules

- Each event has templates per channel with `{placeholders}`. Use the exact Arabic from `AdminPolicies` for the seeded ones.
- Users choose channels per event category. Defaults are below.
- **OTP and security messages cannot be disabled.** They are greyed out in the UI.
- Every notification links to the entity screen (CTA column in the inbox).
- SMS counts against the tenant's `sms.monthly` entitlement. If it is exhausted, fall back to in-app and email, and show the limit state to the tenant owner.
- Quiet hours for non-urgent SMS: 22:00–07:00 Riyadh (queue them).

## Event catalogue (seed)

| Event | Recipient | In-app | SMS | Email | Push | Template (SMS / short) |
|---|---|---|---|---|---|---|
| order.placed | customer | ✓ | ✓ | ✓ | ✓ | أهلاً {الاسم}، استلمنا طلبك {رقم_الطلب} لسيارتك {اللوحة}. تابعه من هنا: {الرابط} |
| order.assigned | customer | ✓ | ✓ | | ✓ | تم إسناد طلبك {رقم_الطلب}. السائق في طريقه، وتتبّعه مباشرة: {الرابط} |
| handover.otp | recipient | | ✓ | | ✓ | رمز استلام سيارتك {اللوحة} هو {الرمز}. لا تعطه للسائق إلا بعد معاينة السيارة. |
| order.incoming | provider | ✓ | | ✓ | ✓ | طلب جديد {رقم_الطلب} بانتظار ردك خلال 15 دقيقة: {الرابط} |
| claim.decided | customer + provider | ✓ | ✓ | ✓ | ✓ | صدر قرار المطالبة على الطلب {رقم_الطلب}. التفاصيل: {الرابط} |
| registration.expiring | individual | | ✓ | ✓ | ✓ | استمارة سيارتك {اللوحة} تنتهي بعد 7 أيام. جدّدها من أبشر. |
| settlement.sent | provider | ✓ | | ✓ | | حُوّلت مستحقاتك عن الأسبوع إلى حسابك. الكشف: {الرابط} |
| auction.outbid | bidder | ✓ | ✓ | | ✓ | تجاوزك مزايد آخر على {المركبة}. أعلى مزايدة {المبلغ}. |
| auction.module_decision | provider owner | ✓ | ✓ | ✓ | | تم تفعيل وحدة المزادات لحسابك / يحتاج طلب التفعيل تعديلاً: {السبب} |
| auction.lot_published | seller | ✓ | ✓ | | ✓ | نُشرت سيارتك {المركبة} في {الفعالية} · لوت {رقم} |
| auction.below_reserve | seller | ✓ | ✓ | ✓ | ✓ | انتهى المزاد على {المركبة} بأعلى مزايدة {المبلغ} تحت حدّك. قرارك خلال 24 ساعة: {الرابط} |
| auction.won | winner | ✓ | ✓ | ✓ | ✓ | فزت بـ {المركبة} بـ {المبلغ}. سدّد المتبقي خلال 48 ساعة: {الرابط} |
| auction.payment_due_soon | winner | ✓ | ✓ | | ✓ | تبقّت {س} ساعات لسداد {المركبة}، وإلا يُصادر العربون. |
| auction.deposit_refunded | losing bidders | ✓ | ✓ | | ✓ | أُعيد عربونك {المبلغ} لعدم الفوز. |
| auction.seller_paid | seller | ✓ | ✓ | ✓ | ✓ | حُوّل مبلغ بيع {المركبة}: {المبلغ} بعد العمولة. |
| order.provider_created | company approver | ✓ | | ✓ | | أنشأ {المزوّد} طلباً باسمكم {رقم_الطلب}. أكّدوه ليبدأ الاحتساب: {الرابط} |
| customer.consent_otp | manual individual | | ✓ | | | رمز موافقتك على تخزين سيارتك {اللوحة} لدى {المزوّد} هو {الرمز}. |
| customer.invite | external customer | | ✓ | ✓ | | {المزوّد} يدعوك لمتابعة سيارتك {اللوحة} وفواتيرك في مدار: {الرابط} |
| order.cancelled | carrier + customer | ✓ | ✓ | | ✓ | أُلغي الطلب {رقم_الطلب}. يُعاد {المبلغ} خلال 3 – 5 أيام عمل. |
| storage.package_ending | individual | ✓ | ✓ | | ✓ | باقتك تنتهي بعد 3 أيام |
| entitlement.near_limit | tenant owner | ✓ | | ✓ | | اقتربت من حد {الميزة} |
| security.new_device | user | | ✓ | ✓ | | تسجيل دخول من جهاز جديد |
| auth.password_reset | user | | | ✓ | | Email: «تعيين كلمة مرور جديدة لحسابك في مدار» (link valid 30 min) |
| storage.renewal_failed | individual | ✓ | ✓ | ✓ | ✓ | تعذّر تجديد باقة تخزين {المركبة}. سيارتك بأمان، وأمامك 3 أيام للدفع: {الرابط} |
| claim.appeal_received | customer + provider | ✓ | ✓ | | ✓ | وصل الاعتراض على المطالبة {رقم_المطالبة}، والرد خلال 5 أيام عمل. |
| wallet.credited | individual | ✓ | ✓ | | ✓ | أُضيف {المبلغ} إلى رصيد مدار. |
| driver.invite | driver | | ✓ | | | {المزوّد} أضافك سائقاً على مدار. ثبّت التطبيق وسجّل من هنا: {الرابط} |
| ticket.replied | requester | ✓ | | ✓ | ✓ | رد فريق مدار على تذكرتك {رقم_التذكرة}: {الرابط} |
| support.impersonation_started | tenant owner | ✓ | | ✓ | | دخل فريق دعم مدار إلى حسابكم بصلاحية عرض لحل التذكرة {رقم_التذكرة} حتى {الوقت}. |
| quote.received | requester | | ✓ | ✓ | | وصل طلب عرض السعر {الرقم}. سنتواصل معك خلال يوم عمل. |
| invoice.issued | customer | ✓ | | ✓ | | Email with PDF + XML (see `EmailTemplates`) |

**Email layouts** are drawn in `design-source/EmailTemplates.dc.html` (600 px, RTL, header bar, one CTA, footer with preference link). Build them as React Email components in `packages/emails` and send through `gateway /v1/email/send` (Resend).

Add one event per remaining state transition in `03-workflows.md` that a human should know about. Use the same tone: short, specific, with the order code and a link.
