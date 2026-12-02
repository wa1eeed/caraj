import { Topbar, StatusPill, type PillTone } from '@caraj/ui';
import { apiGet } from '@/lib/api';
import { hrefFor } from '@/lib/routes';
import { ErrorBox } from '@/components/admin/AdminShell';

interface Settlement { code: string; period_start: string; period_end: string; gross_minor: string | number; fees_minor: string | number; claims_held_minor: string | number; net_minor: string | number; status: string; iban_last4?: string | null }
const sar = (m: string | number) => (Number(m) / 100).toLocaleString('en-US', { minimumFractionDigits: 2 });
const STATUS: Record<string, { t: string; tone: PillTone }> = { draft: { t: 'مسودة', tone: 'neutral' }, approved: { t: 'معتمدة', tone: 'info' }, sent: { t: 'مُرسلة', tone: 'info' }, paid: { t: 'مدفوعة', tone: 'success' }, failed: { t: 'فشلت', tone: 'danger' } };
const TH = { textAlign: 'right' as const, fontSize: 13, color: '#5A6670', fontWeight: 600, padding: '12px 16px', borderBottom: '1px solid #E6E4DE' };
const TD = { padding: '12px 16px', borderBottom: '1px solid #EEECE6', fontSize: 14 } as const;

export default async function ProviderFinancePage() {
  let rows: Settlement[] = [];
  let error: string | null = null;
  try { rows = await apiGet<Settlement[]>('/money/settlements'); } catch (e) { error = (e as Error).message; }
  const pending = rows.filter((s) => s.status !== 'paid').reduce((a, s) => a + Number(s.net_minor), 0);
  return (
    <>
      <Topbar section="المالية" page="التسويات والمدفوعات" resolveHref={hrefFor} />
      <main style={{ padding: '28px 32px', display: 'flex', flexDirection: 'column', gap: 20 }}>
        <h1 style={{ margin: 0, fontFamily: "'Readex Pro', sans-serif", fontSize: 28, fontWeight: 600 }}>التسويات والمدفوعات</h1>
        {error ? <ErrorBox message={error} /> : (
          <>
            <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
              <div style={{ flex: '1 1 220px', background: '#0B1620', color: '#FFFFFF', borderRadius: 16, padding: 20 }}>
                <span style={{ fontSize: 13, color: '#C3CDD4' }}>صافي بانتظار الدفع</span>
                <div style={{ fontFamily: "'Readex Pro', sans-serif", fontSize: 28, fontWeight: 700, marginTop: 4 }}>{sar(pending)} <span style={{ fontSize: 14, color: '#8FA1AD' }}>ر.س</span></div>
              </div>
            </div>
            <div style={{ background: '#FFFFFF', border: '1px solid #E6E4DE', borderRadius: 16, overflow: 'hidden' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead><tr>{['التسوية', 'الفترة', 'الإجمالي', 'الرسوم', 'مطالبات محجوزة', 'الصافي', 'الحالة'].map((h) => <th key={h} style={TH}>{h}</th>)}</tr></thead>
                <tbody>
                  {rows.length === 0 ? <tr><td colSpan={7} style={{ ...TD, textAlign: 'center', color: '#6A747C' }}>لا تسويات بعد.</td></tr> : rows.map((s) => {
                    const st = STATUS[s.status] ?? STATUS.draft;
                    return (
                      <tr key={s.code}>
                        <td style={TD}><span dir="ltr" style={{ fontFamily: "'Readex Pro', sans-serif", letterSpacing: 1, color: '#0F5C4D' }}>{s.code}</span></td>
                        <td style={TD} dir="ltr">{s.period_start} → {s.period_end}</td>
                        <td style={{ ...TD, fontFamily: "'Readex Pro', sans-serif" }}>{sar(s.gross_minor)}</td>
                        <td style={{ ...TD, fontFamily: "'Readex Pro', sans-serif", color: '#912018' }}>−{sar(s.fees_minor)}</td>
                        <td style={{ ...TD, fontFamily: "'Readex Pro', sans-serif", color: '#6B4700' }}>{sar(s.claims_held_minor)}</td>
                        <td style={{ ...TD, fontFamily: "'Readex Pro', sans-serif", fontWeight: 700 }}>{sar(s.net_minor)}</td>
                        <td style={TD}><StatusPill toneName={st.tone}>{st.t}</StatusPill></td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </main>
    </>
  );
}
