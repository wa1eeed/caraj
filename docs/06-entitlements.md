# 06 — Entitlement engine

**Screens:** `AdminEntitlements` (admin), `ProviderServices` (tenant), `StatesShowcase` (locked and limit states)

## Purpose

There is one place that answers **"may tenant T use feature F, and how much?"** Everything else asks it:
- sidebar items;
- API guards;
- limits (drivers, bays, seats, SMS);
- add-on billing.

No feature code checks plan names.

## Model

| Entity | Notes |
|---|---|
| `feature` | `key` (stable, dotted: `transport.multi_stop`), `name_ar`, `module` (transport, storage, auction, ownership, general), `type`: `boolean` · `limit` · `monthly_limit` · `metered` |
| `plan` | basic (0 SAR + 15/order), professional (1,200/month), enterprise (by contract) |
| `plan_feature` | plan × feature → value (`true` / number / `null` = unlimited) |
| `addon` | grants features or increments (`fleet.drivers +10`, `sms.monthly +1000`), price, period (monthly, one-off), availability (which plans) |
| `tenant_addon` | active add-ons, start and end |
| `tenant_override` | admin manual grant or revoke, **with a reason and an expiry**, audited |
| `module_activation` | The tenant's activated modules. Transport and storage come from onboarding or `ProviderServices`. **Auction and ownership need an approved `module_activation_request`** (wf-08) before the module turns on. |
| `usage_counter` | current usage per limit feature (drivers count, bays, seats, SMS this month, API calls) |

## Resolution order (shown on the admin screen)

1. **Plan** → base values.
2. **Add-ons** → stacked on top (+10 drivers).
3. **Manual override** → wins over both, until it expires.
4. **Module activation** → if a feature's module is not active, the feature is locked regardless.

The result is an `EffectiveEntitlements` object. Cache it per tenant (Redis, invalidated on any change).

## Seed features (from the design)

| Key | Name | Module | Type | Basic | Pro | Enterprise |
|---|---|---|---|---|---|---|
| transport.core | طلبات النقل | transport | bool | ✓ | ✓ | ✓ |
| transport.multi_stop | الرحلات متعددة الوجهات | transport | bool | — | ✓ | ✓ |
| fleet.drivers | عدد السائقين | transport | limit | 5 | 20 | ∞ |
| tracking.live | التتبّع المباشر | transport | bool | — | ✓ | ✓ |
| storage.core | التخزين والجرد | storage | bool | ✓ | ✓ | ✓ |
| storage.bays | مواقع المستودع | storage | limit | 100 | 500 | ∞ |
| storage.packages | باقات التخزين للأفراد | storage | bool | — | ✓ | ✓ |
| auction.events | فعاليات المزاد | auction | monthly_limit | 2 | 10 | ∞ |
| team.seats | مقاعد الفريق | general | limit | 3 | 15 | ∞ |
| sms.monthly | رسائل SMS عبر Authentica | general | metered | 500 | 3,000 | contract |
| api.access | الوصول عبر API | general | bool | — | add-on | ✓ |
| reports.advanced | التقارير المتقدمة | general | bool | — | ✓ | ✓ |

Seed add-ons:
- live tracking: 300/month;
- API access: 500/month;
- 1,000 SMS: 90 one-off;
- +10 drivers: 250/month;
- storage packages for individuals: 200/month;
- AI damage detection: post-launch, disabled.

## API

```ts
can(tenantId, 'tracking.live'): boolean
limit(tenantId, 'fleet.drivers'): { max: number | null, used: number, remaining: number | null }
consume(tenantId, 'sms.monthly', n): Result  // atomic; rejects when exhausted unless overage allowed
```

- **Nest guard:** `@RequiresFeature('tracking.live')`.
- **React:** `useEntitlement('tracking.live')` → `{ allowed, reason: 'not_in_plan' | 'module_inactive' | 'limit_reached', upsell }`.

## Modules: activation types and navigation

| Module | Key | Activation | Menu group (sidebar) and its pages |
|---|---|---|---|
| Transport | `t` | Self-serve, immediate (subject to plan) | **النقل**: التتبّع المباشر (`ProviderTracking`), طلبات النقل (`TransportOrders`), السائقون والشاحنات (`ProviderFleet`) |
| Storage | `s` | Self-serve, immediate | **التخزين**: بانتظار الاستلام (`WarehouseIntake`), المركبات المخزّنة (`WarehouseVehicle`), خريطة المواقع (`WarehouseBays`), الخروج والفوترة الشهرية (`WarehouseExits`), باقات التخزين (`StoragePackages`) |
| Auctions | `a` | **Licensed:** requires an approved `module_activation_request` (`AuctionActivation`, auctions tab → admin approval in `AdminAuctions` → طلبات التفعيل) | **المزادات**: المزادات والإدراجات (`Auctions`), التشغيل المباشر (`AuctionLive`), السيارات/اللوتات (`AuctionLots`, `AuctionLot`), طلبات الأفراد والشركات (`AuctionRequests`), إنشاء المزادات ونتائجها (`AuctionEvents`), ما بعد البيع (`AuctionSales`), المزايدون (`AuctionBidders`); plus «تسعير المزادات» (`AuctionPricing`) in «المنشأة» |
| Ownership transfer | `o` | **Licensed:** same as auctions (`AuctionActivation`, ownership tab). Requirements: activity licence, authority link (Absher Business / Elm; manual in v1), settlement IBAN, sale-contract template signed via Nafath, fees per transfer type, roles. | **نقل الملكية**: طلبات نقل الملكية (`Ownership`), المستندات والأتعاب (`OwnershipDocs`: per type, fee + SLA + required documents) |

**Sidebar is generated, never hard-coded per tenant.** The reference implementation is `Sidebar.dc.html`. For provider portals it takes `modules` (e.g. `"t,s,a,o"`) and builds:

1. **Top group:**
   - الرئيسية;
   - الطلبات الواردة (when storage is active without transport);
   - طلب يدوي جديد / طلب تخزين يدوي (when `t` or `s` is active);
   - العملاء.
2. **One group per active module**, in the order t, s, a, o.
3. **المنشأة:**
   - إعدادات التسعير (if `t` or `s`);
   - تسعير المزادات (if `a`);
   - الفريق والصلاحيات, الكشف والتسويات, المطالبات, الخدمات المفعّلة والإضافات.
4. **الحساب.**

Module chips under the organisation name list the active modules.

In production, `modules` comes from `EffectiveEntitlements` (active `module_activation`). **API guards mirror the menu:** a page or endpoint of an inactive module returns 403 and renders the "feature locked" state.

**Module states** (`ProviderServices`):
- `off`;
- `review` (licensed modules only: request submitted, shown in blue);
- `on`.

Turning a module **off** hides its menu group immediately. Orders already in progress in that module continue to completion, and their pages stay reachable from the orders themselves. `ProviderServices` also lists «تظهر في قائمتك الآن»: the pages of each active module, as links.

**Manual orders** (`ProviderNewOrder`) show one service tab per active module: تخزين, نقل, نقل ملكية. An ownership manual order captures the transfer type, which party is the customer, the counter-party, and the contract price. Its fee comes from `OwnershipDocs`. Saving sends both parties their document and Nafath-signing links.

## UX rules

- A locked feature in a menu is hidden, unless it's a deliberate upsell spot. In that case show the "feature locked" card: title, plan or add-on price, CTA «تفعيل الإضافة».
- At ≥85% of a limit, show the amber note «اقتربت من الحد · أضف حزمة أو رقِّ خطتك».
- At 100%, block creation and show the "limit reached" card.
- Changes take effect immediately and appear on the next invoice.
