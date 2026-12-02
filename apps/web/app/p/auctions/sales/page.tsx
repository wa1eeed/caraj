import { Topbar, StatusPill, type PillTone } from '@caraj/ui';
import { apiGet } from '@/lib/api';
import { hrefFor } from '@/lib/routes';
import { ErrorBox } from '@/components/admin/AdminShell';

interface Sale { lot_code: string; hammer_minor: string | number; buyer_commission_minor: string | number; seller_commission_minor: string | number; platform_fee_minor: string | number; stage: string; make?: string; model?: string; year?: number }
const sar = (m: string | number) => (Number(m) / 100).toLocaleString('en-US');
const STAGE: Record<string, { t: string; tone: PillTone }> = { seller_decision: { t: 'قرار البائع', tone: 'warning' }, payment: { t: 'بانتظار الدفع', tone: 'warning' }, ownership: { t: 'نقل الملكية', tone: 'info' }, delivery: { t: 'التسليم', tone: 'info' }, seller_payout: { t: 'صرف البائع', tone: 'info' }, done: { t: 'مكتملة', tone: 'success' }, defaulted: { t: 'تعثّر', tone: 'danger' }, cancelled: { t: 'ملغاة', tone: 'neutral' } };
const TH = { textAlign: 'right' as const, fontSize: 13, color: '#5A6670', fontWeight: 600, padding: '12px 16px', borderBottom: '1px solid #E6E4DE' };
const TD = { padding: '12px 16px', borderBottom: '1px solid #EEECE6', fontSize: 14 } as const;

export default async function AuctionSalesPage() {
  let rows: Sale[] = [];
  let error: string | null = null;
  try { rows = await apiGet<Sale[]>('/auctions/sales'); } catch (e) { error = (e as Error).message; }
  return (
    <>
      <Topbar section="المزادات" page="المبيعات" resolveHref={hrefFor} />
      <main style={{ padding: '28px 32px', display: 'flex', flexDirection: 'column', gap: 20 }}>
        <h1 style={{ margin: 0, fontFamily: "'Readex Pro', sans-serif", fontSize: 28, fontWeight: 600 }}>مبيعات المزاد</h1>
        {error ? <ErrorBox message={error} /> : (
          <div style={{ background: '#FFFFFF', border: '1px solid #E6E4DE', borderRadius: 16, overflow: 'hidden' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead><tr>{['اللوت', 'المركبة', 'سعر المطرقة', 'عمولة المشتري', 'عمولة البائع', 'رسوم المنصة', 'المرحلة'].map((h) => <th key={h} style={TH}>{h}</th>)}</tr></thead>
              <tbody>{rows.length === 0 ? <tr><td colSpan={7} style={{ ...TD, textAlign: 'center', color: '#6A747C' }}>لا مبيعات.</td></tr> : rows.map((s) => { const st = STAGE[s.stage] ?? STAGE.payment; return (
                <tr key={s.lot_code}>
                  <td style={TD}><span dir="ltr" style={{ fontFamily: "'Readex Pro', sans-serif", letterSpacing: 1 }}>{s.lot_code}</span></td>
                  <td style={TD}>{[s.make, s.model, s.year].filter(Boolean).join(' ')}</td>
                  <td style={{ ...TD, fontFamily: "'Readex Pro', sans-serif", fontWeight: 700 }}>{sar(s.hammer_minor)}</td>
                  <td style={{ ...TD, fontFamily: "'Readex Pro', sans-serif" }}>{sar(s.buyer_commission_minor)}</td>
                  <td style={{ ...TD, fontFamily: "'Readex Pro', sans-serif" }}>{sar(s.seller_commission_minor)}</td>
                  <td style={{ ...TD, fontFamily: "'Readex Pro', sans-serif" }}>{sar(s.platform_fee_minor)}</td>
                  <td style={TD}><StatusPill toneName={st.tone}>{st.t}</StatusPill></td>
                </tr>
              ); })}</tbody>
            </table>
          </div>
        )}
      </main>
    </>
  );
}
