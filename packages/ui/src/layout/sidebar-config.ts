/**
 * Navigation spec — object `C` + `MOD` + `NAMES` from design-source/Sidebar.dc.html
 * (CLAUDE.md §4: this IS the nav spec). Labels are verbatim; `.dc.html` targets are
 * stored as screen keys (resolved to routes by the app). Provider portals assemble
 * their menu from active modules t/s/a/o (the entitlement engine hides inactive ones).
 */
export interface NavItem {
  key: string;
  label: string;
  icon: string;
  screen: string;
  badge?: number;
}
export interface NavGroup {
  title: string;
  items: NavItem[];
}
export interface PortalHeader {
  label: string;
  org: string;
  sub: string;
  initial: string;
  user: string;
  userInitial: string;
  role: string;
}
export interface StaticPortalConfig extends PortalHeader {
  kind: 'static';
  groups: NavGroup[];
}
export interface ProviderPortalConfig extends PortalHeader {
  kind: 'provider';
  defMods: string;
  home: string;
  incoming?: boolean;
}
export type PortalConfig = StaticPortalConfig | ProviderPortalConfig;
export type PortalKey = 'admin' | 'client' | 'provider' | 'storage' | 'auction' | 'assess';

const i = (key: string, label: string, icon: string, screen: string, badge?: number): NavItem => ({ key, label, icon, screen, badge });
const g = (title: string, items: NavItem[]): NavGroup => ({ title, items });

export const PORTALS: Record<PortalKey, PortalConfig> = {
  admin: {
    kind: 'static',
    label: 'المشرف العام',
    org: 'منصة كراج',
    sub: 'إدارة كل المستأجرين',
    initial: 'م',
    user: 'وليد',
    userInitial: 'و',
    role: 'مشرف عام',
    groups: [
      g('', [i('overview', 'نظرة عامة', 'overview', 'AdminOverview')]),
      g('المستأجرون', [
        i('companies', 'الشركات العميلة', 'building', 'AdminTenants'),
        i('providers', 'مزوّدو الخدمة', 'layers', 'AdminTenants'),
        i('individuals', 'الأفراد', 'users', 'AdminTenants'),
        i('regs', 'طلبات التسجيل والتحقق', 'inbox', 'AdminProviderReview', 7),
      ]),
      g('العمليات', [
        i('orders', 'كل الطلبات', 'list', 'AdminOrders'),
        i('claims', 'المطالبات والنزاعات', 'shield', 'AdminClaims', 3),
        i('auctions', 'رقابة المزادات', 'gavel', 'AdminAuctions'),
      ]),
      g('المالية', [
        i('finance', 'التسويات والمدفوعات', 'coins', 'AdminFinance'),
        i('invoices', 'الفواتير', 'receipt', 'AdminFinance'),
      ]),
      g('إعدادات المنصة', [
        i('catalog', 'كتالوج المركبات', 'car', 'AdminCatalog'),
        i('cities', 'المدن والمواقع المعتمدة', 'pin', 'AdminLocations'),
        i('fees', 'رسوم المزوّدين', 'coins', 'AdminBilling'),
        i('bundles', 'الباقات المجمّعة', 'layers', 'AdminBundles'),
        i('ids', 'ترقيم المعرّفات', 'hash', 'AdminBilling'),
        i('roles', 'السياسات والإشعارات والأدوار', 'shield', 'AdminPolicies'),
        i('entitlements', 'الخطط والإضافات والصلاحيات', 'layers', 'AdminEntitlements'),
        i('integrations', 'بوابة التكاملات', 'hash', 'AdminIntegrations'),
      ]),
      g('الدعم والرقابة', [
        i('support', 'تذاكر الدعم', 'inbox', 'AdminSupport', 23),
        i('audit', 'سجل التدقيق', 'list', 'AdminAuditLog'),
      ]),
    ],
  },
  client: {
    kind: 'static',
    label: 'بوابة العميل',
    org: 'شركة الأفق لتأجير السيارات',
    sub: 'حساب شركة',
    initial: 'أ',
    user: 'نورة السبيعي',
    userInitial: 'ن',
    role: 'مديرة العمليات',
    groups: [
      g('', [i('home', 'الرئيسية', 'home', 'ClientHome'), i('new', 'طلب جديد', 'plus', 'ClientRequest')]),
      g('الأسطول', [
        i('vehicles', 'مركباتي', 'car', 'ClientVehicles'),
        i('orders', 'الطلبات', 'list', 'ClientOrders', 3),
        i('bulk', 'الطلبات الجماعية والاعتمادات', 'layers', 'ClientBulk', 2),
        i('auctions', 'المزادات (بيع وشراء)', 'gavel', 'ClientAuctions'),
        i('claims', 'المطالبات', 'shield', 'ClientClaims'),
      ]),
      g('المالية', [
        i('invoices', 'الفواتير', 'receipt', 'ClientInvoices'),
        i('account', 'الحساب والفوترة', 'coins', 'ClientAccount'),
        i('reports', 'التقارير', 'grid', 'ClientReports'),
      ]),
      g('الحساب', [
        i('team', 'الفريق والصلاحيات', 'shield', 'Team'),
        i('support', 'المساعدة والتذاكر', 'inbox', 'SupportCenter'),
      ]),
    ],
  },
  provider: {
    kind: 'provider',
    label: 'بوابة المزوّد',
    org: 'النقل الآمن للخدمات اللوجستية',
    sub: 'PV26AA03',
    initial: 'ن',
    user: 'خالد المطيري',
    userInitial: 'خ',
    role: 'مدير المنشأة',
    defMods: 't,s',
    home: 'ProviderHome',
  },
  storage: {
    kind: 'provider',
    label: 'بوابة المزوّد',
    org: 'مستودعات الشرقية',
    sub: 'PV26AA07 · فرع السلي',
    initial: 'ش',
    user: 'أحمد الزهراني',
    userInitial: 'أ',
    role: 'مشرف المستودع',
    defMods: 's',
    home: 'WarehouseBays',
    incoming: true,
  },
  auction: {
    kind: 'provider',
    label: 'بوابة المزوّد',
    org: 'مزادات الخليج للمركبات',
    sub: 'PV26AA12',
    initial: 'خ',
    user: 'سعد العنزي',
    userInitial: 'س',
    role: 'مدير المنشأة',
    defMods: 'a,o',
    home: 'Auctions',
  },
  assess: {
    kind: 'static',
    label: 'مركز التقدير',
    org: 'مركز تقدير معتمد · الملز',
    sub: 'تقدير الأضرار وإصدار التقارير',
    initial: 'ت',
    user: 'ماجد',
    userInitial: 'م',
    role: 'مقدّر أول',
    groups: [
      g('', [i('today', 'مركبات اليوم', 'car', 'AssessmentPortal', 4)]),
      g('التقارير', [
        i('reports', 'تقارير التقدير', 'doc', 'AssessmentPortal'),
        i('handover', 'التسليم للناقلين', 'clip', 'AssessmentPortal'),
      ]),
      g('المنشأة', [
        i('team', 'الفريق والصلاحيات', 'shield', 'Team'),
        i('billing', 'الكشف والتسويات', 'receipt', 'ProviderFinance'),
      ]),
    ],
  },
};

export const MODULE_NAMES: Record<'t' | 's' | 'a' | 'o', string> = { t: 'نقل', s: 'تخزين', a: 'مزادات', o: 'نقل ملكية' };

const MODULE_GROUPS: Record<'t' | 's' | 'a' | 'o', NavGroup> = {
  t: g('النقل', [
    i('tracking', 'التتبّع المباشر', 'pin', 'ProviderTracking'),
    i('transport', 'طلبات النقل', 'list', 'TransportOrders', 5),
    i('fleet', 'السائقون والشاحنات', 'truck', 'ProviderFleet'),
  ]),
  s: g('التخزين', [
    i('intake', 'بانتظار الاستلام', 'inbox', 'WarehouseIntake', 4),
    i('stored', 'المركبات المخزّنة', 'warehouse', 'WarehouseVehicle'),
    i('bays', 'خريطة المواقع', 'grid', 'WarehouseBays'),
    i('exits', 'الخروج والفوترة الشهرية', 'clip', 'WarehouseExits', 2),
    i('packages', 'باقات التخزين', 'layers', 'StoragePackages'),
  ]),
  a: g('المزادات', [
    i('auctions', 'المزادات والإدراجات', 'gavel', 'Auctions'),
    i('live', 'التشغيل المباشر', 'pin', 'AuctionLive'),
    i('lots', 'السيارات (اللوتات)', 'car', 'AuctionLots'),
    i('listreq', 'طلبات الأفراد والشركات', 'inbox', 'AuctionRequests', 3),
    i('events', 'إنشاء المزادات ونتائجها', 'plus', 'AuctionEvents'),
    i('sales', 'ما بعد البيع', 'receipt', 'AuctionSales', 4),
    i('bidders', 'المزايدون', 'users', 'AuctionBidders'),
  ]),
  o: g('نقل الملكية', [
    i('ownership', 'طلبات نقل الملكية', 'doc', 'Ownership', 2),
    i('docs', 'المستندات والأتعاب', 'clip', 'OwnershipDocs'),
  ]),
};

/** Build the provider portal's groups + module chips from its active modules. */
export function buildProviderGroups(cfg: ProviderPortalConfig, modules?: string): { groups: NavGroup[]; mods: string[] } {
  const on = String(modules || cfg.defMods)
    .split(',')
    .map((x) => x.trim())
    .filter(Boolean);
  const has = (k: string) => on.includes(k);
  const order: ('t' | 's' | 'a' | 'o')[] = ['t', 's', 'a', 'o'];

  const top: NavItem[] = [i('home', 'الرئيسية', 'home', cfg.home)];
  if (cfg.incoming || (!has('t') && has('s'))) top.push(i('incoming', 'الطلبات الواردة', 'inbox', 'ProviderHome', 2));
  if (has('t') || has('s')) top.push(i('neworder', has('t') ? 'طلب يدوي جديد' : 'طلب تخزين يدوي', 'plus', 'ProviderNewOrder'));
  // Customer directory + manual orders belong to transport/storage providers (wf-19).
  // Auction/ownership-only houses deal with bidders/parties, not a customer directory.
  if (has('t') || has('s')) top.push(i('customers', 'العملاء', 'users', 'ProviderCustomers'));

  const org: NavItem[] = [];
  if (has('t') || has('s')) org.push(i('pricing', 'إعدادات التسعير', 'tag', 'ProviderPricing'));
  if (has('a')) org.push(i('auctionpricing', 'تسعير المزادات', 'tag', 'AuctionPricing'));
  org.push(
    i('team', 'الفريق والصلاحيات', 'shield', 'Team'),
    i('billing', 'الكشف والتسويات', 'receipt', 'ProviderFinance'),
    i('claims', 'المطالبات', 'shield', 'ProviderClaims', 1),
    i('services', 'الخدمات المفعّلة والإضافات', 'layers', 'ProviderServices'),
  );

  const account = g('الحساب', [
    i('notifications', 'الإشعارات', 'inbox', 'NotificationsCenter', 4),
    i('settings', 'إعدادات الحساب', 'shield', 'AccountSettings'),
    i('support', 'المساعدة والتذاكر', 'list', 'SupportCenter'),
  ]);

  const groups: NavGroup[] = [
    g('', top),
    ...order.filter(has).map((k) => MODULE_GROUPS[k]),
    g('المنشأة', org),
    account,
  ];
  return { groups, mods: order.filter(has).map((k) => MODULE_NAMES[k]) };
}
