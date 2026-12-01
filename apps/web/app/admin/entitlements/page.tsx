import { apiGet } from '@/lib/api';
import { AdminShell, ErrorBox } from '@/components/admin/AdminShell';
import { KeyedTable, type KeyedColumn } from '@/components/admin/KeyedTable';

const MODULE_AR: Record<string, string> = { transport: 'نقل', storage: 'تخزين', auction: 'مزادات', ownership: 'نقل ملكية', general: 'عام' };
const TYPE_AR: Record<string, string> = { boolean: 'تبديل', limit: 'حد', monthly_limit: 'حد شهري', metered: 'مقنّن' };

const COLS: KeyedColumn[] = [
  { key: 'feature', header: 'الميزة', mono: true },
  { key: 'module', header: 'الوحدة', map: MODULE_AR },
  { key: 'type', header: 'النوع', map: TYPE_AR },
  { key: 'max', header: 'الحد' },
  { key: 'reason', header: 'الحالة', pill: { ok: 'success', module_inactive: 'warning', not_in_plan: 'neutral' }, map: { ok: 'متاح', module_inactive: 'الوحدة غير مفعّلة', not_in_plan: 'خارج الخطة' } },
];

const TENANTS = ['PV26AA03', 'PV26AA07', 'PV26AA12', 'CO26AB02'];

interface Eff {
  module: string;
  type: string;
  allowed: boolean;
  max: number | null;
  reason: string;
}

export default async function AdminEntitlementsPage({ searchParams }: { searchParams: Promise<{ tenant?: string }> }) {
  const tenant = (await searchParams)?.tenant ?? 'PV26AA03';
  let rows: Record<string, unknown>[] = [];
  let error: string | null = null;
  try {
    const data = await apiGet<{ effective: Record<string, Eff> }>(`/admin/entitlements/${tenant}`);
    rows = Object.entries(data.effective)
      .map(([feature, e]) => ({ feature, module: e.module, type: e.type, max: e.max ?? '∞', reason: e.reason }))
      .sort((a, b) => a.feature.localeCompare(b.feature));
  } catch (e) {
    error = (e as Error).message;
  }
  const picker = (
    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
      {TENANTS.map((t) => {
        const active = t === tenant;
        return (
          <a
            key={t}
            href={`?tenant=${t}`}
            dir="ltr"
            style={{ height: 34, display: 'inline-flex', alignItems: 'center', padding: '0 12px', borderRadius: 999, fontFamily: "'Readex Pro', sans-serif", fontSize: 13, textDecoration: 'none', border: active ? '1px solid #0E1B24' : '1px solid #E6E4DE', background: active ? '#0E1B24' : '#FFFFFF', color: active ? '#FFFFFF' : '#34424C' }}
          >
            {t}
          </a>
        );
      })}
    </div>
  );
  return (
    <AdminShell section="إعدادات المنصة" page="الخطط والإضافات والصلاحيات" title="الصلاحيات الفعّالة" right={picker}>
      {error ? <ErrorBox message={error} /> : <KeyedTable columns={COLS} rows={rows} rowKey="feature" />}
    </AdminShell>
  );
}
