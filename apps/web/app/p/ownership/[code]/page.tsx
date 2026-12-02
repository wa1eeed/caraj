import { Topbar, Plate, StatusPill, type PlateType, type PillTone } from '@caraj/ui';
import { apiGet } from '@/lib/api';
import { hrefFor } from '@/lib/routes';
import { ErrorBox } from '@/components/admin/AdminShell';

interface Doc { doc_key: string; status: string; note?: string | null }
interface OT {
  code: string; type: string; seller_name?: string; buyer_name?: string; status: string; contract_price_minor?: string | number; authority_ref?: string | null;
  make?: string; model?: string; year?: number; plate_letters?: string; plate_digits?: string; plate_type?: string; vin?: string; documents: Doc[];
}
const plateType = (t?: string): PlateType => (t === 'transport' ? 'transport' : t === 'truck' ? 'truck' : 'private');
const DOC_AR: Record<string, string> = { buyer_id: 'هوية المشتري', seller_id: 'هوية البائع', vehicle_registration: 'استمارة المركبة', sale_contract: 'عقد البيع', insurance: 'التأمين', authorization: 'التفويض' };
const DOC_STATUS: Record<string, { t: string; tone: PillTone }> = { missing: { t: 'ناقص', tone: 'neutral' }, uploaded: { t: 'مرفوع', tone: 'warning' }, verified: { t: 'موثّق', tone: 'success' }, rejected: { t: 'مرفوض', tone: 'danger' } };
const STEPS = [['documents', 'المستندات'], ['verifying', 'التحقق'], ['submitted', 'مُقدّمة للجهة'], ['transferred', 'نُقلت']];

export default async function OwnershipDetailPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  let o: OT | null = null;
  let error: string | null = null;
  try { o = await apiGet<OT>(`/auctions/ownership/${code}`); } catch (e) { error = (e as Error).message; }
  const stepIdx = o ? STEPS.findIndex(([k]) => k === o!.status) : 0;
  return (
    <>
      <Topbar section="نقل الملكية" page="تفاصيل نقل الملكية" resolveHref={hrefFor} />
      <main style={{ padding: '28px 32px', display: 'flex', flexDirection: 'column', gap: 20, maxWidth: 820 }}>
        <a href="/p/ownership" style={{ color: '#5A6670', textDecoration: 'none', fontSize: 14 }}>‹ نقل الملكية</a>
        {error || !o ? <ErrorBox message={error ?? 'تعذّر العثور على الطلب.'} /> : (
          <>
            <section style={{ background: '#FFFFFF', border: '1px solid #E6E4DE', borderRadius: 16, padding: 22, display: 'flex', gap: 18, alignItems: 'center', flexWrap: 'wrap' }}>
              {o.plate_letters ? <Plate letters={o.plate_letters} digits={o.plate_digits ?? ''} type={plateType(o.plate_type)} width={130} /> : null}
              <div style={{ flex: 1, minWidth: 180 }}>
                <b style={{ fontFamily: "'Readex Pro', sans-serif", fontSize: 18 }} dir="ltr">{o.code}</b>
                <div style={{ fontSize: 13.5, color: '#5A6670', marginTop: 4 }}>{[o.make, o.model, o.year].filter(Boolean).join(' ')} · {o.seller_name} ← {o.buyer_name}</div>
              </div>
            </section>

            <section style={{ background: '#FFFFFF', border: '1px solid #E6E4DE', borderRadius: 16, padding: 22, display: 'flex', gap: 8 }}>
              {STEPS.map(([k, t], i) => (
                <div key={k} style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 6, alignItems: 'center' }}>
                  <span style={{ width: '100%', height: 5, borderRadius: 3, background: i < stepIdx ? '#0F5C4D' : i === stepIdx ? '#F2B33D' : '#E6E4DE' }} />
                  <span style={{ fontSize: 12, color: i === stepIdx ? '#0E1B24' : '#8696A1', fontWeight: i === stepIdx ? 700 : 500 }}>{t}</span>
                </div>
              ))}
            </section>

            <section style={{ background: '#FFFFFF', border: '1px solid #E6E4DE', borderRadius: 16, padding: 22, display: 'flex', flexDirection: 'column', gap: 12 }}>
              <b style={{ fontSize: 16 }}>المستندات</b>
              {o.documents.map((d) => {
                const st = DOC_STATUS[d.status] ?? DOC_STATUS.missing;
                return (
                  <div key={d.doc_key} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 0', borderBottom: '1px solid #F0EEE8' }}>
                    <span style={{ fontSize: 14 }}>{DOC_AR[d.doc_key] ?? d.doc_key}</span>
                    <StatusPill toneName={st.tone}>{st.t}</StatusPill>
                  </div>
                );
              })}
              <span style={{ fontSize: 12, color: '#8696A1' }}>الرفع للجهة (أبشر/علم) يدوي في الإصدار الأول — يرفع المزوّد المستندات ويحدّث الخطوات.</span>
            </section>
          </>
        )}
      </main>
    </>
  );
}
