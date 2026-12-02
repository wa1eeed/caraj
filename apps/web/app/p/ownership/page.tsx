import { Topbar, StatusPill, type PillTone } from '@caraj/ui';
import { apiGet } from '@/lib/api';
import { hrefFor } from '@/lib/routes';
import { ErrorBox } from '@/components/admin/AdminShell';

interface OT { code: string; type: string; seller_name?: string; buyer_name?: string; status: string; contract_price_minor?: string | number; make?: string; model?: string; year?: number }
const sar = (m?: string | number) => (m ? (Number(m) / 100).toLocaleString('en-US') : '—');
const TYPE_AR: Record<string, string> = { individual_to_individual: 'فرد إلى فرد', company_to_individual: 'شركة إلى فرد', post_auction: 'ما بعد مزاد', mortgaged: 'مرهونة' };
const STATUS: Record<string, { t: string; tone: PillTone }> = { documents: { t: 'المستندات', tone: 'warning' }, verifying: { t: 'تحقق', tone: 'info' }, submitted: { t: 'مُقدّمة للجهة', tone: 'info' }, transferred: { t: 'نُقلت', tone: 'success' }, rejected: { t: 'مرفوضة', tone: 'danger' }, cancelled: { t: 'ملغاة', tone: 'neutral' } };
const TH = { textAlign: 'right' as const, fontSize: 13, color: '#5A6670', fontWeight: 600, padding: '12px 16px', borderBottom: '1px solid #E6E4DE' };
const TD = { padding: '12px 16px', borderBottom: '1px solid #EEECE6', fontSize: 14 } as const;

export default async function OwnershipPage() {
  let rows: OT[] = [];
  let error: string | null = null;
  try { rows = await apiGet<OT[]>('/auctions/ownership'); } catch (e) { error = (e as Error).message; }
  return (
    <>
      <Topbar section="نقل الملكية" page="نقل الملكية" resolveHref={hrefFor} />
      <main style={{ padding: '28px 32px', display: 'flex', flexDirection: 'column', gap: 20 }}>
        <h1 style={{ margin: 0, fontFamily: "'Readex Pro', sans-serif", fontSize: 28, fontWeight: 600 }}>طلبات نقل الملكية</h1>
        {error ? <ErrorBox message={error} /> : rows.length === 0 ? (
          <div style={{ background: '#FFFFFF', border: '1px solid #E6E4DE', borderRadius: 16, padding: 28, textAlign: 'center', color: '#6A747C' }}>لا طلبات نقل ملكية.</div>
        ) : (
          <div style={{ background: '#FFFFFF', border: '1px solid #E6E4DE', borderRadius: 16, overflow: 'hidden' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead><tr>{['الطلب', 'النوع', 'البائع', 'المشتري', 'السعر', 'الحالة'].map((h) => <th key={h} style={TH}>{h}</th>)}</tr></thead>
              <tbody>{rows.map((o) => { const st = STATUS[o.status] ?? STATUS.documents; return (
                <tr key={o.code}>
                  <td style={TD}><a href={`/p/ownership/${o.code}`} dir="ltr" style={{ fontFamily: "'Readex Pro', sans-serif", letterSpacing: 1, color: '#0F5C4D', textDecoration: 'none' }}>{o.code}</a></td>
                  <td style={TD}>{TYPE_AR[o.type] ?? o.type}</td>
                  <td style={TD}>{o.seller_name ?? '—'}</td>
                  <td style={TD}>{o.buyer_name ?? '—'}</td>
                  <td style={{ ...TD, fontFamily: "'Readex Pro', sans-serif" }}>{sar(o.contract_price_minor)} ر.س</td>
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
