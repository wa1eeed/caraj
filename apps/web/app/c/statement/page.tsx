import { Topbar } from '@caraj/ui';
import { apiGet } from '@/lib/api';
import { hrefFor } from '@/lib/routes';
import { ErrorBox } from '@/components/admin/AdminShell';

interface Stmt { ref: string; period_start: string; period_end: string; opening_minor: string | number; invoices_minor: string | number; credits_minor: string | number; closing_minor: string | number; aging: Record<string, number>; by_cost_centre: Record<string, number> }
const sar = (m: string | number) => (Number(m) / 100).toLocaleString('en-US', { minimumFractionDigits: 2 });
const AGING_AR: Record<string, string> = { '0_30': '0–30 يوم', '31_60': '31–60', '61_90': '61–90', '90p': '+90' };
const CARD = { background: '#FFFFFF', border: '1px solid #E6E4DE', borderRadius: 16, padding: 22 } as const;
const Row = ({ k, v, bold }: { k: string; v: string; bold?: boolean }) => (
  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14, fontWeight: bold ? 700 : 400, borderTop: bold ? '1px solid #EEECE6' : 0, paddingTop: bold ? 10 : 0 }}><span style={{ color: bold ? '#0E1B24' : '#5A6670' }}>{k}</span><span style={{ fontFamily: "'Readex Pro', sans-serif" }}>{v} ر.س</span></div>
);

export default async function AccountStatementPage() {
  let stmts: Stmt[] = [];
  let error: string | null = null;
  try { stmts = await apiGet<Stmt[]>('/money/statements'); } catch (e) { error = (e as Error).message; }
  const s = stmts[0];
  return (
    <>
      <Topbar section="المالية" page="كشف الحساب" resolveHref={hrefFor} />
      <main style={{ padding: '28px 32px', display: 'flex', flexDirection: 'column', gap: 20, maxWidth: 820 }}>
        <h1 style={{ margin: 0, fontFamily: "'Readex Pro', sans-serif", fontSize: 28, fontWeight: 600 }}>كشف الحساب</h1>
        {error ? <ErrorBox message={error} /> : !s ? (
          <div style={{ ...CARD, textAlign: 'center', color: '#6A747C' }}>لا كشوف بعد.</div>
        ) : (
          <div style={{ display: 'flex', gap: 20, flexWrap: 'wrap', alignItems: 'flex-start' }}>
            <section style={{ ...CARD, flex: '1 1 300px', display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <b style={{ fontSize: 16 }}>{s.ref}</b>
                <span style={{ fontSize: 12.5, color: '#6A747C' }} dir="ltr">{s.period_start} → {s.period_end}</span>
              </div>
              <Row k="الرصيد الافتتاحي" v={sar(s.opening_minor)} />
              <Row k="فواتير الفترة" v={sar(s.invoices_minor)} />
              <Row k="مدفوعات ودائنة" v={`−${sar(s.credits_minor)}`} />
              <Row k="الرصيد الختامي" v={sar(s.closing_minor)} bold />
            </section>
            <section style={{ ...CARD, flex: '1 1 260px', display: 'flex', flexDirection: 'column', gap: 10 }}>
              <b style={{ fontSize: 16 }}>أعمار الديون</b>
              {Object.entries(s.aging).map(([k, v]) => (
                <div key={k} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13.5 }}><span style={{ color: '#5A6670' }}>{AGING_AR[k] ?? k}</span><span style={{ fontFamily: "'Readex Pro', sans-serif" }}>{sar(v)} ر.س</span></div>
              ))}
            </section>
            {Object.keys(s.by_cost_centre ?? {}).length ? (
              <section style={{ ...CARD, flex: '1 1 100%', display: 'flex', flexDirection: 'column', gap: 10 }}>
                <b style={{ fontSize: 16 }}>حسب مركز التكلفة</b>
                {Object.entries(s.by_cost_centre).map(([k, v]) => (
                  <div key={k} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13.5, borderBottom: '1px solid #F0EEE8', paddingBottom: 8 }}><span>{k}</span><span style={{ fontFamily: "'Readex Pro', sans-serif" }}>{sar(v)} ر.س</span></div>
                ))}
              </section>
            ) : null}
          </div>
        )}
      </main>
    </>
  );
}
