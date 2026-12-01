import { Topbar } from '@caraj/ui';
import { apiGet } from '@/lib/api';
import { hrefFor } from '@/lib/routes';
import { ErrorBox } from '@/components/admin/AdminShell';

interface AppRow {
  id: string;
  status: string;
  modules: string[];
  org_name: string;
  tenant_code: string;
  docs_ok: string | number;
  docs_total: string | number;
}
const MODULE_AR: Record<string, string> = { transport: 'نقل', storage: 'تخزين', auction: 'مزادات', ownership: 'نقل ملكية' };
const STATUS_AR: Record<string, { t: string; bg: string; fg: string }> = {
  submitted: { t: 'مُرسل', bg: '#E7EEFA', fg: '#1D4A8C' },
  in_review: { t: 'قيد المراجعة', bg: '#FDF1D6', fg: '#6B4700' },
  changes_requested: { t: 'بانتظار استكمال', bg: '#FDF1D6', fg: '#6B4700' },
};

export default async function AdminApplicationsPage() {
  let rows: AppRow[] = [];
  let error: string | null = null;
  try {
    rows = await apiGet<AppRow[]>('/admin/providers');
  } catch (e) {
    error = (e as Error).message;
  }
  return (
    <>
      <Topbar section="المزوّدون" page="طلبات التأهيل" resolveHref={hrefFor} />
      <main style={{ padding: '28px 32px', display: 'flex', flexDirection: 'column', gap: 20 }}>
        <h1 style={{ margin: 0, fontFamily: "'Readex Pro', sans-serif", fontSize: 28, fontWeight: 600 }}>طلبات تأهيل المزوّدين</h1>
        {error ? (
          <ErrorBox message={error} />
        ) : rows.length === 0 ? (
          <div style={{ background: '#FFFFFF', border: '1px solid #E6E4DE', borderRadius: 16, padding: 28, textAlign: 'center', color: '#6A747C' }}>لا طلبات بانتظار المراجعة.</div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {rows.map((r) => {
              const st = STATUS_AR[r.status] ?? { t: r.status, bg: '#F0EEE8', fg: '#34424C' };
              return (
                <a key={r.id} href={`/admin/providers/${r.id}`} style={{ textDecoration: 'none', color: '#0E1B24' }}>
                  <div style={{ background: '#FFFFFF', border: '1px solid #E6E4DE', borderRadius: 14, padding: 18, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap' }}>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                      <b style={{ fontSize: 15.5 }}>{r.org_name}</b>
                      <span style={{ fontSize: 12.5, color: '#6A747C' }}>
                        <span dir="ltr" style={{ fontFamily: "'Readex Pro', sans-serif", letterSpacing: 1 }}>{r.tenant_code}</span> · {r.modules.map((m) => MODULE_AR[m] ?? m).join(' · ')}
                      </span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                      <span style={{ fontSize: 13, color: '#5A6670' }}>{Number(r.docs_ok)} / {Number(r.docs_total)} مستند</span>
                      <span style={{ fontSize: 12.5, fontWeight: 700, padding: '6px 12px', borderRadius: 999, background: st.bg, color: st.fg }}>{st.t}</span>
                    </div>
                  </div>
                </a>
              );
            })}
          </div>
        )}
      </main>
    </>
  );
}
