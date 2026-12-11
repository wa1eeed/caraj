-- =====================================================================
-- CARAJ · canonical demo seed (docs/15-demo-data.md)
-- Run as the owner role after all migrations:  psql -f db/seed.sql
-- Values match the design files 1:1. Where a screen shows more rows than
-- seeded here (long tables, KPIs), take the remaining rows from that
-- screen's <script> and add them in db/seed/*.sql following the same style.
-- Demo clock: "today" in the designs is 2026-11-29 (Asia/Riyadh) unless a
-- screen depicts a later moment (AppClaimDecision, AppStorageRenewal).
-- =====================================================================
begin;
set local timezone = 'Asia/Riyadh';

create function pg_temp.city(n text) returns uuid language sql as $$ select id from cities where name_ar = n $$;
create function pg_temp.t(c text)    returns uuid language sql as $$ select id from tenants where code = c $$;
create function pg_temp.u(c text)    returns uuid language sql as $$ select id from users where code = c $$;
create function pg_temp.v(c text)    returns uuid language sql as $$ select id from vehicles where code = c $$;
create function pg_temp.o(c text)    returns uuid language sql as $$ select id from orders where code = c $$;
create function pg_temp.loc(n text)  returns uuid language sql as $$ select id from locations where name = n $$;
create function pg_temp.trim(m text, tr text, y int) returns uuid language sql as $$
  select t.id from trims t join models m2 on m2.id = t.model_id where m2.name_en = m and t.name = tr and t.year_from <= y and coalesce(t.year_to, 2100) >= y limit 1 $$;
create function pg_temp.role(tc text, k text) returns uuid language sql as $$
  select id from roles where key = k and (tenant_id = (select id from tenants where code = tc) or (tc is null and tenant_id is null)) $$;

-- ---------------- Platform ----------------------------------------------
insert into platform_settings (key, value) values
  ('legal_name', 'شركة كراج لتقنية المعلومات'), ('vat_number', '311234567800003'), ('cr_number', '1010998877'),
  ('address', 'الرياض، حي الملقا، طريق الملك فهد'), ('support_phone', '920000000'), ('support_email', 'help@caraj.sa'),
  ('vat_rate_bp', '1500'), ('sla_first_response_min', '120'), ('support_hours', 'أحد–خميس 8 ص – 10 م'),
  -- Bank-transfer payment (interim, until the online gateway): clients pay into this account, staff confirm manually.
  ('bank_name', 'مصرف الراجحي'), ('bank_account_name', 'شركة كراج لتقنية المعلومات'),
  ('bank_iban', 'SA44 8000 0000 6080 1016 7519'), ('bank_account_number', '608010167519');

insert into cities (name_ar, name_en, region_ar, lat, lng) values
  ('الرياض','Riyadh','منطقة الرياض',24.7136,46.6753), ('الدمام','Dammam','المنطقة الشرقية',26.4207,50.0888),
  ('جدة','Jeddah','منطقة مكة المكرمة',21.4858,39.1925), ('مكة المكرمة','Makkah','منطقة مكة المكرمة',21.3891,39.8579),
  ('بريدة','Buraydah','منطقة القصيم',26.3592,43.9818), ('الخبر','Khobar','المنطقة الشرقية',26.2172,50.1971);

insert into platform_fees (service, kind, fixed_minor, percent_bp, effective_from) values
  ('transport','fixed',1500,null,'2026-01-01'), ('assessment','fixed',1000,null,'2026-01-01'),
  ('storage','percent',null,400,'2026-01-01'), ('storage','percent',null,500,'2026-12-01'),
  ('auction','percent',null,150,'2026-01-01'), ('ownership','fixed',2000,null,'2026-01-01');

-- Plans & features (06-entitlements.md). list prices are internal only.
insert into plans (key, name_ar, list_price_minor, per_order_fee_minor, billing_period) values
  ('basic','أساسية',0,1500,'monthly'), ('professional','احترافية',120000,null,'monthly'), ('enterprise','مؤسسات',null,null,'contract');
insert into features (key, name_ar, module, type, unit_ar) values
  ('transport.core','طلبات النقل','transport','boolean',null), ('transport.multi_stop','الرحلات متعددة الوجهات','transport','boolean',null),
  ('fleet.drivers','عدد السائقين','transport','limit','سائق'), ('tracking.live','التتبّع المباشر','transport','boolean',null),
  ('storage.core','التخزين والجرد','storage','boolean',null), ('storage.bays','مواقع المستودع','storage','limit','موقع'),
  ('storage.packages','باقات التخزين للأفراد','storage','boolean',null), ('auction.events','فعاليات المزاد','auction','monthly_limit','فعالية'),
  ('team.seats','مقاعد الفريق','general','limit','مقعد'), ('sms.monthly','رسائل SMS عبر Authentica','general','metered','رسالة'),
  ('api.access','الوصول عبر API','general','boolean',null), ('reports.advanced','التقارير المتقدمة','general','boolean',null);
insert into plan_features (plan_id, feature_key, enabled, limit_value)
select p.id, f.key,
       case when f.key in ('transport.multi_stop','tracking.live','storage.packages','reports.advanced') then p.key <> 'basic'
            when f.key = 'api.access' then p.key = 'enterprise' else true end,
       case f.key when 'fleet.drivers' then (array[5,20,null])[pos] when 'storage.bays' then (array[100,500,null])[pos]
                  when 'auction.events' then (array[2,10,null])[pos] when 'team.seats' then (array[3,15,null])[pos]
                  when 'sms.monthly' then (array[500,3000,null])[pos] end
  from (select id, key, case key when 'basic' then 1 when 'professional' then 2 else 3 end as pos from plans) p cross join features f;
insert into addons (key, name_ar, price_minor, period, plans) values
  ('tracking_live','التتبّع المباشر',30000,'monthly','{basic}'), ('api_access','الوصول عبر API',50000,'monthly','{professional}'),
  ('sms_1000','حزمة 1,000 رسالة',9000,'one_off','{basic,professional}'), ('drivers_10','10 سائقين إضافيين',25000,'monthly','{basic,professional}'),
  ('storage_packages','باقات التخزين للأفراد',20000,'monthly','{basic}');
insert into addon_features (addon_id, feature_key, grant_bool, increment)
select a.id, x.f, x.b, x.i from addons a join (values ('tracking_live','tracking.live',true,null::bigint), ('api_access','api.access',true,null),
  ('sms_1000','sms.monthly',null,1000), ('drivers_10','fleet.drivers',null,10), ('storage_packages','storage.packages',true,null)) x(k,f,b,i) on x.k = a.key;

-- Permissions & role templates (05-roles-permissions.md)
insert into permissions (key, name_ar, scope) values
  ('orders.view','عرض الطلبات','tenant'),('orders.create','إنشاء الطلبات','tenant'),('orders.cancel','إلغاء الطلبات','tenant'),('orders.assign','إسناد السائقين','tenant'),
  ('fleet.manage','إدارة الأسطول','tenant'),('pricing.manage','إدارة التسعير','tenant'),('storage.intake','جرد الدخول','tenant'),('storage.exit','الخروج','tenant'),
  ('storage.bays','خريطة المواقع','tenant'),('auctions.events','فعاليات المزاد','tenant'),('auctions.bidders','المزايدون','tenant'),('auctions.requests','طلبات الإدراج','tenant'),
  ('ownership.manage','نقل الملكية','tenant'),('finance.view','عرض المالية','tenant'),('finance.payouts','التسويات','tenant'),('claims.view','عرض المطالبات','tenant'),
  ('claims.decide','الرد على المطالبات','tenant'),('team.manage','الفريق والصلاحيات','tenant'),('settings.manage','الإعدادات','tenant'),('reports.view','التقارير','tenant'),
  ('approvals.approve','الاعتمادات','tenant'),('support.tickets','تذاكر الدعم','tenant'),('vehicles.view','عرض المركبات','tenant'),
  ('admin.tenants','المستأجرون','platform'),('admin.orders','كل الطلبات','platform'),('admin.claims','المطالبات','platform'),('admin.finance','المالية','platform'),
  ('admin.settings','إعدادات المنصة','platform'),('admin.support','الدعم','platform'),('admin.impersonate','الدخول النيابي','platform'),('admin.audit','سجل التدقيق','platform');
insert into roles (scope, tenant_id, key, name_ar, is_system, mfa_required) values
  ('platform',null,'super_admin','مشرف عام',true,true), ('platform',null,'operations','العمليات',true,false),
  ('platform',null,'claims_quality','المطالبات والجودة',true,false), ('platform',null,'platform_finance','مالية المنصة',true,true),
  ('platform',null,'support','الدعم',true,false);
insert into role_permissions (role_id, permission_key)
select r.id, p.key from roles r join permissions p on p.scope = 'platform' where r.key = 'super_admin';
insert into role_permissions (role_id, permission_key)
select r.id, x from roles r, unnest(array['admin.tenants','admin.orders','admin.support','admin.impersonate']) x where r.key = 'support';

-- ---------------- Tenants -----------------------------------------------
insert into tenants (code, type, name, legal_name, cr_number, cr_verified_at, vat_number, national_address, national_address_code, city_id, status, fee_model, plan_id, iban_last4) values
 ('CO26AB02','company','شركة الأفق لتأجير السيارات','شركة الأفق لتأجير السيارات','1010223344','2026-03-02','310122334400003','الرياض، حي العليا، شارع التحلية',null,pg_temp.city('الرياض'),'active',null,null,null),
 ('CO26AA05','company','تأمين الخليج','شركة تأمين الخليج التعاوني','1010556677','2026-02-11','310555666700003','الرياض، حي الورود',null,pg_temp.city('الرياض'),'active',null,null,null),
 ('PV26AA03','provider','النقل الآمن للخدمات اللوجستية','النقل الآمن للخدمات اللوجستية','1010654321','2026-02-20','300987654300003','الرياض، حي السلي، طريق الخرج','RRSA4418',pg_temp.city('الرياض'),'active','both',(select id from plans where key='professional'),'4410'),
 ('PV26AA07','provider','مستودعات الشرقية','مستودعات الشرقية للتخزين','1010778899','2026-02-22','300778899000003','الرياض، حي السلي',null,pg_temp.city('الرياض'),'active','per_order',(select id from plans where key='basic'),'2207'),
 ('PV26AA12','provider','مزادات الخليج للمركبات','مزادات الخليج للمركبات','1010889900','2026-03-05','300889900100003','الرياض، طريق الدمام',null,pg_temp.city('الرياض'),'active','monthly',(select id from plans where key='professional'),'9031'),
 ('PV26AB01','provider','ناقلات الحجاز','ناقلات الحجاز للنقل','4030112233','2026-04-01','300112233400003','جدة، حي الصناعية',null,pg_temp.city('جدة'),'active','per_order',(select id from plans where key='basic'),'1188'),
 ('PV26AB05','provider','ساحة الجنوب','ساحة الجنوب للخدمات','1010445566','2026-04-12','300445566700003','الرياض، حي الشفا',null,pg_temp.city('الرياض'),'active','per_order',(select id from plans where key='basic'),'5521'),
 ('PV26AA15','provider','مركز تقدير معتمد · الملز','مركز الملز لتقدير الأضرار','1010667788','2026-03-15','300667788900003','الرياض، حي الملز',null,pg_temp.city('الرياض'),'active','per_order',(select id from plans where key='basic'),'7731');

insert into module_activations (tenant_id, module, state) values
 (pg_temp.t('PV26AA03'),'transport','on'), (pg_temp.t('PV26AA03'),'storage','on'), (pg_temp.t('PV26AA03'),'auction','off'), (pg_temp.t('PV26AA03'),'ownership','off'),
 (pg_temp.t('PV26AA07'),'storage','on'),
 (pg_temp.t('PV26AA12'),'auction','on'), (pg_temp.t('PV26AA12'),'ownership','on'),
 (pg_temp.t('PV26AB01'),'transport','on'), (pg_temp.t('PV26AB05'),'transport','on'),
 (pg_temp.t('PV26AA15'),'assessment','on');

insert into tenant_addons (tenant_id, addon_id, starts_at)
select pg_temp.t('PV26AA03'), id, timestamptz '2026-11-03' from addons where key = 'drivers_10'
union all select pg_temp.t('PV26AA03'), id, timestamptz '2026-11-22' from addons where key = 'sms_1000';

insert into branches (tenant_id, name, city_id) values
 (pg_temp.t('CO26AB02'),'فرع العليا',pg_temp.city('الرياض')), (pg_temp.t('CO26AB02'),'فرع الدمام',pg_temp.city('الدمام')),
 (pg_temp.t('CO26AB02'),'فرع جدة',pg_temp.city('جدة')), (pg_temp.t('CO26AB02'),'المركز الرئيسي',pg_temp.city('الرياض')),
 (pg_temp.t('PV26AA03'),'السلي',pg_temp.city('الرياض'));
insert into cost_centres (tenant_id, branch_id, name, budget_minor)
select b.tenant_id, b.id, b.name, x.budget from branches b join (values ('فرع العليا',5000000::bigint),('فرع الدمام',1500000),('فرع جدة',800000),('المركز الرئيسي',500000)) x(n,budget) on x.n = b.name
 where b.tenant_id = pg_temp.t('CO26AB02');

insert into credit_accounts (tenant_id, limit_minor, terms_days, approved_at) values
 (pg_temp.t('CO26AB02'), 15000000, 30, '2026-03-10'), (pg_temp.t('CO26AA05'), 10000000, 30, '2026-02-20');

insert into auction_settings (tenant_id, buyer_commission_bp, seller_commission_bp, deposit_individual_minor, admin_fee_minor)
values (pg_temp.t('PV26AA12'), 250, 250, 500000, 15000);
insert into auction_platform_rules default values;

-- Tenant roles (templates copied per tenant)
insert into roles (scope, tenant_id, key, name_ar, is_system, mfa_required)
select 'tenant', t.id, r.key, r.name_ar, true, r.mfa from tenants t
 cross join (values ('owner','مدير المنشأة',true),('ops_manager','مدير العمليات',false),('dispatcher','مُرسِل',false),('ops_supervisor','مشرف عمليات',false),
                    ('warehouse_keeper','مشرف المستودع',false),('finance','المالية',true),('driver','سائق',false),('employee','موظف',false),
                    ('branch_manager','مدير فرع',false),('assessor','مقدّر',false)) r(key, name_ar, mfa);

-- ---------------- Users & memberships -----------------------------------
insert into users (code, phone, phone_verified_at, email, name, nafath_verified_at, national_id_last4, is_platform_staff, mfa_required) values
 ('US26AA01','+966501110001','2026-01-05','waleed@caraj.sa','وليد',null,null,true,true),
 ('US26AA02','+966501110002','2026-03-02','noura@alofuq.sa','نورة السبيعي',null,null,false,false),
 ('US26AA03','+966501110003','2026-03-02','cfo@alofuq.sa','فيصل الدوسري',null,null,false,true),
 ('US26AC02','+966501110010','2026-02-20','khaled@safe-transport.sa','خالد المطيري',null,null,false,true),
 ('US26AC17','+966501110017','2026-02-21',null,'تركي السبيعي',null,null,false,false),
 ('US26AC05','+966501110020','2026-02-22',null,'أحمد الزهراني',null,null,false,false),
 ('US26AC08','+966501110030','2026-03-05','saad@gulf-auctions.sa','سعد العنزي',null,null,false,true),
 ('US26AC11','+966501110040','2026-03-15',null,'ماجد',null,null,false,false),
 ('US26AB12','+966503182218','2025-12-01','a.alghamdi@example.sa','عبدالله الغامدي','2025-12-01','7731',false,false),
 ('US26AF12','+966551200193','2026-11-20',null,'فهد بن سعد العتيبي',null,'0482',false,false),
 ('US26AF13','+966551200214','2026-04-02',null,'سلمان القحطاني',null,null,false,false),
 ('US26AF14','+966551200377','2026-05-11',null,'محمد الشهري',null,null,false,false),
 ('US26AF20','+966551200588','2026-04-09',null,'ياسر الحربي',null,null,false,false),
 ('US26AA04','+966501110004','2026-01-05','reem@caraj.sa','ريم',null,null,true,false),
 ('US26AA05','+966501110005','2026-01-05','sara@caraj.sa','سارة القحطاني',null,null,true,true);

insert into platform_staff (user_id, role_id) values
 (pg_temp.u('US26AA01'), pg_temp.role(null,'super_admin')), (pg_temp.u('US26AA04'), pg_temp.role(null,'support')),
 (pg_temp.u('US26AA05'), pg_temp.role(null,'platform_finance'));

insert into memberships (tenant_id, user_id, role_id, branch_id, title) values
 (pg_temp.t('CO26AB02'), pg_temp.u('US26AA02'), pg_temp.role('CO26AB02','ops_manager'), null, 'مديرة العمليات'),
 (pg_temp.t('CO26AB02'), pg_temp.u('US26AA03'), pg_temp.role('CO26AB02','finance'), null, 'المدير المالي'),
 (pg_temp.t('PV26AA03'), pg_temp.u('US26AC02'), pg_temp.role('PV26AA03','owner'), null, 'مدير المنشأة'),
 (pg_temp.t('PV26AA03'), pg_temp.u('US26AC17'), pg_temp.role('PV26AA03','ops_supervisor'), null, 'مشرف عمليات'),
 (pg_temp.t('PV26AA03'), pg_temp.u('US26AF12'), pg_temp.role('PV26AA03','driver'), (select id from branches where name='السلي'), 'سائق'),
 (pg_temp.t('PV26AA03'), pg_temp.u('US26AF13'), pg_temp.role('PV26AA03','driver'), null, 'سائق'),
 (pg_temp.t('PV26AA03'), pg_temp.u('US26AF14'), pg_temp.role('PV26AA03','driver'), null, 'سائق'),
 (pg_temp.t('PV26AA07'), pg_temp.u('US26AC05'), pg_temp.role('PV26AA07','warehouse_keeper'), null, 'مشرف المستودع'),
 (pg_temp.t('PV26AA12'), pg_temp.u('US26AC08'), pg_temp.role('PV26AA12','owner'), null, 'مدير المنشأة'),
 (pg_temp.t('PV26AA15'), pg_temp.u('US26AC11'), pg_temp.role('PV26AA15','assessor'), null, 'مقدّر أول'),
 (pg_temp.t('PV26AB01'), pg_temp.u('US26AF20'), pg_temp.role('PV26AB01','driver'), null, 'سائق');

-- ---------------- Catalog & locations -------------------------------------
insert into brands (name_ar, name_en) values ('تويوتا','Toyota'),('هيونداي','Hyundai'),('شيفروليه','Chevrolet'),('نيسان','Nissan');
insert into models (brand_id, name_ar, name_en)
select b.id, x.ar, x.en from brands b join (values ('Toyota','كامري','Camry'),('Toyota','هايلكس','Hilux'),('Hyundai','إلنترا','Elantra'),
  ('Hyundai','توسان','Tucson'),('Chevrolet','تاهو','Tahoe'),('Nissan','باترول','Patrol')) x(b,ar,en) on x.b = b.name_en;
insert into trims (model_id, name, year_from, year_to, body_type, fuel, transmission)
select m.id, x.tr, x.y1, x.y2::smallint, x.bt::body_type, 'petrol', 'auto' from models m join (values
  ('Camry','GLE',2022,null,'sedan'),('Hilux','GLX',2020,null,'pickup'),('Elantra','Smart',2021,null,'sedan'),
  ('Tucson','Comfort',2022,null,'suv'),('Tahoe','LT',2019,null,'suv'),('Patrol','LE',2019,null,'suv')) x(m,tr,y1,y2,bt) on x.m = m.name_en;

insert into locations (type, name, owner_tenant_id, city_id, district, address, national_address_code, lat, lng, capacity, hours) values
 ('warehouse','مستودعات الشرقية · السلي',pg_temp.t('PV26AA07'),pg_temp.city('الرياض'),'السلي','طريق الخرج، السلي',null,24.5951,46.8231,240,'{"sun":["07:00","22:00"],"mon":["07:00","22:00"],"tue":["07:00","22:00"],"wed":["07:00","22:00"],"thu":["07:00","22:00"],"sat":["09:00","17:00"]}'),
 ('assessment_centre','مركز تقدير معتمد · الملز',pg_temp.t('PV26AA15'),pg_temp.city('الرياض'),'الملز','شارع الستين',null,24.6588,46.7375,30,'{"sun":["08:00","20:00"]}'),
 ('auction_yard','ساحة مزادات الخليج',pg_temp.t('PV26AA12'),pg_temp.city('الرياض'),'المشاعل','طريق الدمام',null,24.7426,46.8833,400,'{}'),
 ('other','مكتب نقل الملكية · مزادات الخليج',pg_temp.t('PV26AA12'),pg_temp.city('الرياض'),'المشاعل','طريق الدمام',null,24.7420,46.8840,null,'{}');

insert into bays (tenant_id, location_id, code, zone, covered, status)
select pg_temp.t('PV26AA07'), pg_temp.loc('مستودعات الشرقية · السلي'), x.c, left(x.c,1), true, x.s from (values ('B-12','occupied'),('B-14','occupied'),('C-03','occupied'),('C-04','occupied'),('A-01','free'),('A-02','free')) x(c,s);

insert into storage_packages (tenant_id, name, features, price_day_minor, price_month_minor) values
 (pg_temp.t('PV26AA07'),'أساسي','{مظلل,حراسة 24 ساعة}',2500,55000),
 (pg_temp.t('PV26AA07'),'مميّز','{مظلل,حراسة 24 ساعة,غسيل شهري,تشغيل دوري,فحص الإطارات}',3500,85000);
insert into storage_rates (tenant_id, location_id, body_type, price_day_minor, price_month_minor) values
 (pg_temp.t('PV26AA07'), pg_temp.loc('مستودعات الشرقية · السلي'), 'sedan', 3000, 70000),
 (pg_temp.t('PV26AA07'), pg_temp.loc('مستودعات الشرقية · السلي'), 'suv', 3500, 85000);
insert into transport_rates (tenant_id, from_city_id, to_city_id, price_sedan_minor, price_suv_minor, price_assessment_roundtrip_minor) values
 (pg_temp.t('PV26AA03'), pg_temp.city('الرياض'), pg_temp.city('الرياض'), 15000, 18000, 24000),
 (pg_temp.t('PV26AA03'), pg_temp.city('الرياض'), pg_temp.city('الدمام'), 85000, 99000, null),
 (pg_temp.t('PV26AB01'), pg_temp.city('الرياض'), pg_temp.city('الدمام'), 85000, 99000, null);

insert into trucks (tenant_id, plate_letters, plate_digits, kind, capacity, suits, branch_id) values
 (pg_temp.t('PV26AA03'),'RSD','4721','hydraulic_flatbed',1,'{sedan,suv,pickup}',(select id from branches where name='السلي'));
insert into driver_profiles (user_id, tenant_id, licence_expires_on, truck_id, status, approved_at)
values (pg_temp.u('US26AF13'), pg_temp.t('PV26AA03'), '2027-09-30', null, 'active', '2026-04-03'),
       (pg_temp.u('US26AF14'), pg_temp.t('PV26AA03'), '2028-01-15', null, 'active', '2026-05-12'),
       (pg_temp.u('US26AF12'), pg_temp.t('PV26AA03'), '2028-03-14', (select id from trucks where plate_digits='4721'), 'pending_review', null),
       (pg_temp.u('US26AF20'), pg_temp.t('PV26AB01'), '2027-12-01', null, 'active', '2026-04-10');
insert into driver_invites (tenant_id, name, phone, national_id_last4, truck_id, branch_id, token_hash, expires_at, status, user_id, invited_by, created_at)
values (pg_temp.t('PV26AA03'),'فهد بن سعد العتيبي','+966551200193','0482',(select id from trucks where plate_digits='4721'),(select id from branches where name='السلي'),
        encode(digest('demo-invite-fahd','sha256'),'hex'),'2026-11-23 10:00','accepted',pg_temp.u('US26AF12'),pg_temp.u('US26AC02'),'2026-11-20 10:00');

-- ---------------- Provider customers (wf-19) -------------------------------
insert into provider_customers (tenant_id, ref, kind, name, cr_number, cr_verified_at, contact_name, phone, phone_verified_at, invite_status, invited_at) values
 (pg_temp.t('PV26AA07'),'EX-0007','external_company','مؤسسة الريان لتأجير السيارات','1010334455','2026-10-01','منصور الريان','+966502220007',null,'sent','2026-11-10'),
 (pg_temp.t('PV26AA07'),'EX-0011','individual','سلطان بن فهد العنزي',null,null,'سلطان بن فهد العنزي','+966502220011','2026-11-29 09:42','none',null),
 (pg_temp.t('PV26AA07'),'EX-0012','external_company','ورشة الجزيرة للصيانة','1010998800',null,'عادل','+966502220012',null,'none',null);

-- ---------------- Vehicles ------------------------------------------------
insert into vehicles (code, owner_user_id, trim_id, year, color, vin, plate_letters, plate_digits, odometer_km, status, estimated_value_minor) values
 ('VH26AB31', pg_temp.u('US26AB12'), pg_temp.trim('Elantra','Smart',2022), 2022, 'أسود', 'KMHL14JA5NA123456', 'DRS','8812', 47300, 'with_owner', 4950000),
 ('VH26AB32', pg_temp.u('US26AB12'), pg_temp.trim('Tahoe','LT',2022), 2022, 'أبيض', '1GNSKBKD5NR123456', 'SAD','4410', 61200, 'in_transit', null),
 ('VH26AB33', pg_temp.u('US26AB12'), pg_temp.trim('Tucson','Comfort',2023), 2023, 'رمادي', 'KM8J3CA46PU123456', 'BKR','2207', 18400, 'in_warehouse', null);
insert into vehicles (code, owner_tenant_id, trim_id, year, color, vin, plate_letters, plate_digits, odometer_km, status, cost_centre_id) values
 ('VH26AC19', pg_temp.t('CO26AB02'), pg_temp.trim('Camry','GLE',2024), 2024, 'أبيض', '4T1B11HK5RU123456', 'ABJ','1234', 21800, 'in_warehouse', (select id from cost_centres where name='فرع العليا')),
 ('VH26AC20', pg_temp.t('CO26AB02'), pg_temp.trim('Camry','GLE',2024), 2024, 'فضي',  '4T1B11HK8RU204417', 'LTD','6630', 33100, 'in_auction', (select id from cost_centres where name='فرع العليا')),
 ('VH26AC21', pg_temp.t('CO26AB02'), pg_temp.trim('Tucson','Comfort',2023), 2023, 'أبيض', 'KM8J3CA46PU204455', 'KZD','5580', 40200, 'in_auction', null),
 ('VH26AC22', pg_temp.t('CO26AB02'), pg_temp.trim('Hilux','GLX',2022), 2022, 'أبيض', 'MR0FA3CD5N0123456', 'TNR','3307', 88000, 'in_transit', (select id from cost_centres where name='فرع الدمام')),
 ('VH26AC23', pg_temp.t('CO26AB02'), pg_temp.trim('Elantra','Smart',2022), 2022, 'أزرق', 'KMHL14JA5NA204488', 'NSR','4120', 52000, 'with_owner', null),
 ('VH26AC24', pg_temp.t('CO26AB02'), pg_temp.trim('Tahoe','LT',2020), 2020, 'أسود', '1GNSKBKD5LR123499', null, null, 97000, 'in_auction', null),
 ('VH26AC25', pg_temp.t('CO26AB02'), pg_temp.trim('Camry','GLE',2024), 2024, 'أبيض', '4T1B11HK2RU198811', 'HRD','5521', 26400, 'sold', null);
insert into vehicles (code, owner_tenant_id, trim_id, year, color, plate_letters, plate_digits, odometer_km, status) values
 ('VH26AC30', pg_temp.t('PV26AA12'), pg_temp.trim('Patrol','LE',2021), 2021, 'أبيض', 'GHR', '9014', 76000, 'in_auction');
insert into vehicles (code, owner_customer_id, trim_id, year, plate_letters, plate_digits, status)
values ('VH26AD01', (select id from provider_customers where ref='EX-0011'), pg_temp.trim('Elantra','Smart',2022), 2022, 'RKB','7340','in_warehouse');

-- ---------------- Orders ---------------------------------------------------
-- Individual (US26AB12)
insert into orders (code, service, source, customer_kind, customer_user_id, provider_tenant_id, vehicle_id, status, payment_mode, price_minor, vat_minor, total_minor, platform_fee_minor, platform_fee_vat_minor, customer_name_snapshot, customer_phone_masked, scheduled_at, completed_at, created_by, created_at) values
 ('TR26AM18','transport','app','individual',pg_temp.u('US26AB12'),pg_temp.t('PV26AA03'),pg_temp.v('VH26AB31'),'accepted','escrow',15000,2250,17250,1500,225,'عبدالله الغامدي','+966 50 ••• 2218','2026-11-29 14:00',null,pg_temp.u('US26AB12'),'2026-11-19 09:41'),
 ('TR26AM09','transport','app','individual',pg_temp.u('US26AB12'),pg_temp.t('PV26AA03'),pg_temp.v('VH26AB31'),'completed','escrow',15000,2250,17250,1500,225,'عبدالله الغامدي','+966 50 ••• 2218','2026-11-28 14:00','2026-11-28 16:31',pg_temp.u('US26AB12'),'2026-11-26 20:10'),
 ('TR26AM02','transport','app','individual',pg_temp.u('US26AB12'),pg_temp.t('PV26AB01'),pg_temp.v('VH26AB32'),'in_progress','escrow',99000,14850,113850,1500,225,'عبدالله الغامدي','+966 50 ••• 2218','2026-11-29 08:00',null,pg_temp.u('US26AB12'),'2026-11-27 18:02'),
 ('ST26AC31','storage','app','individual',pg_temp.u('US26AB12'),pg_temp.t('PV26AA07'),pg_temp.v('VH26AB33'),'in_progress','escrow',85000,12750,97750,4250,638,'عبدالله الغامدي','+966 50 ••• 2218','2026-11-02 10:00',null,pg_temp.u('US26AB12'),'2026-11-01 21:15');
-- Company (CO26AB02)
insert into orders (code, service, source, customer_kind, client_tenant_id, customer_user_id, provider_tenant_id, vehicle_id, status, payment_mode, approval_status, cost_centre_id, price_minor, vat_minor, total_minor, platform_fee_minor, platform_fee_vat_minor, customer_name_snapshot, scheduled_at, completed_at, created_by, created_at) values
 ('TR26AK31','transport','web','company',pg_temp.t('CO26AB02'),pg_temp.u('US26AA02'),pg_temp.t('PV26AA03'),pg_temp.v('VH26AC19'),'completed','credit','approved',(select id from cost_centres where name='فرع العليا'),18000,2700,20700,1500,225,'شركة الأفق لتأجير السيارات','2026-11-12 07:30','2026-11-12 08:51',pg_temp.u('US26AA02'),'2026-11-11 16:20'),
 ('ST26AC12','storage','web','company',pg_temp.t('CO26AB02'),pg_temp.u('US26AA02'),pg_temp.t('PV26AA07'),pg_temp.v('VH26AC19'),'in_progress','credit','approved',(select id from cost_centres where name='فرع العليا'),0,0,0,0,0,'شركة الأفق لتأجير السيارات','2026-11-12 09:30',null,pg_temp.u('US26AA02'),'2026-11-11 16:21'),
 ('TR26AK47','assessment','web','company',pg_temp.t('CO26AB02'),pg_temp.u('US26AA02'),pg_temp.t('PV26AA03'),pg_temp.v('VH26AC19'),'assigned','credit','approved',(select id from cost_centres where name='فرع العليا'),24000,3600,27600,1000,150,'شركة الأفق لتأجير السيارات','2026-11-29 10:00',null,pg_temp.u('US26AA02'),'2026-11-27 12:00'),
 ('TR26AM05','transport','web','company',pg_temp.t('CO26AB02'),pg_temp.u('US26AA02'),pg_temp.t('PV26AB01'),pg_temp.v('VH26AC22'),'in_progress','credit','approved',(select id from cost_centres where name='فرع الدمام'),99000,14850,113850,1500,225,'شركة الأفق لتأجير السيارات','2026-11-29 06:00',null,pg_temp.u('US26AA02'),'2026-11-27 13:00'),
 ('TR26AJ88','transport','web','company',pg_temp.t('CO26AB02'),pg_temp.u('US26AA02'),pg_temp.t('PV26AB05'),pg_temp.v('VH26AC23'),'completed','credit','approved',null,65000,9750,74750,1500,225,'شركة الأفق لتأجير السيارات','2026-11-18 07:00','2026-11-29 09:10',pg_temp.u('US26AA02'),'2026-11-17 11:00');
-- Provider manual order (EX-0011, consent OTP 09:42)
insert into orders (code, service, source, customer_kind, provider_customer_id, provider_tenant_id, vehicle_id, created_by_provider, status, payment_mode, price_minor, vat_minor, total_minor, platform_fee_minor, platform_fee_vat_minor, customer_name_snapshot, created_by, created_at) values
 ('ST26AC45','storage','provider_manual','external',(select id from provider_customers where ref='EX-0011'),pg_temp.t('PV26AA07'),pg_temp.v('VH26AD01'),true,'accepted','pay_at_exit',70000,10500,80500,3500,525,'سلطان بن فهد العنزي',pg_temp.u('US26AC05'),'2026-11-29 09:45');

insert into transport_orders (order_id, vehicle_condition, truck_kind, window_start, window_end, is_assessment_trip) values
 (pg_temp.o('TR26AM18'),'runs','hydraulic_flatbed','2026-11-29 14:00','2026-11-29 16:00',false),
 (pg_temp.o('TR26AM09'),'runs','hydraulic_flatbed','2026-11-28 14:00','2026-11-28 16:00',false),
 (pg_temp.o('TR26AM02'),'runs','enclosed_flatbed','2026-11-29 08:00','2026-11-29 16:30',false),
 (pg_temp.o('TR26AK31'),'runs','flatbed','2026-11-12 07:30','2026-11-12 09:00',false),
 (pg_temp.o('TR26AK47'),'runs','flatbed','2026-11-29 10:00','2026-11-29 15:00',true),
 (pg_temp.o('TR26AM05'),'runs','carrier_8','2026-11-29 06:00','2026-11-29 18:00',false),
 (pg_temp.o('TR26AJ88'),'runs','flatbed','2026-11-18 07:00','2026-11-18 13:00',false);
insert into transport_stops (order_id, seq, role, kind, location_id, address, lat, lng) values
 (pg_temp.o('TR26AM18'),1,'pickup','address',null,'الرياض، حي النرجس',24.8366,46.6577),
 (pg_temp.o('TR26AM18'),2,'final','address',null,'الرياض، حي الملز',24.6650,46.7330),
 (pg_temp.o('TR26AM09'),1,'pickup','address',null,'الرياض، حي الملز',24.6650,46.7330),
 (pg_temp.o('TR26AM09'),2,'final','address',null,'الرياض، حي النرجس',24.8366,46.6577),
 (pg_temp.o('TR26AM02'),1,'pickup','address',null,'الرياض، حي النرجس',24.8366,46.6577),
 (pg_temp.o('TR26AM02'),2,'final','address',null,'الدمام، حي الشاطئ',26.4590,50.1150),
 (pg_temp.o('TR26AK31'),1,'pickup','address',null,'الرياض، حي العليا',24.6990,46.6850),
 (pg_temp.o('TR26AK31'),2,'final','warehouse',pg_temp.loc('مستودعات الشرقية · السلي'),null,24.5951,46.8231),
 (pg_temp.o('TR26AK47'),1,'pickup','warehouse',pg_temp.loc('مستودعات الشرقية · السلي'),null,24.5951,46.8231),
 (pg_temp.o('TR26AK47'),2,'stop','assessment_centre',pg_temp.loc('مركز تقدير معتمد · الملز'),null,24.6588,46.7375),
 (pg_temp.o('TR26AK47'),3,'final','warehouse',pg_temp.loc('مستودعات الشرقية · السلي'),null,24.5951,46.8231),
 (pg_temp.o('TR26AM05'),1,'pickup','address',null,'الرياض، حي العليا',24.6990,46.6850),
 (pg_temp.o('TR26AM05'),2,'final','address',null,'الدمام، فرع الأفق',26.4207,50.0888),
 (pg_temp.o('TR26AJ88'),1,'pickup','address',null,'الرياض، حي العليا',24.6990,46.6850),
 (pg_temp.o('TR26AJ88'),2,'final','address',null,'بريدة، فرع الأفق',26.3592,43.9818);
update transport_stops set otp_required = true where role = 'final';

insert into transport_assignments (order_id, driver_user_id, truck_id, assigned_by, assigned_at) values
 (pg_temp.o('TR26AM18'), pg_temp.u('US26AF14'), null, pg_temp.u('US26AC17'), '2026-11-29 09:00'),
 (pg_temp.o('TR26AM09'), pg_temp.u('US26AF13'), null, pg_temp.u('US26AC17'), '2026-11-28 12:00'),
 (pg_temp.o('TR26AM02'), pg_temp.u('US26AF20'), null, null, '2026-11-28 18:00'),
 (pg_temp.o('TR26AK31'), pg_temp.u('US26AF13'), null, pg_temp.u('US26AC17'), '2026-11-11 18:00');

insert into handovers (order_id, stop_id, kind, recipient_name, confirmed_at, driver_user_id)
select pg_temp.o('TR26AK31'), s.id, 'delivery', 'أحمد الزهراني', '2026-11-12 08:51', pg_temp.u('US26AF13') from transport_stops s where s.order_id = pg_temp.o('TR26AK31') and s.seq = 2;
insert into handover_certificates (code, handover_id, order_id, issued_at)
select 'HC26AA09', h.id, h.order_id, '2026-11-12 08:52' from handovers h where h.order_id = pg_temp.o('TR26AK31');
insert into handovers (order_id, stop_id, kind, recipient_name, confirmed_at, driver_user_id)
select pg_temp.o('TR26AM09'), s.id, 'delivery', 'عبدالله الغامدي', '2026-11-28 16:31', pg_temp.u('US26AF13') from transport_stops s where s.order_id = pg_temp.o('TR26AM09') and s.seq = 2;

insert into storage_orders (order_id, warehouse_location_id, package_id, unit, qty, start_date, end_date, auto_renew, bay_id) values
 (pg_temp.o('ST26AC31'), pg_temp.loc('مستودعات الشرقية · السلي'), (select id from storage_packages where name='مميّز'), 'month', 1, '2026-11-02', '2026-12-02', true, (select id from bays where code='C-03')),
 (pg_temp.o('ST26AC12'), pg_temp.loc('مستودعات الشرقية · السلي'), null, 'day', 1, '2026-11-12', null, false, (select id from bays where code='B-12')),
 (pg_temp.o('ST26AC45'), pg_temp.loc('مستودعات الشرقية · السلي'), null, 'month', 1, '2026-11-29', null, false, (select id from bays where code='A-01'));
update bays set status = 'occupied' where code = 'A-01';

insert into storage_renewals (order_id, period_start, period_end, amount_minor, status, grace_until, daily_rate_minor) values
 (pg_temp.o('ST26AC31'), '2026-12-02', '2027-01-02', 97750, 'scheduled', null, 3500);

-- Assessment trip
insert into assessment_jobs (trip_order_id, centre_tenant_id, centre_location_id, vehicle_id, requested_by_tenant_id, status, assessor_user_id)
values (pg_temp.o('TR26AK47'), pg_temp.t('PV26AA15'), pg_temp.loc('مركز تقدير معتمد · الملز'), pg_temp.v('VH26AC19'), pg_temp.t('CO26AB02'), 'expected', pg_temp.u('US26AC11'));
insert into exit_requests (order_id, type, reason, linked_order_id, status, scheduled_at)
values (pg_temp.o('ST26AC12'), 'temporary', 'assessment', pg_temp.o('TR26AK47'), 'prepared', '2026-11-29 10:00');
-- two more assessment jobs at earlier stages so the portal queue + live estimate form are demoable
-- (older created_at → they sort after the 'expected' TR26AK47 job, keeping it first).
insert into assessment_jobs (trip_order_id, centre_tenant_id, centre_location_id, vehicle_id, requested_by_tenant_id, status, assessor_user_id, arrived_at, created_at) values
 (pg_temp.o('TR26AM05'), pg_temp.t('PV26AA15'), pg_temp.loc('مركز تقدير معتمد · الملز'), pg_temp.v('VH26AC22'), pg_temp.t('CO26AB02'), 'estimating', pg_temp.u('US26AC11'), now() - interval '2 hours', now() - interval '2 hours'),
 (pg_temp.o('TR26AM02'), pg_temp.t('PV26AA15'), pg_temp.loc('مركز تقدير معتمد · الملز'), pg_temp.v('VH26AC20'), pg_temp.t('CO26AB02'), 'arrived', pg_temp.u('US26AC11'), now() - interval '20 minutes', now() - interval '25 minutes');

-- ---------------- Auctions --------------------------------------------------
insert into auction_events (tenant_id, title, format, visibility, starts_at, ends_at, status) values
 (pg_temp.t('PV26AA12'),'مزاد سيارات التأجير · أكتوبر','timed_staggered','both','2026-10-20 18:00','2026-10-27 21:00','closed'),
 (pg_temp.t('PV26AA12'),'مزاد سيارات التأجير · نوفمبر','timed_staggered','both','2026-11-24 18:00','2026-11-29 22:00','live'),
 (pg_temp.t('PV26AA12'),'مزاد ديسمبر','timed_staggered','both','2026-12-20 18:00','2026-12-27 22:00','scheduled');

insert into listings (code, tenant_id, event_id, lot_no, vehicle_id, source, seller_tenant_id, start_minor, reserve_minor, increment_minor, location_kind, location_id, bay_id, closes_at, current_bid_minor, bid_count, status, inspection) values
 ('AU26AB14', pg_temp.t('PV26AA12'), (select id from auction_events where title like '%نوفمبر'), 14, pg_temp.v('VH26AC20'), 'company_consignment', pg_temp.t('CO26AB02'), 6200000, 8800000, 50000, 'caraj_warehouse', pg_temp.loc('مستودعات الشرقية · السلي'), (select id from bays where code='B-14'), '2026-11-29 21:05', 8700000, 42, 'live', '{"sections":{"eng":{"status":"ok","note":"لا تسريب · صوت طبيعي"},"gear":{"status":"ok","note":"تبديل سلس"},"body":{"status":"note","note":"خدش سطحي في الصدام الخلفي"},"int":{"status":"ok","note":"نظيفة"},"tyres":{"status":"note","note":"الأمامية 60% · الخلفية 70%"},"elec":{"status":"ok","note":"كل الأنظمة تعمل"}},"score":9.1,"inspector":"فيصل","at":"2026-11-18"}'),
 ('AU26AB15', pg_temp.t('PV26AA12'), (select id from auction_events where title like '%نوفمبر'), 15, pg_temp.v('VH26AC21'), 'company_consignment', pg_temp.t('CO26AB02'), 5500000, 7100000, 50000, 'caraj_warehouse', pg_temp.loc('مستودعات الشرقية · السلي'), (select id from bays where code='C-04'), '2026-11-29 21:06', 7350000, 28, 'live', '{"score":8.7}'),
 ('AU26AB21', pg_temp.t('PV26AA12'), (select id from auction_events where title like '%نوفمبر'), 16, pg_temp.v('VH26AC30'), 'provider_stock', null, 12000000, 16500000, 100000, 'yard', pg_temp.loc('ساحة مزادات الخليج'), null, '2026-11-29 21:07', 15800000, 31, 'live', '{"score":8.4}'),
 ('AU26AB11', pg_temp.t('PV26AA12'), (select id from auction_events where title like '%نوفمبر'), 11, pg_temp.v('VH26AC24'), 'company_consignment', pg_temp.t('CO26AB02'), 9000000, 11800000, 100000, 'yard', pg_temp.loc('ساحة مزادات الخليج'), null, '2026-11-29 20:59', 11200000, 19, 'below_reserve', '{"score":7.9}'),
 ('AU26AA95', pg_temp.t('PV26AA12'), (select id from auction_events where title like '%أكتوبر'), 7, pg_temp.v('VH26AC25'), 'company_consignment', pg_temp.t('CO26AB02'), 7000000, 9000000, 50000, 'yard', pg_temp.loc('ساحة مزادات الخليج'), null, '2026-10-27 20:30', 9200000, 24, 'sold', '{"score":9.4}');
update listings set seller_user_id = null where code = 'AU26AB21';

insert into listing_requests (code, provider_tenant_id, source, seller_user_id, vehicle_id, reserve_minor, km, status, proposed_event_id, created_at)
values ('AR26AA07', pg_temp.t('PV26AA12'), 'individual_app', pg_temp.u('US26AB12'), pg_temp.v('VH26AB31'), 4200000, 47300, 'new', (select id from auction_events where title = 'مزاد ديسمبر'), '2026-11-28 19:20');

insert into bidder_profiles (user_id, kyc, kyc_verified_at, status) values (pg_temp.u('US26AB12'), 'nafath', '2025-12-01', 'active');
insert into bidder_profiles (bidder_tenant_id, kyc, kyc_verified_at, status) values (pg_temp.t('CO26AB02'), 'wathq', '2026-03-02', 'active');
insert into payments (purpose, payer_user_id, method, amount_minor, gateway_ref, status, captured_at, created_at)
values ('auction_deposit', pg_temp.u('US26AB12'), 'mada', 500000, 'pay_demo_dep_0001', 'captured', '2026-10-19 12:00', '2026-10-19 12:00');
insert into deposits (bidder_id, auction_tenant_id, amount_minor, backing, payment_id, status)
values ((select id from bidder_profiles where user_id = pg_temp.u('US26AB12')), pg_temp.t('PV26AA12'), 500000, 'payment', (select id from payments where gateway_ref='pay_demo_dep_0001'), 'held');

insert into bids (listing_id, bidder_id, placed_by, amount_minor, at) values
 ((select id from listings where code='AU26AB21'), (select id from bidder_profiles where user_id = pg_temp.u('US26AB12')), pg_temp.u('US26AB12'), 15800000, '2026-11-29 12:41'),
 ((select id from listings where code='AU26AB15'), (select id from bidder_profiles where user_id = pg_temp.u('US26AB12')), pg_temp.u('US26AB12'), 7200000, '2026-11-28 22:10'),
 ((select id from listings where code='AU26AA95'), (select id from bidder_profiles where user_id = pg_temp.u('US26AB12')), pg_temp.u('US26AB12'), 9200000, '2026-10-27 20:29');
insert into bid_flags (listing_id, kind, bidder_ids) values ((select id from listings where code='AU26AB14'), 'shared_device', array[(select id from bidder_profiles where bidder_tenant_id = pg_temp.t('CO26AB02'))]);

-- Earlier win: Camry HRD 5521 → AU order shell, sale, ownership transfer OT26AA47
insert into orders (code, service, source, customer_kind, customer_user_id, provider_tenant_id, vehicle_id, status, payment_mode, price_minor, addons_minor, vat_minor, total_minor, platform_fee_minor, platform_fee_vat_minor, customer_name_snapshot, completed_at, created_at)
values ('AU26AA95','auction','auction','individual',pg_temp.u('US26AB12'),pg_temp.t('PV26AA12'),pg_temp.v('VH26AC25'),'completed','escrow',9200000,230000,34500,9464500,138000,20700,'عبدالله الغامدي','2026-10-29 11:00','2026-10-27 20:30');
insert into sales (listing_id, order_id, winner_bidder_id, hammer_minor, buyer_commission_minor, seller_commission_minor, platform_fee_minor, due_at, stage)
values ((select id from listings where code='AU26AA95'), pg_temp.o('AU26AA95'), (select id from bidder_profiles where user_id = pg_temp.u('US26AB12')), 9200000, 230000, 230000, 138000, '2026-10-29 20:30', 'ownership');
insert into orders (code, service, source, customer_kind, customer_user_id, provider_tenant_id, vehicle_id, status, payment_mode, price_minor, vat_minor, total_minor, platform_fee_minor, platform_fee_vat_minor, customer_name_snapshot, created_at)
values ('OT26AA47','ownership','auction','individual',pg_temp.u('US26AB12'),pg_temp.t('PV26AA12'),pg_temp.v('VH26AC25'),'in_progress','escrow',15000,2250,17250,2000,300,'عبدالله الغامدي','2026-10-29 12:00');
insert into ownership_doc_templates (tenant_id, type, fee_minor, sla_hours, documents) values
 (pg_temp.t('PV26AA12'),'post_auction',15000,48,'[{"key":"buyer_id","name_ar":"هوية المشتري","required":true},{"key":"seller_auth","name_ar":"تفويض البائع (الشركة)","required":true},{"key":"sale_contract","name_ar":"عقد البيع من المزاد","required":true},{"key":"insurance","name_ar":"تأمين المركبة باسم المشتري","required":true}]'),
 (pg_temp.t('PV26AA12'),'individual_to_individual',15000,24,'[{"key":"seller_id","name_ar":"هوية البائع","required":true},{"key":"buyer_id","name_ar":"هوية المشتري","required":true},{"key":"insurance","name_ar":"تأمين المركبة","required":true}]');
insert into ownership_transfers (order_id, type, seller_tenant_id, seller_name, buyer_user_id, buyer_name, contract_price_minor, sale_id, status)
values (pg_temp.o('OT26AA47'),'post_auction',pg_temp.t('CO26AB02'),'شركة الأفق لتأجير السيارات',pg_temp.u('US26AB12'),'عبدالله الغامدي',9200000,(select id from sales where order_id = pg_temp.o('AU26AA95')),'verifying');
insert into ownership_documents (order_id, doc_key, status)
select pg_temp.o('OT26AA47'), k, 'verified' from unnest(array['buyer_id','seller_auth','sale_contract','insurance']) k;
update sales set ownership_transfer_id = pg_temp.o('OT26AA47') where order_id = pg_temp.o('AU26AA95');

-- ---------------- Money: ledger accounts & demo postings -------------------
insert into ledger_accounts (owner_type, kind) values ('platform','escrow'),('platform','revenue'),('platform','vat_output'),('platform','gateway_clearing'),('platform','claims_hold'),('platform','bank');
insert into ledger_accounts (owner_type, user_id, kind) values ('user', pg_temp.u('US26AB12'), 'wallet');
insert into ledger_accounts (owner_type, tenant_id, kind)
select 'tenant', t.id, k from tenants t cross join unnest(array['payable','receivable']) k where t.type = 'provider';
insert into ledger_accounts (owner_type, tenant_id, kind) values ('tenant', pg_temp.t('CO26AB02'), 'credit_receivable'), ('tenant', pg_temp.t('CO26AA05'), 'credit_receivable');

create function pg_temp.acct(ot text, c text, k text) returns uuid language sql as $$
  select a.id from ledger_accounts a
   where a.owner_type = ot and a.kind = k
     and (ot = 'platform' or a.tenant_id = (select id from tenants where code = c) or a.user_id = (select id from users where code = c)) $$;
create function pg_temp.post(kind text, ref text, memo text, dr uuid, cr uuid, amt bigint, at timestamptz) returns void language plpgsql as $$
declare tx uuid;
begin
  insert into ledger_transactions (kind, ref_code, memo, created_at) values (kind, ref, memo, at) returning id into tx;
  insert into ledger_entries (transaction_id, account_id, debit_minor, created_at) values (tx, dr, amt, at);
  insert into ledger_entries (transaction_id, account_id, credit_minor, created_at) values (tx, cr, amt, at);
end $$;

-- Wallet history (wf-22): +350 (CL26AA02) +143.75 (TR26AK12 refund) −143.75 (ST26AB40) = 350.00
select pg_temp.post('claim.compensate','CL26AA02','قرار المنصة', pg_temp.acct('platform',null,'claims_hold'), pg_temp.acct('user','US26AB12','wallet'), 35000, '2026-11-14 10:00');
select pg_temp.post('refund.to_wallet','TR26AK12','بعد رسوم 25 ر.س', pg_temp.acct('platform',null,'escrow'), pg_temp.acct('user','US26AB12','wallet'), 14375, '2026-11-02 12:00');
select pg_temp.post('wallet.spend','ST26AB40','تمديد تخزين', pg_temp.acct('user','US26AB12','wallet'), pg_temp.acct('platform',null,'escrow'), 14375, '2026-10-28 12:00');

-- Company credit: closing balance of the November statement = 38,420
select pg_temp.post('credit.balance','STM-CO26AB02-2611','رصيد مستخدم من الحد الائتماني', pg_temp.acct('tenant','CO26AB02','credit_receivable'), pg_temp.acct('platform',null,'escrow'), 3842000, '2026-11-30 23:59');

-- Claim hold for CL26AA03 (1,200 from النقل الآمن payable)
select pg_temp.post('claim.hold','CL26AA03','حجز مبلغ المطالبة من مستحقات المزوّد', pg_temp.acct('tenant','PV26AA03','payable'), pg_temp.acct('platform',null,'claims_hold'), 120000, '2026-11-13 11:00');

-- ---------------- Payment methods & addresses --------------------------------
insert into payment_methods (user_id, method, gateway_token, brand, last4, label, is_default) values
 (pg_temp.u('US26AB12'),'apple_pay','tok_demo_ap_01','Apple Pay',null,'iPhone عبدالله',true),
 (pg_temp.u('US26AB12'),'mada','tok_demo_mada_4410','mada','4410','مصرف الراجحي',false),
 (pg_temp.u('US26AB12'),'stc_pay','tok_demo_stc_2218','STC Pay','2218',null,false);
update payment_methods set exp_month = 8, exp_year = 2028 where last4 = '4410';
update storage_orders set renew_payment_method_id = (select id from payment_methods where last4 = '4410') where order_id = pg_temp.o('ST26AC31');
insert into addresses (user_id, label, text, national_address_code, national_address_verified_at, lat, lng, is_default) values
 (pg_temp.u('US26AB12'),'المنزل','الرياض، حي النرجس، شارع الأمير سعود بن عبدالله','RNHA2917','2025-12-02',24.8366,46.6577,true),
 (pg_temp.u('US26AB12'),'العمل','الرياض، حي الملز، شارع الستين','RMLA6634','2025-12-02',24.6650,46.7330,false),
 (pg_temp.u('US26AB12'),'استراحة الدمام','الدمام، حي الشاطئ',null,null,26.4590,50.1150,false);

insert into payments (order_id, purpose, payer_user_id, method, payment_method_id, amount_minor, gateway_ref, status, captured_at, created_at) values
 (pg_temp.o('TR26AM18'),'order',pg_temp.u('US26AB12'),'apple_pay',(select id from payment_methods where gateway_token='tok_demo_ap_01'),17250,'pay_demo_tr26am18','captured','2026-11-19 09:41','2026-11-19 09:41'),
 (pg_temp.o('TR26AM02'),'order',pg_temp.u('US26AB12'),'apple_pay',(select id from payment_methods where gateway_token='tok_demo_ap_01'),113850,'pay_demo_tr26am02','captured','2026-11-27 18:02','2026-11-27 18:02');

-- ---------------- Invoices (TaxInvoice variants) ------------------------------
insert into invoices (code, kind, issuer_tenant_id, buyer_tenant_id, buyer_name, buyer_vat_number, buyer_address, order_id, issued_at, supply_date, due_date, subtotal_minor, vat_minor, total_minor, cost_centre_id, status, zatca_status, zatca_uuid, zatca_icv)
values ('IN26AC31','customer_b2b',pg_temp.t('PV26AA03'),pg_temp.t('CO26AB02'),'شركة الأفق لتأجير السيارات','310122334400003','الرياض، حي العليا، شارع التحلية',pg_temp.o('TR26AK31'),'2026-11-12 08:52','2026-11-12','2026-12-12',18000,2700,20700,(select id from cost_centres where name='فرع العليا'),'issued','cleared','8d3c1f2a-6b7e-4c19-9a52-0f4be1d7c311',2481);
insert into invoices (code, kind, issuer_tenant_id, buyer_user_id, buyer_name, buyer_address, order_id, issued_at, supply_date, subtotal_minor, vat_minor, total_minor, status, zatca_status, zatca_uuid, zatca_icv)
values ('IN26AD12','customer_b2c',pg_temp.t('PV26AA03'),pg_temp.u('US26AB12'),'عبدالله الغامدي','الرياض، حي النرجس',pg_temp.o('TR26AM18'),'2026-11-19 09:41','2026-11-19',15000,2250,17250,'paid','reported','2a91e0c4-77d1-4f3b-b6a8-5c0d2e9f4a17',2603);
insert into invoices (code, kind, issuer_tenant_id, buyer_tenant_id, buyer_name, buyer_vat_number, buyer_address, period_start, period_end, issued_at, supply_date, subtotal_minor, vat_minor, total_minor, status, zatca_status, zatca_uuid, zatca_icv)
values ('IN26PF31','platform_fee',null,pg_temp.t('PV26AA03'),'النقل الآمن للخدمات اللوجستية','300987654300003','الرياض، حي السلي، طريق الخرج','2026-11-01','2026-11-30','2026-11-30 23:59','2026-11-30',291000,43650,334650,'paid','cleared','f04b6c2e-1d93-4a58-8e7f-93a1c6d20b5e',412);
insert into invoice_lines (invoice_id, line_no, description, order_id, quantity, unit_price_minor, taxable_minor, vat_minor, total_minor) values
 ((select id from invoices where code='IN26AC31'),1,'نقل مركبة بسطحة · العليا ← مستودعات الشرقية (السلي) · تويوتا كامري GLE 2024 · ABJ 1234',pg_temp.o('TR26AK31'),1,18000,18000,2700,20700),
 ((select id from invoices where code='IN26AD12'),1,'نقل مركبة بسطحة هيدروليك · النرجس ← الملز · هيونداي إلنترا 2022 · DRS 8812',pg_temp.o('TR26AM18'),1,15000,15000,2250,17250),
 ((select id from invoices where code='IN26PF31'),1,'رسوم منصة · طلبات نقل مكتملة (100 طلب × 15 ر.س)',null,100,1500,150000,22500,172500),
 ((select id from invoices where code='IN26PF31'),2,'رسوم منصة · تخزين (5% من إيراد تخزين 21,400 ر.س)',null,1,107000,107000,16050,123050),
 ((select id from invoices where code='IN26PF31'),3,'إضافة: 10 سائقين إضافيين',null,1,25000,25000,3750,28750),
 ((select id from invoices where code='IN26PF31'),4,'إضافة: حزمة 1,000 رسالة',null,1,9000,9000,1350,10350);

insert into statements (ref, tenant_id, period_start, period_end, opening_minor, invoices_minor, credits_minor, closing_minor, aging, by_cost_centre)
values ('STM-CO26AB02-2611', pg_temp.t('CO26AB02'), '2026-11-01', '2026-11-30', 2631000, 3857000, 2646000, 3842000,
        '{"0_30":3842000,"31_60":0,"61_90":0,"90p":0}', '{"فرع العليا":3167000,"فرع الدمام":483000,"فرع جدة":151750,"المركز الرئيسي":40250}');

insert into settlements (code, provider_tenant_id, period_start, period_end, gross_minor, fees_minor, claims_held_minor, net_minor, status, approved_by, approved_at, iban_last4)
values ('SE26AW47', pg_temp.t('PV26AA03'), '2026-11-10', '2026-11-16', 9840000, 172500, 120000, 9547500, 'approved', pg_temp.u('US26AA05'), '2026-11-28 09:15', '4410');
insert into settlement_lines (settlement_id, kind, ref_code, amount_minor) values
 ((select id from settlements where code='SE26AW47'),'order','—',9840000),
 ((select id from settlements where code='SE26AW47'),'fee','رسوم المنصة',-172500),
 ((select id from settlements where code='SE26AW47'),'claim_hold','CL26AA03',-120000);

-- ---------------- Claims --------------------------------------------------------
insert into claims (code, order_id, claimant_tenant_id, claimant_user_id, provider_tenant_id, type, description, zones, requested_minor, hold_transaction_id, status, deadline_at, opened_at)
values ('CL26AA03', pg_temp.o('TR26AK31'), pg_temp.t('CO26AB02'), pg_temp.u('US26AA02'), pg_temp.t('PV26AA03'), 'damage', 'خدش في الصدام الخلفي بعد التسليم', '{rear_bumper}', 120000,
        (select id from ledger_transactions where ref_code='CL26AA03'), 'awaiting_decision', '2026-11-15 11:00', '2026-11-13 10:40');
insert into claims (code, order_id, claimant_user_id, provider_tenant_id, type, description, zones, requested_minor, status, deadline_at, opened_at)
values ('CL26AA05', pg_temp.o('TR26AM09'), pg_temp.u('US26AB12'), pg_temp.t('PV26AA03'), 'damage', 'خدش في الباب الخلفي الأيسر', '{rear_left_door}', 120000, 'awaiting_provider', '2026-11-30 20:00', '2026-11-28 23:00');
insert into claims (code, order_id, claimant_tenant_id, claimant_user_id, provider_tenant_id, type, description, zones, requested_minor, status, deadline_at, opened_at)
values ('CL26AA06', pg_temp.o('TR26AJ88'), pg_temp.t('CO26AB02'), pg_temp.u('US26AA02'), pg_temp.t('PV26AB05'), 'damage', 'مطالبة جديدة (مثال ClientClaims)', '{}', 0, 'new', '2026-12-01 09:10', '2026-11-29 10:00');

-- ---------------- Support, sales, impersonation, audit ---------------------------
insert into tickets (code, tenant_id, requester_user_id, category, subject, linked_ref_code, status, allow_view, assignee_id, sla_due_at, created_at) values
 ('SP26AC62', pg_temp.t('CO26AB02'), pg_temp.u('US26AA02'), 'billing', 'لا تظهر فاتورة نوفمبر في الكشف', 'IN26AC31', 'open', true, pg_temp.u('US26AA01'), '2026-11-28 13:42', '2026-11-28 10:42'),
 ('SP26AC71', null, pg_temp.u('US26AB12'), 'order', 'السائق تأخر ولا يرد', 'TR26AM02', 'open', false, pg_temp.u('US26AA04'), '2026-11-29 16:32', '2026-11-29 15:52'),
 ('SP26AC58', pg_temp.t('PV26AA12'), pg_temp.u('US26AC08'), 'account', 'طلب تعديل ترخيص المزاد', null, 'open', false, null, '2026-11-30 10:00', '2026-11-29 10:00'),
 ('SP26AC30', null, pg_temp.u('US26AB12'), 'auction', 'استرداد عربون مزاد', 'AU26AA95', 'closed', false, pg_temp.u('US26AA04'), '2026-11-18 12:00', '2026-11-17 12:00'),
 ('SP26AB90', pg_temp.t('CO26AB02'), pg_temp.u('US26AA02'), 'account', 'تعديل سلسلة الاعتماد', null, 'closed', false, null, null, '2026-11-18 09:00'),
 ('SP26AB01', pg_temp.t('CO26AB02'), pg_temp.u('US26AA02'), 'order', 'تأخير استلام من مستودع الشرقية', 'ST26AC11', 'closed', false, null, null, '2026-11-09 09:00');
insert into ticket_messages (ticket_id, author_user_id, author_label, body, internal, created_at) values
 ((select id from tickets where code='SP26AC62'), pg_temp.u('US26AA02'), 'نورة السبيعي', 'فاتورة IN26AC31 لا تظهر في كشف نوفمبر رغم أنها مدفوعة.', false, '2026-11-28 10:42'),
 ((select id from tickets where code='SP26AC62'), pg_temp.u('US26AA01'), 'وليد · الدعم', 'أتحقق الآن. سأفتح حسابكم بصلاحية عرض للتأكد.', false, '2026-11-28 10:44'),
 ((select id from tickets where code='SP26AC62'), pg_temp.u('US26AA01'), 'ملاحظة داخلية', 'الفاتورة مؤرخة 1 ديسمبر بتوقيت UTC — تظهر في كشف ديسمبر.', true, '2026-11-28 10:50'),
 ((select id from tickets where code='SP26AC71'), pg_temp.u('US26AB12'), 'عبدالله الغامدي', 'السائق تأخر عن الموعد ولا يرد.', false, '2026-11-29 15:52'),
 ((select id from tickets where code='SP26AC71'), pg_temp.u('US26AA04'), 'ريم · الدعم', 'أهلاً عبدالله، معك ريم من دعم كراج. تواصلت مع ناقلات الحجاز: السائق ياسر عند نقطة تفتيش، والوصول المتوقع 4:45 م.', false, '2026-11-29 15:54');

insert into impersonation_sessions (ref, admin_user_id, tenant_id, ticket_id, reason, scope, started_at, expires_at, ended_at)
values ('IMP-7731', pg_temp.u('US26AA01'), pg_temp.t('CO26AB02'), (select id from tickets where code='SP26AC62'), 'تذكرة SP26AC62 · لا تظهر فاتورة نوفمبر في الكشف', 'read', '2026-11-28 10:42', '2026-11-28 11:12', '2026-11-28 11:02');

insert into quote_requests (code, audience, contact_name, org_name, cr_number, phone, services, plan_interest, volume, cities, notes, status, created_at)
values ('QT26AA14','provider','محمد العمري','سطحات العمري','4030512276','+966552104418','{transport}','professional','6 – 20 سائقاً','جدة، مكة','لدينا 6 سطحات ونريد التتبّع المباشر.','new','2026-11-29 12:30');
insert into tickets (code, category, subject, linked_ref_code, status, requester_name, requester_contact, sla_due_at, created_at)
values ('SP26AC80','quote','طلب عرض سعر · مزوّد نقل','QT26AA14','open','محمد العمري','+966552104418','2026-11-30 12:30','2026-11-29 12:30');
update quote_requests set ticket_id = (select id from tickets where code='SP26AC80') where code = 'QT26AA14';

insert into audit_events (at, actor_type, actor_user_id, actor_label, tenant_id, category, action, object_ref, result, reason, diff, details) values
 ('2026-11-22 08:30','api_key',null,'مفتاح API · تكامل ERP',pg_temp.t('CO26AB02'),'api','api_key.rotate','key_live_••31','ok',null,null,'المفتاح القديم صالح 24 ساعة'),
 ('2026-11-23 02:11','anonymous',null,'مجهول',null,'auth','auth.lockout','+966 55 ••• 0193','denied',null,null,'IP 185.•••.12 · 15 دقيقة'),
 ('2026-11-24 12:05','system',null,'النظام · مهمة مجدولة',pg_temp.t('PV26AA03'),'claims','claim.hold','CL26AA05','info',null,null,'1,200 ر.س محجوزة حتى القرار'),
 ('2026-11-25 13:40','user',pg_temp.u('US26AC02'),'خالد المطيري · مدير المنشأة',pg_temp.t('PV26AA03'),'role','member.role_change','US26AC17','ok',null,'[{"field":"الدور","before":"مُرسِل","after":"مشرف عمليات"}]',null),
 ('2026-11-26 11:00','admin',pg_temp.u('US26AA01'),'وليد · مشرف عام',pg_temp.t('PV26AA12'),'entitlement','module.approve','PV26AA12','ok','بعد مراجعة الترخيص والضمان','[{"field":"mod.auctions","before":"review","after":"on"}]',null),
 ('2026-11-27 14:18','user',pg_temp.u('US26AA02'),'نورة السبيعي · مديرة عمليات',pg_temp.t('CO26AB02'),'auth','auth.otp_failed','US26AA02','warn',null,null,'محاولة 2 من 5'),
 ('2026-11-27 14:20','user',pg_temp.u('US26AA02'),'نورة السبيعي · مديرة عمليات',pg_temp.t('CO26AB02'),'auth','auth.login_success','US26AA02','ok',null,null,'iPhone · الرياض · رمز SMS'),
 ('2026-11-27 16:03','admin',pg_temp.u('US26AA01'),'وليد · مشرف عام',null,'config','fee.update','fee.storage','ok','يسري من 1 ديسمبر','[{"field":"رسوم التخزين","before":"4 %","after":"5 %"}]','أُشعر 41 مزوّداً'),
 ('2026-11-28 09:15','admin',pg_temp.u('US26AA05'),'سارة القحطاني · مالية المنصة',pg_temp.t('PV26AA03'),'finance','settlement.approve','SE26AW47','ok',null,'[{"field":"الحالة","before":"بانتظار الاعتماد","after":"مُعتمدة · مُرسلة للبنك"}]','95,475 ر.س'),
 ('2026-11-28 10:42','admin',pg_temp.u('US26AA01'),'وليد · مشرف عام',pg_temp.t('CO26AB02'),'impersonation','impersonation.start','CO26AB02','ok','تذكرة SP26AC62','[{"field":"صلاحية الجلسة","before":"لا يوجد","after":"قراءة فقط حتى 11:12"}]','IMP-7731 · 30 دقيقة · أُشعر العميل');

-- ---------------- Gateway connectors & route policies ------------------------------
insert into gateway_connectors (key, name, capability, adapter, environment, status, config, secret_ref) values
 ('authentica','Authentica','otp,sms','authentica','sandbox','connected','{"sender_id":"CARAJ","base_url":"https://api.authentica.sa"}','AUTHENTICA_API_KEY'),
 ('resend','Resend','email','resend','sandbox','connected','{"from":"كراج <noreply@caraj.sa>","reply_to":"help@caraj.sa","domain":"caraj.sa"}','RESEND_API_KEY'),
 ('r2','Cloudflare R2','files','r2_s3','sandbox','connected','{"buckets":["caraj-private","caraj-public","caraj-documents"],"region":"auto","presign_put_ttl_s":600,"presign_get_ttl_s":300}','R2_ACCESS_KEY_ID,R2_SECRET_ACCESS_KEY,R2_ACCOUNT_ID'),
 ('osm_tiles','OpenStreetMap tiles (vector, self-hosted PMTiles)','maps_tiles','pmtiles','sandbox','connected','{"style":"caraj-light","pmtiles_key":"maps/saudi.pmtiles","attribution":"© OpenStreetMap contributors"}',null),
 ('nominatim','Nominatim (self-hosted, Saudi extract)','geocode','nominatim','sandbox','connected','{"base_url":"http://nominatim.internal:8080","countrycodes":"sa","accept_language":"ar"}',null),
 ('osrm','OSRM (self-hosted, Saudi extract, car profile)','route','osrm','sandbox','connected','{"base_url":"http://osrm.internal:5000"}',null),
 ('payment','Payment gateway (TBD)','payments','mock','mock','disconnected','{}','PAYMENT_API_KEY'),
 ('zatca','ZATCA Fatoora','einvoice','zatca','sandbox','connected','{}','ZATCA_CSID'),
 ('wathq','Wathq','kyb','wathq','sandbox','connected','{}','WATHQ_API_KEY'),
 ('national_address','National Address','address','national_address','sandbox','degraded','{}','NA_API_KEY'),
 ('nafath','Nafath','identity','nafath','sandbox','connected','{}','NAFATH_CLIENT'),
 ('expo_push','Expo Push','push','expo','sandbox','connected','{}','EXPO_ACCESS_TOKEN');
insert into gateway_route_policies (route, connector_key, rate_limit, timeout_ms, retries, backoff, fallback, idempotency) values
 ('/v1/otp/send','authentica','5 per number / 10 min',8000,2,'exponential',null,'phone + purpose'),
 ('/v1/otp/verify','authentica','5 attempts per code',5000,0,null,null,'otp_id'),
 ('/v1/sms','authentica','100/min per tenant',8000,3,'exponential','queue','message_id'),
 ('/v1/email/send','resend','300/min',10000,3,'exponential','queue','template + entity'),
 ('/v1/files/presign','r2','600/min per user',3000,1,null,null,'file_id'),
 ('/v1/files/sign-get','r2','1200/min per user',2000,1,null,null,null),
 ('/v1/geo/geocode','nominatim','10/s',4000,1,null,'manual pin','query hash'),
 ('/v1/geo/reverse','nominatim','10/s',4000,1,null,null,'lat,lng (5 dp)'),
 ('/v1/geo/route','osrm','50/s',3000,1,null,'haversine × 1.3','coords hash'),
 ('/v1/geo/matrix','osrm','10/s',5000,1,null,null,'coords hash'),
 ('/v1/payments','payment',null,20000,0,null,null,'order_id'),
 ('/v1/payouts','payment','weekly batch',60000,0,null,'manual after review','settlement_id'),
 ('/v1/einvoice/report','zatca',null,30000,5,'within 24h','queue','invoice_uuid'),
 ('/v1/kyb/cr/{n}','wathq','20/min',15000,2,null,'manual review','cr_number');

-- ---------------- Notification templates (excerpt; full list in 08-notifications.md) ---
insert into notification_templates (event, channel, subject, body, email_component, mandatory) values
 ('auth.password_reset','email','تعيين كلمة مرور جديدة لحسابك في كراج','{reset_link}','PasswordReset',true),
 ('handover.otp','sms',null,'رمز استلام سيارتك {اللوحة} هو {الرمز}. لا تعطه للسائق إلا بعد معاينة السيارة.',null,true),
 ('order.placed','sms',null,'أهلاً {الاسم}، استلمنا طلبك {رقم_الطلب} لسيارتك {اللوحة}. تابعه من هنا: {الرابط}',null,false),
 ('order.placed','email','استلمنا طلبك {رقم_الطلب}','{}','OrderPlaced',false),
 ('invoice.issued','email','فاتورة ضريبية {رقم_الفاتورة}','{}','InvoiceIssued',false),
 ('settlement.sent','email','حُوّلت مستحقات الأسبوع {الفترة}','{}','SettlementSent',false),
 ('storage.renewal_failed','sms',null,'تعذّر تجديد باقة تخزين {المركبة}. سيارتك بأمان، وأمامك 3 أيام للدفع: {الرابط}',null,false);

insert into legal_documents (kind, version, effective_from, body_md, published_at) values
 ('terms','1.0','2027-01-01','(see LegalPages.dc.html — draft pending legal review)','2026-12-01'),
 ('privacy','1.0','2027-01-01','(see LegalPages.dc.html)','2026-12-01'),
 ('refunds','1.0','2027-01-01','(see LegalPages.dc.html)','2026-12-01'),
 ('auction_terms','1.0','2027-01-01','(see LegalPages.dc.html)','2026-12-01');

-- ---------------- Gateway call log (AdminIntegrations → سجل الاستدعاءات) ----------------
insert into gateway_call_logs (id, route, connector_key, tenant_id, status_code, ok, duration_ms, attempt, created_at) values
 ('gw_7Hq2','/v1/otp/send','authentica', null, 202, true, 780, 1, now() - interval '1 minute'),
 ('gw_7Hq1','/v1/email/send','resend', pg_temp.t('CO26AB02'), 202, true, 290, 1, now() - interval '2 minutes'),
 ('gw_7Hp9','/v1/geo/route','osrm', pg_temp.t('PV26AA03'), 200, true, 120, 1, now() - interval '3 minutes'),
 ('gw_7Hp4','/v1/sms','authentica', pg_temp.t('PV26AA03'), 429, false, null, 1, now() - interval '5 minutes'),
 ('gw_7Hp5','/v1/sms','authentica', pg_temp.t('PV26AA03'), 202, true, 910, 2, now() - interval '5 minutes'),
 ('gw_7Hn8','/v1/einvoice/report','zatca', pg_temp.t('PV26AA07'), 200, true, 1300, 1, now() - interval '12 minutes'),
 ('gw_7Hm1','/v1/kyb/cr/1010','wathq', null, 504, false, 15000, 2, now() - interval '20 minutes'),
 ('gw_7Hk6','/v1/otp/verify','authentica', null, 200, true, 420, 1, now() - interval '30 minutes');

-- ---------------- Incoming webhooks (AdminIntegrations → الويب هوك) ---------------------
insert into gateway_webhooks (vendor, vendor_event_id, type, signature_ok, payload, received_at, processed_at) values
 ('authentica','evt_sms_9a1','sms.delivered', true, '{}'::jsonb, now() - interval '12 seconds', now() - interval '11 seconds'),
 ('resend','evt_eml_7b2','email.delivered', true, '{}'::jsonb, now() - interval '30 seconds', now() - interval '29 seconds'),
 ('resend','evt_eml_7b3','email.bounced', true, '{}'::jsonb, now() - interval '3 hours', now() - interval '3 hours'),
 ('zatca','evt_inv_4c8','einvoice.cleared', true, '{}'::jsonb, now() - interval '40 minutes', now() - interval '39 minutes'),
 ('authentica','evt_sms_9a4','sms.delivered', false, '{}'::jsonb, now() - interval '2 minutes', null);

-- ---------------- Pending provider registration (AdminOverview → طلبات تسجيل بانتظارك) --
insert into tenants (code, type, name, legal_name, status, fee_model) values
 ('PV26AB09','provider','مسار لنقل الملكيات','مؤسسة مسار لنقل الملكيات','pending','per_order');
insert into provider_applications (tenant_id, modules, fee_model, status, submitted_at) values
 ((select id from tenants where code='PV26AB09'), array['ownership']::module_key[], 'per_order', 'submitted', now() - interval '2 days');
-- its 7 uploaded documents awaiting review (AdminProviderReview, wf-01)
insert into application_documents (application_id, type, auto_check, status, created_at) values
 ((select id from provider_applications where tenant_id=(select id from tenants where code='PV26AB09')), 'cr', 'wathq', 'uploaded', now() - interval '2 days'),
 ((select id from provider_applications where tenant_id=(select id from tenants where code='PV26AB09')), 'vat_cert', 'none', 'uploaded', now() - interval '2 days'),
 ((select id from provider_applications where tenant_id=(select id from tenants where code='PV26AB09')), 'activity_licence', 'none', 'uploaded', now() - interval '2 days'),
 ((select id from provider_applications where tenant_id=(select id from tenants where code='PV26AB09')), 'national_address', 'national_address', 'uploaded', now() - interval '2 days'),
 ((select id from provider_applications where tenant_id=(select id from tenants where code='PV26AB09')), 'iban_letter', 'none', 'uploaded', now() - interval '2 days'),
 ((select id from provider_applications where tenant_id=(select id from tenants where code='PV26AB09')), 'signatory_id', 'none', 'uploaded', now() - interval '2 days'),
 ((select id from provider_applications where tenant_id=(select id from tenants where code='PV26AB09')), 'authorization_letter', 'none', 'uploaded', now() - interval '2 days');

-- ---------------- Provider notifications (NotificationsCenter dashboard) ----------------
insert into notifications (user_id, tenant_id, event, title, body, link, ref_code, read_at, created_at) values
 (pg_temp.u('US26AC02'), pg_temp.t('PV26AA03'), 'order.placed', 'طلب نقل جديد من عميل فرد', 'TR26AM11 · النرجس ← مستودعات الشرقية · 180 ر.س', '/p/transport', 'TR26AM11', null, now() - interval '3 minutes'),
 (pg_temp.u('US26AC02'), pg_temp.t('PV26AA03'), 'claim.update', 'مطالبة ضرر على طلب مكتمل', 'CL26AA05 · خدش في الباب الخلفي الأيسر · الرد خلال 48 ساعة', '/admin/claims', 'CL26AA05', null, now() - interval '25 minutes'),
 (pg_temp.u('US26AC02'), pg_temp.t('PV26AA03'), 'order.en_route', 'وصل السائق لنقطة الاستلام', 'TR26AM18 · سلمان القحطاني · النرجس', '/p/tracking', 'TR26AM18', null, now() - interval '40 minutes'),
 (pg_temp.u('US26AC02'), pg_temp.t('PV26AA03'), 'settlement.paid', 'تمت تسوية الأسبوع', '95,475 ر.س إلى الآيبان المنتهي بـ 4410', '/p/transport', null, now() - interval '6 hours', now() - interval '6 hours'),
 (pg_temp.u('US26AC02'), pg_temp.t('PV26AA03'), 'storage.exit', 'مركبة جاهزة للاستلام من المستودع', 'ST26AC12 · B-12 · خروج مؤقت', '/p/exits', 'ST26AC12', now() - interval '1 day', now() - interval '1 day'),
 (pg_temp.u('US26AC02'), pg_temp.t('PV26AA03'), 'entitlement.sms_limit', 'اقتربت من حدّ الرسائل النصية', '2,310 من 3,000 هذا الشهر', '/p/services', null, null, now() - interval '1 day'),
 (pg_temp.u('US26AC02'), pg_temp.t('PV26AA03'), 'invoice.issued', 'فاتورة رسوم المنصة لشهر نوفمبر', '1,725 ر.س · معتمدة لدى هيئة الزكاة', '/p/transport', 'IN26AA91', now() - interval '5 days', now() - interval '5 days');

-- ---------------- Vehicle registration + insurance expiry (AppCarFile insight cards) ---
update vehicles set registration_expires_on = (now() + interval '34 days')::date, insurance_expires_on = date '2027-03-31' where code = 'VH26AB31';

-- ---------------- Incoming offers awaiting the provider (ProviderHome → طلبات واردة) ---
-- Two live offers to النقل الآمن (PV26AA03); the offer window is relative to seed load so the
-- countdown is live in a demo. The expire-offers sweep moves them to 'expired' after 15 min.
insert into orders (code, service, source, customer_kind, customer_user_id, provider_tenant_id, vehicle_id, status, payment_mode, price_minor, vat_minor, total_minor, platform_fee_minor, platform_fee_vat_minor, customer_name_snapshot, customer_phone_masked, scheduled_at, created_by, created_at) values
 ('TR26AM11','transport','app','individual',pg_temp.u('US26AB12'),pg_temp.t('PV26AA03'),pg_temp.v('VH26AB31'),'pending_provider','escrow',18000,2700,20700,1500,225,'عبدالله الغامدي','+966 50 ••• 2218', now() + interval '2 hours', pg_temp.u('US26AB12'), now() - interval '3 minutes'),
 ('TR26AM16','transport','app','individual',pg_temp.u('US26AB12'),pg_temp.t('PV26AA03'),pg_temp.v('VH26AB33'),'pending_provider','escrow',65000,9750,74750,1500,225,'عبدالله الغامدي','+966 50 ••• 2218', now() + interval '1 day', pg_temp.u('US26AB12'), now() - interval '6 minutes');
insert into transport_orders (order_id, vehicle_condition, truck_kind, window_start, window_end, is_assessment_trip) values
 (pg_temp.o('TR26AM11'),'runs','hydraulic_flatbed', now() + interval '2 hours', now() + interval '4 hours', false),
 (pg_temp.o('TR26AM16'),'runs','flatbed', now() + interval '1 day', now() + interval '1 day 6 hours', false);
insert into transport_stops (order_id, seq, role, kind, location_id, address, lat, lng) values
 (pg_temp.o('TR26AM11'),1,'pickup','address',null,'الرياض، حي النرجس',24.8366,46.6577),
 (pg_temp.o('TR26AM11'),2,'final','address',null,'مستودعات الشرقية · السلي',24.6200,46.8400),
 (pg_temp.o('TR26AM16'),1,'pickup','address',null,'الرياض، حي العليا',24.6990,46.6850),
 (pg_temp.o('TR26AM16'),2,'final','address',null,'القصيم، بريدة',26.3260,43.9750);
insert into order_offers (order_id, provider_tenant_id, price_minor, eta_minutes, status, expires_at, created_at) values
 (pg_temp.o('TR26AM11'),pg_temp.t('PV26AA03'),18000,120,'offered', now() + interval '12 minutes', now() - interval '3 minutes'),
 (pg_temp.o('TR26AM16'),pg_temp.t('PV26AA03'),65000,180,'offered', now() + interval '9 minutes', now() - interval '6 minutes');

-- ---------------- Order step timelines (AppCarFile → سجل السيارة, expandable) ----------
insert into order_status_history (order_id, from_status, to_status, actor_user_id, note, at) values
 (pg_temp.o('TR26AM09'),'draft','pending_provider',pg_temp.u('US26AB12'),'أُنشئ الطلب من التطبيق ودُفع','2026-11-26 20:10'),
 (pg_temp.o('TR26AM09'),'pending_provider','accepted',null,'قبله النقل الآمن · سطحة هيدروليك','2026-11-26 20:14'),
 (pg_temp.o('TR26AM09'),'accepted','in_progress',null,'استلام بالصور · سلمان القحطاني','2026-11-28 14:02'),
 (pg_temp.o('TR26AM09'),'in_progress','delivered',null,'تسليم برمز التحقق','2026-11-28 16:31'),
 (pg_temp.o('TR26AM09'),'delivered','completed',null,'اكتمل الطلب','2026-11-28 16:33'),
 (pg_temp.o('TR26AM18'),'draft','pending_provider',pg_temp.u('US26AB12'),'أُنشئ الطلب من التطبيق ودُفع','2026-11-19 09:41'),
 (pg_temp.o('TR26AM18'),'pending_provider','accepted',null,'قبله النقل الآمن · الاستلام اليوم 2 – 4 م','2026-11-19 09:44'),
 (pg_temp.o('TR26AM11'),'draft','pending_provider',pg_temp.u('US26AB12'),'أُنشئ الطلب وأُرسل العرض للمزوّد', now() - interval '3 minutes');

-- ---------------- Auction watchlist (AppMyAuctions → أتابعها) --------------------------
insert into auction_watchlist (user_id, listing_id) values
 (pg_temp.u('US26AB12'), (select id from listings where code='AU26AB14')),
 (pg_temp.u('US26AB12'), (select id from listings where code='AU26AB11'));

-- =====================================================================
-- Extra diverse demo data — richer smoke-test coverage across every stage.
-- NEW parties only (new individuals + auction-house stock), so the per-tenant
-- RLS invariant counts for US26AB12 / CO26AB02 stay exactly as asserted.
-- =====================================================================
insert into users (code, phone, phone_verified_at, name) values
 ('US26AG01','+966555000001','2026-10-01','سعود الشمري'),
 ('US26AG02','+966555000002','2026-10-02','نواف العتيبي'),
 ('US26AG03','+966555000003','2026-10-03','بدر القحطاني');

insert into vehicles (code, owner_user_id, trim_id, year, color, plate_letters, plate_digits, odometer_km, status) values
 ('VH26AE01', pg_temp.u('US26AG01'), pg_temp.trim('Tahoe','LT',2022), 2022, 'أسود', 'SKR','3410', 54000, 'in_transit'),
 ('VH26AE02', pg_temp.u('US26AG02'), pg_temp.trim('Camry','GLE',2024), 2024, 'أبيض', 'MND','7720', 29000, 'in_warehouse'),
 ('VH26AE03', pg_temp.u('US26AG03'), pg_temp.trim('Tucson','Comfort',2023), 2023, 'رمادي', 'QLB','1190', 33000, 'in_transit'),
 ('VH26AE04', pg_temp.u('US26AG01'), pg_temp.trim('Patrol','LE',2021), 2021, 'أبيض', 'TJM','5540', 61000, 'with_owner'),
 ('VH26AE05', pg_temp.u('US26AG03'), pg_temp.trim('Camry','GLE',2024), 2024, 'فضي', 'PLZ','6610', 24000, 'with_owner'),
 ('VH26AE06', pg_temp.u('US26AG02'), pg_temp.trim('Hilux','GLX',2022), 2022, 'أبيض', 'WRB','3380', 72000, 'sold');
insert into vehicles (code, owner_tenant_id, trim_id, year, color, plate_letters, plate_digits, odometer_km, status) values
 ('VH26AE10', pg_temp.t('PV26AA12'), pg_temp.trim('Patrol','LE',2021), 2021, 'رمادي', 'FRS','8830', 81000, 'in_auction'),
 ('VH26AE11', pg_temp.t('PV26AA12'), pg_temp.trim('Hilux','GLX',2022), 2022, 'أبيض', 'JKM','2240', 67000, 'in_auction');

-- Transport (النقل الآمن PV26AA03): one newly assigned, one in transit
insert into orders (code, service, source, customer_kind, customer_user_id, provider_tenant_id, vehicle_id, status, payment_mode, price_minor, vat_minor, total_minor, platform_fee_minor, platform_fee_vat_minor, customer_name_snapshot, scheduled_at, created_by, created_at) values
 ('TR26AN01','transport','app','individual',pg_temp.u('US26AG01'),pg_temp.t('PV26AA03'),pg_temp.v('VH26AE01'),'assigned','escrow',22000,3300,25300,1500,225,'سعود الشمري','2026-11-30 09:00',pg_temp.u('US26AG01'),'2026-11-29 20:00'),
 ('TR26AN02','transport','app','individual',pg_temp.u('US26AG03'),pg_temp.t('PV26AA03'),pg_temp.v('VH26AE03'),'in_progress','escrow',18000,2700,20700,1500,225,'بدر القحطاني','2026-11-29 07:00',pg_temp.u('US26AG03'),'2026-11-28 15:00');
insert into transport_orders (order_id, vehicle_condition, truck_kind, window_start, window_end, is_assessment_trip) values
 (pg_temp.o('TR26AN01'),'runs','hydraulic_flatbed','2026-11-30 09:00','2026-11-30 12:00',false),
 (pg_temp.o('TR26AN02'),'runs','flatbed','2026-11-29 07:00','2026-11-29 11:00',false);
insert into transport_stops (order_id, seq, role, kind, location_id, address, lat, lng) values
 (pg_temp.o('TR26AN01'),1,'pickup','address',null,'الرياض، حي الياسمين',24.8450,46.6400),
 (pg_temp.o('TR26AN01'),2,'final','address',null,'الرياض، حي السويدي',24.6000,46.6800),
 (pg_temp.o('TR26AN02'),1,'pickup','address',null,'الرياض، حي الملقا',24.7700,46.6300),
 (pg_temp.o('TR26AN02'),2,'final','address',null,'الخرج، المركز',24.1500,47.3000);
update transport_stops set otp_required = true where role='final' and order_id in (pg_temp.o('TR26AN01'),pg_temp.o('TR26AN02'));
insert into transport_assignments (order_id, driver_user_id, assigned_by, assigned_at) values
 (pg_temp.o('TR26AN01'), pg_temp.u('US26AF14'), pg_temp.u('US26AC17'), '2026-11-29 21:00'),
 (pg_temp.o('TR26AN02'), pg_temp.u('US26AF20'), pg_temp.u('US26AC17'), '2026-11-28 18:00');

-- Storage (مستودعات الشرقية PV26AA07): in warehouse, bay A-02
insert into orders (code, service, source, customer_kind, customer_user_id, provider_tenant_id, vehicle_id, status, payment_mode, price_minor, vat_minor, total_minor, platform_fee_minor, platform_fee_vat_minor, customer_name_snapshot, scheduled_at, created_by, created_at) values
 ('ST26AD01','storage','app','individual',pg_temp.u('US26AG02'),pg_temp.t('PV26AA07'),pg_temp.v('VH26AE02'),'in_progress','escrow',75000,11250,86250,3750,563,'نواف العتيبي','2026-11-20 10:00',pg_temp.u('US26AG02'),'2026-11-19 18:00');
insert into storage_orders (order_id, warehouse_location_id, package_id, unit, qty, start_date, auto_renew, bay_id) values
 (pg_temp.o('ST26AD01'), pg_temp.loc('مستودعات الشرقية · السلي'), (select id from storage_packages where name='أساسي'), 'month', 1, '2026-11-20', true, (select id from bays where code='A-02'));
update bays set status='occupied' where code='A-02';

-- Auctions (مزادات الخليج PV26AA12): a published and an inspected lot
insert into listings (code, tenant_id, event_id, lot_no, vehicle_id, source, seller_tenant_id, start_minor, reserve_minor, increment_minor, location_kind, location_id, bay_id, closes_at, current_bid_minor, bid_count, status, inspection) values
 ('AU26AB30', pg_temp.t('PV26AA12'), (select id from auction_events where title='مزاد ديسمبر'), 30, pg_temp.v('VH26AE10'), 'provider_stock', null, 8000000, 11000000, 100000, 'yard', pg_temp.loc('ساحة مزادات الخليج'), null, '2026-12-27 21:00', 0, 0, 'published', '{"score":8.2}'),
 ('AU26AB31', pg_temp.t('PV26AA12'), (select id from auction_events where title='مزاد ديسمبر'), 31, pg_temp.v('VH26AE11'), 'provider_stock', null, 5500000, 7200000, 50000, 'yard', pg_temp.loc('ساحة مزادات الخليج'), null, '2026-12-27 21:00', 0, 0, 'inspected', '{"score":7.8}');

-- Auction listing requests from individuals: booked for inspection, and accepted
insert into listing_requests (code, provider_tenant_id, source, seller_user_id, vehicle_id, reserve_minor, km, status, created_at) values
 ('AR26AA08', pg_temp.t('PV26AA12'), 'individual_app', pg_temp.u('US26AG01'), pg_temp.v('VH26AE04'), 5000000, 61000, 'inspection_booked', '2026-11-27 10:00'),
 ('AR26AA09', pg_temp.t('PV26AA12'), 'individual_app', pg_temp.u('US26AG03'), pg_temp.v('VH26AE05'), 5800000, 24000, 'accepted', '2026-11-26 10:00');

-- Ownership transfer (مزادات الخليج PV26AA12): completed
insert into orders (code, service, source, customer_kind, customer_user_id, provider_tenant_id, vehicle_id, status, payment_mode, price_minor, vat_minor, total_minor, platform_fee_minor, platform_fee_vat_minor, customer_name_snapshot, completed_at, created_at) values
 ('OT26AA52','ownership','web','individual',pg_temp.u('US26AG02'),pg_temp.t('PV26AA12'),pg_temp.v('VH26AE06'),'completed','escrow',15000,2250,17250,2000,300,'نواف العتيبي','2026-11-20 14:00','2026-11-18 10:00');
insert into ownership_transfers (order_id, type, seller_name, buyer_user_id, buyer_name, contract_price_minor, status) values
 (pg_temp.o('OT26AA52'),'individual_to_individual','فهد العتيبي',pg_temp.u('US26AG02'),'نواف العتيبي',6800000,'transferred');
insert into ownership_documents (order_id, doc_key, status)
 select pg_temp.o('OT26AA52'), k, 'verified' from unnest(array['seller_id','buyer_id','insurance']) k;

commit;
