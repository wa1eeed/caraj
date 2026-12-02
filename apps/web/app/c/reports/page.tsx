import { Topbar } from '@caraj/ui';
import { apiGet } from '@/lib/api';
import { hrefFor } from '@/lib/routes';
import { ErrorBox } from '@/components/admin/AdminShell';

interface Reports {
  byService: { service: string; orders: string | number; total_minor: string | number }[];
  byCostCentre: { name: string; total_minor: string | number; orders: string | number }[];
  byMonth: { month: string; total_minor: string | number }[];
}
interface CC { name: string; budget_minor?: string | number | null; spent_minor: string | number }
const sar = (m: string | number) => (Number(m) / 100).toLocaleString('en-US');
const SERVICE_AR: Record<string, string> = { transport: 'نقل', assessment: 'نقل · تقدير', storage: 'تخزين', auction: 'مزاد', ownership: 'نقل ملكية' };
const CARD = { background: '#FFFFFF', border: '1px solid #E6E4DE', borderRadius: 16, padding: 22 } as const;

export default async function ClientReportsPage() {
  let r: Reports = { byService: [], byCostCentre: [], byMonth: [] };
  let cc: CC[] = [];
  let error: string | null = null;
  try {
    [r, cc] = await Promise.all([apiGet<Reports>('/company/reports'), apiGet<CC[]>('/company/cost-centres')]);
  } catch (e) { error = (e as Error).message; }
  const maxSvc = Math.max(1, ...r.byService.map((s) => Number(s.total_minor)));
  const maxMon = Math.max(1, ...r.byMonth.map((m) => Number(m.total_minor)));
  return (
    <>
      <Topbar section="التقارير" page="التقارير" resolveHref={hrefFor} />
      <main style={{ padding: '28px 32px', display: 'flex', flexDirection: 'column', gap: 20 }}>
        <h1 style={{ margin: 0, fontFamily: "'Readex Pro', sans-serif", fontSize: 28, fontWeight: 600 }}>التقارير</h1>
        {error ? <ErrorBox message={error} /> : (
          <div style={{ display: 'flex', gap: 20, flexWrap: 'wrap', alignItems: 'flex-start' }}>
            <section style={{ ...CARD, flex: '1 1 320px', display: 'flex', flexDirection: 'column', gap: 14 }}>
              <b style={{ fontSize: 16 }}>الإنفاق حسب الخدمة</b>
              {r.byService.map((s) => (
                <div key={s.service} style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
                    <span>{SERVICE_AR[s.service] ?? s.service} <span style={{ color: '#8696A1' }}>· {Number(s.orders)} طلب</span></span>
                    <b style={{ fontFamily: "'Readex Pro', sans-serif" }}>{sar(s.total_minor)} ر.س</b>
                  </div>
                  <div style={{ height: 8, borderRadius: 999, background: '#F0EEE8' }}><div style={{ width: `${(Number(s.total_minor) / maxSvc) * 100}%`, height: '100%', borderRadius: 999, background: '#0F5C4D' }} /></div>
                </div>
              ))}
            </section>

            <section style={{ ...CARD, flex: '1 1 320px', display: 'flex', flexDirection: 'column', gap: 12 }}>
              <b style={{ fontSize: 16 }}>مراكز التكلفة · الميزانية مقابل الإنفاق</b>
              {cc.map((c) => {
                const budget = Number(c.budget_minor ?? 0);
                const spent = Number(c.spent_minor);
                const pct = budget ? Math.min(100, (spent / budget) * 100) : 0;
                return (
                  <div key={c.name} style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
                      <span>{c.name}</span>
                      <span style={{ fontFamily: "'Readex Pro', sans-serif", color: '#6A747C' }}>{sar(spent)} / {budget ? sar(budget) : '—'}</span>
                    </div>
                    <div style={{ height: 8, borderRadius: 999, background: '#F0EEE8' }}><div style={{ width: `${pct}%`, height: '100%', borderRadius: 999, background: pct > 90 ? '#912018' : '#F2B33D' }} /></div>
                  </div>
                );
              })}
            </section>

            <section style={{ ...CARD, flex: '1 1 100%', display: 'flex', flexDirection: 'column', gap: 12 }}>
              <b style={{ fontSize: 16 }}>الإنفاق الشهري</b>
              <div style={{ display: 'flex', gap: 14, alignItems: 'flex-end', height: 160, paddingTop: 10 }}>
                {[...r.byMonth].reverse().map((m) => (
                  <div key={m.month} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, height: '100%', justifyContent: 'flex-end' }}>
                    <span style={{ fontSize: 11, fontFamily: "'Readex Pro', sans-serif", color: '#5A6670' }}>{sar(m.total_minor)}</span>
                    <div style={{ width: '70%', background: '#0F5C4D', borderRadius: '6px 6px 0 0', height: `${(Number(m.total_minor) / maxMon) * 100}%`, minHeight: 4 }} />
                    <span dir="ltr" style={{ fontSize: 11, color: '#8696A1' }}>{m.month}</span>
                  </div>
                ))}
              </div>
            </section>
          </div>
        )}
      </main>
    </>
  );
}
