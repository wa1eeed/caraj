# نشر CARAJ (كراج)

نظرة عملية على تشغيل المنصّة في حاويات، وما يلزم للانتقال من mock إلى بيئة حقيقية.

## المكوّنات

| الخدمة | المنفذ | الوصف |
|---|---|---|
| `postgres` | 5433→5432 | PostgreSQL 16. يُطبَّق المخطّط (migrations) والبذرة (seed) تلقائياً عند أول إقلاع عبر `db/docker/10-caraj-init.sh`. |
| `redis` | 6380→6379 | طابور BullMQ والتخزين المؤقّت للاستحقاقات. |
| `api` | 4100 | NestJS. يتصل بـ Postgres ويأخذ دور `caraj_app/admin/worker` لكل معاملة. |
| `web` | 3100 | Next.js 15 (إخراج standalone). يحوّل `/api/*` → `$API_ORIGIN/api/v1/*`. |

## التشغيل محلياً / staging

```bash
docker compose up --build
```

- الويب: <http://localhost:3100> — الـ API: <http://localhost:4100/api/v1> (وتوثيق Swagger على `/api/v1/docs`).
- البوّابة (`GATEWAY_MODE`) تعمل بوضع `mock` افتراضياً، فتعمل المنصّة كاملة دون أي مزوّد خارجي (OTP بكود ثابت، البريد يُسجَّل، الملفات وهمية…).
- الدفع عبر **التحويل البنكي** يعمل بالكامل في هذا الوضع (يؤكّده الموظّف يدوياً من `/admin/finance`).

## متغيّرات البيئة

**api**
- `DATABASE_URL` — سلسلة اتصال Postgres. في الحاوية: `postgres://postgres:postgres@postgres:5432/caraj`.
- `PORT` (4100)، `REDIS_URL`، `GATEWAY_MODE` (`mock` | `sandbox` | `production`).
- في `sandbox`/`production` تُقرأ مفاتيح المزوّدين من مدير الأسرار وقت التشغيل (Authentica/Resend/R2/الدفع/ZATCA/…)، لا من المستودع.

**web**
- `API_ORIGIN` / `API_INTERNAL` — أصل الـ API لإعادة التوجيه وجلب SSR (في الحاوية: `http://api:4100`).

## قاعدة البيانات

- المخطّط = `db/migrations/*.sql` (تُطبَّق بالترتيب)، ثم `db/seed.sql`. نفس ترتيب `db/tools/rebuild.sh`.
- أول إقلاع فقط يُهيّئ القاعدة (مجلد بيانات فارغ). لإعادة التهيئة: `docker compose down -v` ثم `up` من جديد.
- الـ API يتصل كمستخدم تسجيل الدخول ثم `SET LOCAL ROLE`. **في الإنتاج** استخدم دور دخول مخصّصاً عضواً في `caraj_app, caraj_admin, caraj_worker` — لا المستخدم الخارق `postgres` المستخدَم في compose للتبسيط.

## ما يتبقّى للإنتاج (مسجَّل في NOTES.md)

- **بنية تحتية كاملة (IaC):** منطقة السعودية (إقامة بيانات PDPL)، نسخ احتياطي PITR + تمرين استرجاع، حاويات R2 + بلاط الخرائط (PMTiles) مرفوعة، فحص الملفات (ClamAV)، فصل staging/production، الأسرار في مدير أسرار.
- **محوّلات التكامل** للوضعين sandbox/production (الآن mock فقط).
- **بوّابة الدفع الإلكتروني وتطبيقات الموبايل:** آخر مرحلة (التحويل البنكي يغطّي المرحلة الحالية).
- خط CI للبناء والنشر، ومراقبة (OpenTelemetry/Sentry).

## النشر على Coolify (v4)

يُنشر عبر مورد **Docker Compose** من هذا الريبو، باستخدام `docker-compose.coolify.yml` (الويب فقط عام، ويُمرّر `/api/*` داخلياً للـ API).

1. **New Resource → Docker Compose**، اربط مستودع GitHub `wa1eeed/caraj`، الفرع `main`.
2. الإعدادات:
   - **Base Directory:** `/`
   - **Docker Compose Location:** `/docker-compose.coolify.yml`
3. **المتغيّرات (Environment Variables):** Coolify يقرأ الملف ويُنشئ المتغيّرات:
   - `SERVICE_PASSWORD_POSTGRES` — يولّده Coolify تلقائياً (كلمة مرور القاعدة، يُعاد استخدامها في الـ API).
   - `GATEWAY_MODE` = `mock` مبدئياً (غيّره إلى `sandbox`/`production` مع إضافة مفاتيح المزوّدين لاحقاً).
4. **النطاق:** يُسنِد Coolify نطاقاً للخدمة `web` تلقائياً عبر `SERVICE_FQDN_WEB_3100` (يلزم نطاق wildcard مضبوط على خادم Coolify). أو يدوياً: **Domains → Add domain** → الخدمة `web`، المنفذ الداخلي `3100`.
5. **Deploy.** خدمة `migrate` (لمرة واحدة، من `Dockerfile.migrate`) تطبّق الهجرات + البذرة على القاعدة ثم تخرج؛ ثم تقلع `api` و`web`. آمنة التكرار (idempotent): عند إعادة النشر تتخطّى التهيئة إن كان المخطّط موجوداً.

**ملاحظات:**
- التهيئة لا تستخدم bind mounts (ملفات `db/` منسوخة داخل صورة `migrate` بـ COPY) — أمتن على Coolify.
- لا منافذ مضيفة منشورة؛ بروكسي Coolify (Traefik) يتولّى التوجيه و TLS. لا تُضِف `ports:`.
- الأحجام `caraj-pgdata` و`caraj-redis` دائمة عبر عمليات النشر.
- **إن فشل نشر سابق وترك حجم `caraj-pgdata` بحالة نصف-مهيّأة:** احذف الحجم قبل إعادة النشر (Coolify → المورد → Storages، أو `docker volume rm <uuid>_caraj-pgdata`) ليُنشئ Postgres قاعدة نظيفة.
- **الدخول بوضع mock:** كود OTP لا يصل للجوّال؛ اقرأه من سجلّات حاوية الـ API (Coolify → api → Logs). كافٍ للعرض/الاختبار، لا لمستخدمين حقيقيين حتى تُنجَز محوّلات Authentica/Resend.
- **للإنتاج:** استبدل اتصال القاعدة بدور دخول مخصّص (عضو في `caraj_app/admin/worker`) بدل `postgres` الخارق.
- لإعادة بناء القاعدة من الصفر: احذف الحجم `caraj-pgdata` ثم أعد النشر (التهيئة تعمل على مجلد بيانات فارغ فقط).
