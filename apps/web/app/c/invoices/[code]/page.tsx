import { Topbar } from '@caraj/ui';
import { apiGet } from '@/lib/api';
import { hrefFor } from '@/lib/routes';
import { ErrorBox } from '@/components/admin/AdminShell';

interface Line { line_no: number; description: string; quantity: string | number; unit_price_minor: string | number; taxable_minor: string | number; vat_minor: string | number; total_minor: string | number }
interface Inv {
  code: string; kind: string; buyer_name: string; buyer_vat_number?: string | null; buyer_address?: string | null;
  subtotal_minor: string | number; vat_minor: string | number; total_minor: string | number;
  status: string; zatca_status: string; zatca_uuid: string; zatca_qr?: string | null; issued_at: string; supply_date?: string | null;
  issuer_name?: string; issuer_vat?: string | null; lines: Line[];
}
const sar = (m: string | number) => (Number(m) / 100).toLocaleString('en-US', { minimumFractionDigits: 2 });

export default async function TaxInvoicePage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  let i: Inv | null = null;
  let error: string | null = null;
  try {
    i = await apiGet<Inv>(`/money/invoices/${code}`);
  } catch (e) {
    error = (e as Error).message;
  }
  const B = (v?: React.ReactNode) => <b style={{ fontFamily: "'Readex Pro', sans-serif" }}>{v ?? '—'}</b>;
  return (
    <>
      <Topbar section="المالية" page="فاتورة ضريبية" resolveHref={hrefFor} />
      <main style={{ padding: '28px 32px', display: 'flex', flexDirection: 'column', gap: 16, maxWidth: 760 }}>
        <a href="/c/invoices" style={{ color: '#5A6670', textDecoration: 'none', fontSize: 14 }}>‹ الفواتير</a>
        {error || !i ? (
          <ErrorBox message={error ?? 'تعذّر العثور على الفاتورة.'} />
        ) : (
          <div style={{ background: '#FFFFFF', border: '1px solid #E6E4DE', borderRadius: 16, padding: 28, display: 'flex', flexDirection: 'column', gap: 18 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', borderBottom: '2px solid #0F5C4D', paddingBottom: 14 }}>
              <div>
                <b style={{ fontFamily: "'Readex Pro', sans-serif", fontSize: 18 }}>فاتورة ضريبية</b>
                <div dir="ltr" style={{ fontFamily: "'Readex Pro', sans-serif", fontSize: 14, color: '#5A6670', letterSpacing: 1 }}>{i.code}</div>
              </div>
              <div style={{ textAlign: 'end', fontSize: 12.5, color: '#6A747C' }}>
                <div>صدرت {new Date(i.issued_at).toLocaleDateString('ar')}</div>
                <div>زاتكا: {i.zatca_status}</div>
              </div>
            </div>

            <div style={{ display: 'flex', gap: 24, flexWrap: 'wrap' }}>
              <div style={{ flex: '1 1 220px', fontSize: 13, display: 'flex', flexDirection: 'column', gap: 4 }}>
                <span style={{ color: '#6A747C' }}>البائع</span>
                {B(i.issuer_name)}
                <span style={{ color: '#6A747C' }}>الرقم الضريبي: <span dir="ltr">{i.issuer_vat ?? '—'}</span></span>
              </div>
              <div style={{ flex: '1 1 220px', fontSize: 13, display: 'flex', flexDirection: 'column', gap: 4 }}>
                <span style={{ color: '#6A747C' }}>المشتري</span>
                {B(i.buyer_name)}
                {i.buyer_vat_number ? <span style={{ color: '#6A747C' }}>الرقم الضريبي: <span dir="ltr">{i.buyer_vat_number}</span></span> : null}
              </div>
            </div>

            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13.5 }}>
              <thead><tr>{['#', 'الوصف', 'الصافي', 'ض.ق.م', 'الإجمالي'].map((h) => <th key={h} style={{ textAlign: 'right', color: '#5A6670', fontWeight: 600, padding: '10px 12px', borderBottom: '1px solid #E6E4DE' }}>{h}</th>)}</tr></thead>
              <tbody>
                {i.lines.map((l) => (
                  <tr key={l.line_no}>
                    <td style={{ padding: '10px 12px', borderBottom: '1px solid #EEECE6' }} dir="ltr">{l.line_no}</td>
                    <td style={{ padding: '10px 12px', borderBottom: '1px solid #EEECE6' }} dir="ltr">{l.description}</td>
                    <td style={{ padding: '10px 12px', borderBottom: '1px solid #EEECE6', fontFamily: "'Readex Pro', sans-serif" }}>{sar(l.taxable_minor)}</td>
                    <td style={{ padding: '10px 12px', borderBottom: '1px solid #EEECE6', fontFamily: "'Readex Pro', sans-serif" }}>{sar(l.vat_minor)}</td>
                    <td style={{ padding: '10px 12px', borderBottom: '1px solid #EEECE6', fontFamily: "'Readex Pro', sans-serif" }}>{sar(l.total_minor)}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: 16 }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6, alignItems: 'center' }}>
                <div style={{ width: 96, height: 96, borderRadius: 10, background: '#FFFFFF', border: '2px solid #0E1B24', display: 'grid', gridTemplateColumns: 'repeat(6,1fr)', gridTemplateRows: 'repeat(6,1fr)', padding: 7, gap: 1 }} aria-label="رمز QR زاتكا">
                  {Array.from({ length: 36 }).map((_, k) => <span key={k} style={{ background: (k * 11 + 5) % 3 === 0 ? '#0E1B24' : 'transparent' }} />)}
                </div>
                <span style={{ fontSize: 10.5, color: '#8696A1' }}>رمز زاتكا</span>
              </div>
              <div style={{ flex: '1 1 200px', maxWidth: 280, display: 'flex', flexDirection: 'column', gap: 6 }}>
                <Row k="الصافي" v={`${sar(i.subtotal_minor)} ر.س`} />
                <Row k="ضريبة القيمة المضافة 15%" v={`${sar(i.vat_minor)} ر.س`} />
                <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1px solid #EEECE6', paddingTop: 8, fontWeight: 700 }}>
                  <span>الإجمالي</span><b style={{ fontFamily: "'Readex Pro', sans-serif", fontSize: 16 }}>{sar(i.total_minor)} ر.س</b>
                </div>
              </div>
            </div>
            <span style={{ fontSize: 11, color: '#8696A1', direction: 'ltr', wordBreak: 'break-all' }}>UUID: {i.zatca_uuid}</span>
          </div>
        )}
      </main>
    </>
  );
}
function Row({ k, v }: { k: string; v: string }) {
  return <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13.5 }}><span style={{ color: '#6A747C' }}>{k}</span><span style={{ fontFamily: "'Readex Pro', sans-serif" }}>{v}</span></div>;
}
