# 11 — Screen inventory

Every design file, the route it becomes, its build phase, and its screenshots. "States" are extra PNGs of the same screen with interactive state forced (`?state=` in the local runtime).

| # | Design file | Title | Route / target | Phase | Screenshots |
|---|---|---|---|---|---|
| 1 | `Main.dc.html` | الصفحة التسويقية | `/` | 0 | `screens/01-website/Main.png` |
| 2 | `Register.dc.html` | تسجيل مزوّد: الوحدات والمستندات والعقد | `/register/provider` | 0 | `screens/01-website/Register.png` + 1 states |
| 3 | `Login.dc.html` | تسجيل الدخول · بداية النموذج | `/login` | 0 | `screens/01-website/Login.png` |
| 4 | `AuthRecovery.dc.html` | الدخول بكلمة المرور والاستعادة ورمز OTP | `/login/password · /forgot · /reset/[token] · /verify` | 0 | `screens/01-website/AuthRecovery.png` + 5 states |
| 5 | `RegisterStatus.dc.html` | متابعة طلب تسجيل المزوّد | `/register/status` | 0 | `screens/01-website/RegisterStatus.png` + 2 states |
| 6 | `LegalPages.dc.html` | الشروط والخصوصية والإلغاء وشروط المزادات | `/legal/terms · /legal/privacy · /legal/refunds · /legal/auctions` | 0 | `screens/01-website/LegalPages.png` + 3 states |
| 7 | `MarketingPricing.dc.html` | اطلب عرض سعر: المزوّدون، الشركات، الأفراد (بلا أسعار معلنة) | `/pricing` | 7 | `screens/01-website/MarketingPricing.png` + 3 states |
| 8 | `MarketingHelp.dc.html` | المساعدة والأسئلة الشائعة وتواصل معنا | `/help · /contact` | 7 | `screens/01-website/MarketingHelp.png` + 1 states |
| 9 | `Workflow.dc.html` | رحلة المركبة عبر المنصة | `(doc only)` | - | `screens/02-workflow/Workflow.png` |
| 10 | `AdminOverview.dc.html` | السوبر أدمن: نظرة عامة والمستأجرون | `/admin` | 7 | `screens/03-super-admin/AdminOverview.png` |
| 11 | `AdminCatalog.dc.html` | السوبر أدمن: كتالوج المركبات والعلاقات | `/admin/catalog` | 1 | `screens/03-super-admin/AdminCatalog.png` |
| 12 | `AdminBilling.dc.html` | السوبر أدمن: رسوم المزوّدين وترقيم المعرّفات | `/admin/fees · /admin/ids` | 1 | `screens/03-super-admin/AdminBilling.png` |
| 13 | `AdminOrders.dc.html` | السوبر أدمن: كل الطلبات والتدخّل | `/admin/orders` | 2 | `screens/03-super-admin/AdminOrders.png` |
| 14 | `AdminBundles.dc.html` | السوبر أدمن: الباقات المجمّعة | `/admin/bundles` | 1 | `screens/03-super-admin/AdminBundles.png` |
| 15 | `AdminTenants.dc.html` | المستأجرون: الشركات والمزوّدون والأفراد | `/admin/tenants?type=co|pv|ind` | 0 | `screens/03-super-admin/AdminTenants.png` + 2 states |
| 16 | `AdminProviderReview.dc.html` | التحقق من مستندات المزوّد والتفعيل | `/admin/registrations/[id]` | 1 | `screens/03-super-admin/AdminProviderReview.png` + 1 states |
| 17 | `AdminLocations.dc.html` | دليل المواقع المعتمدة | `/admin/locations` | 1 | `screens/03-super-admin/AdminLocations.png` |
| 18 | `AdminFinance.dc.html` | المالية: التسويات والفواتير والاسترداد | `/admin/finance?tab=pay|inv|ref|credit` | 4 | `screens/03-super-admin/AdminFinance.png` + 3 states |
| 19 | `AdminClaims.dc.html` | المطالبات والنزاعات: مقارنة الصور | `/admin/claims/[code]` | 4 | `screens/03-super-admin/AdminClaims.png` + 1 states |
| 20 | `AdminPolicies.dc.html` | سياسة الإلغاء وقوالب الإشعارات والأدوار | `/admin/policies?tab=cancel|notif|roles` | 4 | `screens/03-super-admin/AdminPolicies.png` + 2 states |
| 21 | `AdminEntitlements.dc.html` | محرك الصلاحيات: الميزات والخطط والإضافات | `/admin/entitlements?tab=feat|plans|addons|tenant` | 0 | `screens/03-super-admin/AdminEntitlements.png` + 3 states |
| 22 | `AdminIntegrations.dc.html` | بوابة التكاملات: Authentica وResend والمزوّدون | `/admin/integrations?tab=conn|policy|hooks|log` | 0 | `screens/03-super-admin/AdminIntegrations.png` + 3 states |
| 23 | `AdminAuctions.dc.html` | رقابة المزادات: الفعاليات والتفعيل والتعثرات والقواعد | `/admin/auctions?tab=ev|act|def|rules` | 5 | `screens/03-super-admin/AdminAuctions.png` + 3 states |
| 24 | `AdminSupport.dc.html` | السوبر أدمن: تذاكر الدعم والدخول النيابي المقيّد | `/admin/support/[ticket]` | 7 | `screens/03-super-admin/AdminSupport.png` + 2 states |
| 25 | `AdminAuditLog.dc.html` | السوبر أدمن: سجل التدقيق (للإضافة فقط) | `/admin/audit` | 0 | `screens/03-super-admin/AdminAuditLog.png` + 2 states |
| 26 | `ClientHome.dc.html` | العميل: الرئيسية | `/c` | 2 | `screens/04-client-portal/ClientHome.png` |
| 27 | `ClientRequest.dc.html` | العميل: طلب نقل متعدد الوجهات | `/c/orders/new` | 2 | `screens/04-client-portal/ClientRequest.png` + 1 states |
| 28 | `ClientVehicles.dc.html` | العميل: مركباتي | `/c/vehicles` | 1 | `screens/04-client-portal/ClientVehicles.png` |
| 29 | `ClientOrders.dc.html` | العميل: الطلبات | `/c/orders` | 2 | `screens/04-client-portal/ClientOrders.png` |
| 30 | `ClientInvoices.dc.html` | العميل: الفواتير | `/c/invoices` | 4 | `screens/04-client-portal/ClientInvoices.png` |
| 31 | `ClientAccount.dc.html` | الحساب الائتماني والكشف ومراكز التكلفة | `/c/account` | 4 | `screens/04-client-portal/ClientAccount.png` |
| 32 | `ClientBulk.dc.html` | الرفع الجماعي من Excel وسلسلة الاعتماد | `/c/bulk` | 6 | `screens/04-client-portal/ClientBulk.png` + 1 states |
| 33 | `ClientOrderDetail.dc.html` | تفاصيل الطلب: السجل والصور والمستندات | `/c/orders/[code]` | 2 | `screens/04-client-portal/ClientOrderDetail.png` + 2 states |
| 34 | `ClientServiceRequest.dc.html` | طلب تخزين أو نقل ملكية | `/c/orders/new?service=storage|ownership` | 3 | `screens/04-client-portal/ClientServiceRequest.png` + 1 states |
| 35 | `ClientAuctions.dc.html` | المزادات: نبيع ونشتري | `/c/auctions?tab=sell|buy` | 5 | `screens/04-client-portal/ClientAuctions.png` + 2 states |
| 36 | `ClientClaims.dc.html` | المطالبات | `/c/claims` | 4 | `screens/04-client-portal/ClientClaims.png` + 1 states |
| 37 | `ClientReports.dc.html` | التقارير | `/c/reports` | 6 | `screens/04-client-portal/ClientReports.png` |
| 38 | `ClientVehicleNew.dc.html` | إضافة مركبة | `/c/vehicles/new` | 1 | `screens/04-client-portal/ClientVehicleNew.png` + 1 states |
| 39 | `SupportCenter.dc.html` | العميل: مركز المساعدة والتذاكر | `/support (client & provider portals)` | 7 | `screens/04-client-portal/SupportCenter.png` + 1 states |
| 40 | `TaxInvoice.dc.html` | الفاتورة الضريبية (ZATCA): عميل شركة، فرد، رسوم المنصة | `/invoices/[IN code] (+ PDF, ZATCA XML)` | 4 | `screens/04-client-portal/TaxInvoice.png` + 2 states |
| 41 | `AccountStatement.dc.html` | كشف الحساب الشهري للشركة | `/c/account/statements/[STM code] (+ PDF)` | 4 | `screens/04-client-portal/AccountStatement.png` |
| 42 | `ProviderPricing.dc.html` | المزوّد: إعدادات التسعير (نقل + تخزين) | `/p/pricing` | 1 | `screens/05-provider-portals/ProviderPricing.png` |
| 43 | `ProviderFleet.dc.html` | الناقل: السائقون والشاحنات | `/p/fleet` | 2 | `screens/05-provider-portals/ProviderFleet.png` |
| 44 | `WarehouseVehicle.dc.html` | المستودع: ملف المركبة والسجل الزمني | `/p/storage/vehicles/[code]` | 3 | `screens/05-provider-portals/WarehouseVehicle.png` + 2 states |
| 45 | `Team.dc.html` | الفريق والصلاحيات | `/p/team (also /c/team)` | 0 | `screens/05-provider-portals/Team.png` |
| 46 | `Auctions.dc.html` | مزوّد المزادات | `/p/auctions` | 5 | `screens/05-provider-portals/Auctions.png` |
| 47 | `Ownership.dc.html` | مزوّد نقل الملكية | `/p/ownership` | 5 | `screens/05-provider-portals/Ownership.png` |
| 48 | `ProviderHome.dc.html` | المزوّد: الرئيسية والطلبات الواردة | `/p` | 2 | `screens/05-provider-portals/ProviderHome.png` |
| 49 | `ProviderTracking.dc.html` | الناقل: التتبّع المباشر | `/p/tracking` | 2 | `screens/05-provider-portals/ProviderTracking.png` + 1 states |
| 50 | `WarehouseBays.dc.html` | المستودع: خريطة المواقع | `/p/storage/bays` | 3 | `screens/05-provider-portals/WarehouseBays.png` |
| 51 | `StoragePackages.dc.html` | المستودع: باقات التخزين | `/p/storage/packages` | 3 | `screens/05-provider-portals/StoragePackages.png` |
| 52 | `AuctionRequests.dc.html` | المزادات: طلبات الأفراد | `/p/auctions/requests` | 5 | `screens/05-provider-portals/AuctionRequests.png` |
| 53 | `TransportOrders.dc.html` | الناقل: قائمة طلبات النقل والتفاصيل | `/p/transport/orders/[code]` | 2 | `screens/05-provider-portals/TransportOrders.png` |
| 54 | `WarehouseIntake.dc.html` | المستودع: نموذج الاستلام والفحص | `/p/storage/intake/[code]` | 3 | `screens/05-provider-portals/WarehouseIntake.png` + 1 states |
| 55 | `WarehouseExits.dc.html` | المستودع: الخروج والفوترة الشهرية | `/p/storage/exits?tab=ex|bill` | 3 | `screens/05-provider-portals/WarehouseExits.png` + 1 states |
| 56 | `ProviderFinance.dc.html` | المزوّد: الكشف والتسويات الأسبوعية | `/p/finance` | 4 | `screens/05-provider-portals/ProviderFinance.png` |
| 57 | `AuctionEvents.dc.html` | المزادات: إنشاء الفعاليات ونتائجها | `/p/auctions/events?tab=new|res` | 5 | `screens/05-provider-portals/AuctionEvents.png` + 1 states |
| 58 | `AssessmentPortal.dc.html` | بوابة مركز التقدير | `/a (assessment centre)` | 2 | `screens/05-provider-portals/AssessmentPortal.png` + 2 states |
| 59 | `HandoverCertificate.dc.html` | محضر تسليم المركبة (PDF) | `/certificates/[HC code] (+ PDF)` | 2 | `screens/05-provider-portals/HandoverCertificate.png` |
| 60 | `ProviderServices.dc.html` | الخدمات المفعّلة: الوحدات تتحكم في القائمة الجانبية | `/p/services` | 1 | `screens/05-provider-portals/ProviderServices.png` + 2 states |
| 61 | `AuctionBidders.dc.html` | المزادات: المزايدون | `/p/auctions/bidders` | 5 | `screens/05-provider-portals/AuctionBidders.png` |
| 62 | `AuctionPricing.dc.html` | المزادات: إعدادات التسعير | `/p/auctions/pricing` | 5 | `screens/05-provider-portals/AuctionPricing.png` |
| 63 | `OwnershipDocs.dc.html` | نقل الملكية: المستندات والأتعاب لكل نوع | `/p/ownership/documents` | 5 | `screens/05-provider-portals/OwnershipDocs.png` + 1 states |
| 64 | `NotificationsCenter.dc.html` | مركز الإشعارات (كل البوابات) | `/notifications (every portal)` | 7 | `screens/05-provider-portals/NotificationsCenter.png` + 1 states |
| 65 | `AccountSettings.dc.html` | إعدادات الحساب والأمان | `/settings (every portal)` | 0 | `screens/05-provider-portals/AccountSettings.png` + 2 states |
| 66 | `AuctionActivation.dc.html` | تفعيل الوحدات المرخّصة: المزادات ونقل الملكية | `/p/services/auction-activation` | 5 | `screens/05-provider-portals/AuctionActivation.png` + 2 states |
| 67 | `AuctionLots.dc.html` | اللوتات من كل المصادر | `/p/auctions/lots` | 5 | `screens/05-provider-portals/AuctionLots.png` |
| 68 | `AuctionLot.dc.html` | ملف اللوت: الفحص والتسعير والمعاينة | `/p/auctions/lots/[AU code]` | 5 | `screens/05-provider-portals/AuctionLot.png` + 3 states |
| 69 | `AuctionLive.dc.html` | التشغيل المباشر للمزاد | `/p/auctions/events/[id]/live` | 5 | `screens/05-provider-portals/AuctionLive.png` + 2 states |
| 70 | `AuctionSales.dc.html` | ما بعد البيع: السداد والملكية والتسليم والتسوية | `/p/auctions/sales` | 5 | `screens/05-provider-portals/AuctionSales.png` + 2 states |
| 71 | `ProviderClaims.dc.html` | المطالبات: رد المزوّد بالأدلة | `/p/claims` | 4 | `screens/05-provider-portals/ProviderClaims.png` + 1 states |
| 72 | `ProviderNewOrder.dc.html` | طلب يدوي: تخزين أو نقل أو نقل ملكية | `/p/orders/new?service=storage|transport` | 3 | `screens/05-provider-portals/ProviderNewOrder.png` + 5 states |
| 73 | `ProviderCustomers.dc.html` | العملاء: المسجّلون واليدويون والدعوات | `/p/customers` | 3 | `screens/05-provider-portals/ProviderCustomers.png` + 2 states |
| 74 | `AppHome.dc.html` | تطبيق الأفراد: الرئيسية | `app: (tabs)/home` | 7 | `screens/06-mobile-apps/AppHome.png` |
| 75 | `AppAssistant.dc.html` | تطبيق الأفراد: مساعد مدار الذكي | `app: /assistant` | 7 | `screens/06-mobile-apps/AppAssistant.png` + 1 states |
| 76 | `AppGarage.dc.html` | تطبيق الأفراد: سياراتي وإضافة سيارة | `app: (tabs)/garage` | 1 | `screens/06-mobile-apps/AppGarage.png` + 2 states |
| 77 | `AppCarFile.dc.html` | تطبيق الأفراد: ملف السيارة وسجلها | `app: /cars/[code]` | 1 | `screens/06-mobile-apps/AppCarFile.png` |
| 78 | `AppServices.dc.html` | تطبيق الأفراد: الخدمات | `app: (tabs)/services` | 7 | `screens/06-mobile-apps/AppServices.png` |
| 79 | `AppTransport.dc.html` | تطبيق الأفراد: طلب نقل | `app: /services/transport` | 2 | `screens/06-mobile-apps/AppTransport.png` + 1 states |
| 80 | `AppStorage.dc.html` | تطبيق الأفراد: حجز تخزين بالباقات | `app: /services/storage` | 3 | `screens/06-mobile-apps/AppStorage.png` + 1 states |
| 81 | `AppSell.dc.html` | تطبيق الأفراد: بيع في مزاد | `app: /services/sell` | 5 | `screens/06-mobile-apps/AppSell.png` + 1 states |
| 82 | `AppAuctions.dc.html` | تطبيق الأفراد: المزادات | `app: (tabs)/auctions` | 5 | `screens/06-mobile-apps/AppAuctions.png` |
| 83 | `AppTrack.dc.html` | تطبيق الأفراد: طلباتي والتتبّع | `app: (tabs)/orders` | 2 | `screens/06-mobile-apps/AppTrack.png` |
| 84 | `DriverApp.dc.html` | تطبيق السائق: رحلة التقدير | `driver app: /tasks/[code]` | 2 | `screens/06-mobile-apps/DriverApp.png` |
| 85 | `DriverTasks.dc.html` | السائق: مهام اليوم | `driver app: (tabs)/today` | 2 | `screens/06-mobile-apps/DriverTasks.png` + 1 states |
| 86 | `DriverHandover.dc.html` | السائق: التسليم برمز OTP والتوقيع | `driver app: /tasks/[code]/handover` | 2 | `screens/06-mobile-apps/DriverHandover.png` + 2 states |
| 87 | `AppCheckout.dc.html` | الدفع والمحفظة | `app: /checkout/[draft]` | 4 | `screens/06-mobile-apps/AppCheckout.png` + 2 states |
| 88 | `AppAuctionCar.dc.html` | المزايدة: العربون والمزايدة والفوز | `app: /auctions/[AU code]` | 5 | `screens/06-mobile-apps/AppAuctionCar.png` + 2 states |
| 89 | `AppClaim.dc.html` | فتح مطالبة ضرر | `app: /claims/new?order=` | 4 | `screens/06-mobile-apps/AppClaim.png` + 1 states |
| 90 | `AppSignup.dc.html` | التسجيل: الترحيب ورقم الجوال ورمز OTP | `app: /welcome → /auth/phone → /auth/otp → /auth/profile` | 0 | `screens/06-mobile-apps/AppSignup.png` + 4 states |
| 91 | `AppNotifications.dc.html` | إشعارات التطبيق | `app: /notifications` | 7 | `screens/06-mobile-apps/AppNotifications.png` |
| 92 | `AppProfile.dc.html` | حسابي والإعدادات | `app: /account` | 7 | `screens/06-mobile-apps/AppProfile.png` |
| 93 | `AppOrders.dc.html` | طلباتي: كل الخدمات | `app: (tabs)/orders` | 2 | `screens/06-mobile-apps/AppOrders.png` + 1 states |
| 94 | `AppMyAuctions.dc.html` | مزاداتي: مزايدات، فوز، متابعة، بيع | `app: /auctions/mine` | 5 | `screens/06-mobile-apps/AppMyAuctions.png` + 3 states |
| 95 | `AppStorageOrder.dc.html` | إدارة التخزين: تمديد أو استلام أو توصيل | `app: /storage/[ST code]` | 3 | `screens/06-mobile-apps/AppStorageOrder.png` + 2 states |
| 96 | `AppOrderDetail.dc.html` | تفاصيل طلب: تغيير الموعد أو الإلغاء | `app: /orders/[code]` | 4 | `screens/06-mobile-apps/AppOrderDetail.png` + 3 states |
| 97 | `AppWallet.dc.html` | الأفراد: رصيد مدار | `app: /account/credit` | 4 | `screens/06-mobile-apps/AppWallet.png` + 2 states |
| 98 | `AppPaymentMethods.dc.html` | الأفراد: طرق الدفع والعناوين | `app: /account/payment · /account/addresses` | 4 | `screens/06-mobile-apps/AppPaymentMethods.png` + 1 states |
| 99 | `AppClaimDecision.dc.html` | الأفراد: قرار المطالبة والاعتراض | `app: /claims/[CL code]` | 4 | `screens/06-mobile-apps/AppClaimDecision.png` + 3 states |
| 100 | `AppStorageRenewal.dc.html` | الأفراد: فشل تجديد التخزين | `app: /storage/[ST code]/renewal` | 3 | `screens/06-mobile-apps/AppStorageRenewal.png` + 1 states |
| 101 | `AppSupport.dc.html` | الأفراد: المساعدة والمحادثة | `app: /support · /support/[ticket]` | 7 | `screens/06-mobile-apps/AppSupport.png` + 1 states |
| 102 | `DriverOnboarding.dc.html` | السائق: الدعوة والتسجيل | `driver app: /invite/[token] → /onboarding` | 2 | `screens/06-mobile-apps/DriverOnboarding.png` + 4 states |
| 103 | `Plate.dc.html` | مكوّن اللوحة السعودية | `packages/ui Plate` | 0 | `screens/07-components/Plate.png` |
| 104 | `PlateShowcase.dc.html` | اللوحة: الأنواع والأحجام | `(reference)` | 0 | `screens/07-components/PlateShowcase.png` |
| 105 | `Sidebar.dc.html` | القائمة الجانبية | `packages/ui Sidebar` | 0 | `screens/07-components/Sidebar.png` |
| 106 | `Topbar.dc.html` | الشريط العلوي | `packages/ui Topbar` | 0 | `screens/07-components/Topbar.png` |
| 107 | `AppNav.dc.html` | شريط تنقّل التطبيق | `mobile tab bar` | 0 | `screens/07-components/AppNav.png` |
| 108 | `StatesShowcase.dc.html` | الحالات الموحّدة: فارغ، تحميل، خطأ، صلاحيات، حدود | `packages/ui states` | 0 | `screens/07-components/StatesShowcase.png` |
| 109 | `EmailTemplates.dc.html` | قوالب البريد (Resend): الاستعادة، الطلب، الفاتورة، التسوية | `packages/emails (React Email → Resend)` | 0 | `screens/07-components/EmailTemplates.png` |
