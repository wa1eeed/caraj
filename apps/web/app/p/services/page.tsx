import { Topbar } from '@caraj/ui';
import { apiGet } from '@/lib/api';
import { hrefFor } from '@/lib/routes';
import { ErrorBox } from '@/components/admin/AdminShell';
import { KeyedTable, type KeyedColumn } from '@/components/admin/KeyedTable';
import { ModuleToggles } from '@/components/provider/ModuleToggles';

const MODULE_AR: Record<string, string> = { transport: 'نقل', storage: 'تخزين', auction: 'مزادات', ownership: 'نقل ملكية', general: 'عام' };
const TYPE_AR: Record<string, string> = { boolean: 'تبديل', limit: 'حد', monthly_limit: 'حد شهري', metered: 'مقنّن' };
const COLS: KeyedColumn[] = [
  { key: 'feature', header: 'الميزة', mono: true },
  { key: 'module', header: 'الوحدة', map: MODULE_AR },
  { key: 'type', header: 'النوع', map: TYPE_AR },
  { key: 'max', header: 'الحد' },
  { key: 'reason', header: 'الحالة', pill: { ok: 'success', module_inactive: 'warning', not_in_plan: 'neutral' }, map: { ok: 'متاح', module_inactive: 'الوحدة غير مفعّلة', not_in_plan: 'خارج الخطة' } },
];

interface Eff {
  module: string;
  type: string;
  allowed: boolean;
  max: number | null;
  reason: string;
}

export default async function ProviderServicesPage() {
  let modules: { module: string; state: string }[] = [];
  let rows: Record<string, unknown>[] = [];
  let error: string | null = null;
  try {
    const data = await apiGet<{ modules: { module: string; state: string }[]; effective: Record<string, Eff> }>('/provider/services');
    modules = data.modules;
    rows = Object.entries(data.effective)
      .map(([feature, e]) => ({ feature, module: e.module, type: e.type, max: e.max ?? '∞', reason: e.reason }))
      .sort((a, b) => a.feature.localeCompare(b.feature));
  } catch (e) {
    error = (e as Error).message;
  }
  return (
    <>
      <Topbar section="المنشأة" page="الخدمات المفعّلة والإضافات" resolveHref={hrefFor} />
      <main style={{ padding: '28px 32px', display: 'flex', flexDirection: 'column', gap: 20 }}>
        <h1 style={{ margin: 0, fontFamily: "'Readex Pro', sans-serif", fontSize: 28, fontWeight: 600 }}>الخدمات المفعّلة والإضافات</h1>
        {error ? (
          <ErrorBox message={error} />
        ) : (
          <>
            <ModuleToggles modules={modules} />
            <h2 style={{ margin: '8px 0 0', fontSize: 17 }}>الصلاحيات الفعّالة</h2>
            <KeyedTable columns={COLS} rows={rows} rowKey="feature" />
          </>
        )}
      </main>
    </>
  );
}
