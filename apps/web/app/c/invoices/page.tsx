import { Topbar, StatusPill, type PillTone } from '@caraj/ui';
import { apiGet } from '@/lib/api';
import { hrefFor } from '@/lib/routes';
import { ErrorBox } from '@/components/admin/AdminShell';

interface Inv { code: string; kind: string; buyer_name: string; subtotal_minor: string | number; vat_minor: string | number; total_minor: string | number; status: string; zatca_status: string; issued_at: string }
const sar = (m: string | number) => (Number(m) / 100).toLocaleString('en-US', { minimumFractionDigits: 2 });
const KIND_AR: Record<string, string> = { customer_b2b: 'خدمة', customer_b2c: 'خدمة', platform_fee: 'رسوم منصة', storage_monthly: 'تخزين شهري', auction_buyer: 'مزاد (مشترٍ)', auction_seller: 'مزاد (بائع)', credit_note: 'إشعار دائن' };
const ZATCA: Record<string, { t: string; tone: PillTone }> = { cleared: { t: 'مُعتمدة', tone: 'success' }, reported: { t: 'مُبلّغة', tone: 'info' }, queued: { t: 'بالطابور', tone: 'warning' }, rejected: { t: 'مرفوضة', tone: 'danger' }, draft: { t: 'مسودة', tone: 'neutral' }, not_applicable: { t: '—', tone: 'neutral' } };
const TH = { textAlign: 'right' as const, fontSize: 13, color: '#5A6670', fontWeight: 600, padding: '12px 16px', borderBottom: '1px solid #E6E4DE' };
const TD = { padding: '12px 16px', borderBottom: '1px solid #EEECE6', fontSize: 14 } as const;

export default async function ClientInvoicesPage() {
  let rows: Inv[] = [];
  let error: string | null = null;
  try {
    rows = await apiGet<Inv[]>('/money/invoices');
  } catch (e) {
    error = (e as Error).message;
  }
  return (
    <>
      <Topbar section="المالية" page="الفواتير" resolveHref={hrefFor} />
      <main style={{ padding: '28px 32px', display: 'flex', flexDirection: 'column', gap: 20 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
          <h1 style={{ margin: 0, fontFamily: "'Readex Pro', sans-serif", fontSize: 28, fontWeight: 600 }}>الفواتير</h1>
          {!error ? <span style={{ color: '#5A6670', fontSize: 14 }}>{rows.length} فاتورة</span> : null}
        </div>
        {error ? (
          <ErrorBox message={error} />
        ) : rows.length === 0 ? (
          <div style={{ background: '#FFFFFF', border: '1px solid #E6E4DE', borderRadius: 16, padding: 28, textAlign: 'center', color: '#6A747C' }}>لا فواتير بعد.</div>
        ) : (
          <div style={{ background: '#FFFFFF', border: '1px solid #E6E4DE', borderRadius: 16, overflow: 'hidden' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead><tr>{['الفاتورة', 'النوع', 'الصافي', 'الضريبة', 'الإجمالي', 'زاتكا'].map((h) => <th key={h} style={TH}>{h}</th>)}</tr></thead>
              <tbody>
                {rows.map((i) => {
                  const z = ZATCA[i.zatca_status] ?? ZATCA.draft;
                  return (
                    <tr key={i.code}>
                      <td style={TD}><a href={`/c/invoices/${i.code}`} dir="ltr" style={{ fontFamily: "'Readex Pro', sans-serif", letterSpacing: 1, color: '#0F5C4D', textDecoration: 'none' }}>{i.code}</a></td>
                      <td style={TD}>{KIND_AR[i.kind] ?? i.kind}</td>
                      <td style={{ ...TD, fontFamily: "'Readex Pro', sans-serif" }}>{sar(i.subtotal_minor)}</td>
                      <td style={{ ...TD, fontFamily: "'Readex Pro', sans-serif" }}>{sar(i.vat_minor)}</td>
                      <td style={{ ...TD, fontFamily: "'Readex Pro', sans-serif", fontWeight: 600 }}>{sar(i.total_minor)} ر.س</td>
                      <td style={TD}><StatusPill toneName={z.tone}>{z.t}</StatusPill></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </main>
    </>
  );
}
