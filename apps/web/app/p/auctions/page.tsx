import { Topbar } from '@caraj/ui';
import { apiGet } from '@/lib/api';
import { hrefFor } from '@/lib/routes';
import { ErrorBox } from '@/components/admin/AdminShell';

interface Lot {
  code: string; source: string; status: string; start_minor: string | number | null; current_bid_minor: string | number | null;
  bid_count: number | null; insp_score: string | null; make: string; model: string | null; year: number | null;
  plate_letters: string | null; plate_digits: string | null; km: number | null; event_title: string | null; location_label: string | null;
}
interface Kpis { active?: string; live?: string; bidders?: string; top_bids_minor?: string }

const sar = (m: string | number | null) => (m == null ? '—' : `${(Number(m) / 100).toLocaleString('en-US')} ر.س`);
const SOURCE_AR: Record<string, string> = { company_consignment: 'شركة', individual_app: 'فرد · تطبيق', house_stock: 'مخزون المزاد' };
const STATUS: Record<string, { t: string; bg: string; fg: string }> = {
  live: { t: 'مباشر', bg: '#E3EFEA', fg: '#0B4539' }, ready: { t: 'جاهز', bg: '#E7EEFA', fg: '#1D4A8C' },
  published: { t: 'منشور', bg: '#E7EEFA', fg: '#1D4A8C' }, inspected: { t: 'مفحوص', bg: '#F3E8F7', fg: '#6B2C85' },
  below_reserve: { t: 'دون الاحتياطي', bg: '#FDF1D6', fg: '#6B4700' }, sold: { t: 'مُباع', bg: '#E3EFEA', fg: '#0B4539' },
};
const veh = (l: Lot) => [l.make, l.model, l.year].filter(Boolean).join(' ');

const CARD = { background: '#FFFFFF', border: '1px solid #E6E4DE', borderRadius: 16 } as const;
const TH = { textAlign: 'right' as const, fontSize: 13, color: '#5A6670', fontWeight: 600, padding: '12px 16px', borderBottom: '1px solid #E6E4DE', whiteSpace: 'nowrap' as const };
const TD = { padding: '12px 16px', borderBottom: '1px solid #EEECE6', fontSize: 14, whiteSpace: 'nowrap' as const };
const CODE = { fontFamily: "'Readex Pro', sans-serif", letterSpacing: 0.5, fontWeight: 600 } as const;

export default async function ProviderAuctionsHomePage() {
  let lots: Lot[] = [];
  let kpis: Kpis = {};
  let error: string | null = null;
  try {
    const data = await apiGet<{ lots: Lot[]; kpis: Kpis }>('/provider/auctions/lots');
    lots = data.lots ?? [];
    kpis = data.kpis ?? {};
  } catch (e) {
    error = (e as Error).message;
  }
  const liveLot = lots.find((l) => l.status === 'live');

  const Stat = ({ v, k }: { v: string; k: string }) => (
    <div style={{ ...CARD, padding: '16px 18px', flex: '1 1 180px' }}>
      <div style={{ fontFamily: "'Readex Pro', sans-serif", fontSize: 24, fontWeight: 700 }}>{v}</div>
      <div style={{ fontSize: 13, color: '#5A6670', marginTop: 2 }}>{k}</div>
    </div>
  );

  return (
    <>
      <Topbar section="المزادات" page="المزادات والإدراجات" action="+ مزاد جديد" actionHref={hrefFor('AuctionEvents')} resolveHref={hrefFor} />
      {error ? (
        <main style={{ padding: '28px 32px' }}><ErrorBox message={error} /></main>
      ) : (
        <main style={{ padding: '28px 32px', display: 'flex', flexDirection: 'column', gap: 22 }}>
          <div>
            <h1 style={{ margin: 0, fontFamily: "'Readex Pro', sans-serif", fontSize: 28, fontWeight: 600 }}>المزادات والإدراجات</h1>
            <p style={{ margin: '6px 0 0', color: '#5A6670', fontSize: 14 }}>المركبات تُدرج من ملفها في المنصة مع تقرير الجرد والصور وموقعها في المستودع.</p>
          </div>

          {liveLot ? (
            <a href={hrefFor('AuctionLive')} style={{ ...CARD, background: '#0B1620', border: 0, color: '#FFFFFF', padding: 20, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, textDecoration: 'none' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontSize: 13, color: '#F2B33D', fontWeight: 700 }}><span style={{ width: 8, height: 8, borderRadius: 999, background: '#F2B33D' }} />مزاد مباشر الآن</span>
                <b style={{ fontSize: 17 }}>{liveLot.event_title ?? 'مزاد مباشر'}</b>
                <span style={{ fontSize: 12.5, color: '#A9B6BF' }}>{kpis.live ?? 0} لوت مباشر</span>
              </div>
              <span style={{ fontWeight: 700, color: '#F2B33D' }}>التشغيل المباشر ←</span>
            </a>
          ) : null}

          <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap' }}>
            <Stat v={String(lots.length)} k="المركبات" />
            <Stat v={Number(kpis.bidders ?? 0).toLocaleString('en-US')} k="المزايدون المسجّلون" />
            <Stat v={sar(kpis.top_bids_minor ?? 0)} k="مجموع أعلى المزايدات" />
          </div>

          <section style={{ ...CARD, padding: 0, overflow: 'hidden' }}>
            <div style={{ padding: '16px 20px', borderBottom: '1px solid #EEECE6', fontWeight: 700, fontSize: 16 }}>إدراجات المزاد</div>
            {lots.length === 0 ? (
              <div style={{ padding: '26px 20px', textAlign: 'center', color: '#6A747C', fontSize: 14 }}>لا إدراجات بعد.</div>
            ) : (
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                  <thead><tr><th style={TH}>الإدراج</th><th style={TH}>المركبة</th><th style={TH}>اللوحة</th><th style={TH}>الموقع</th><th style={TH}>سعر الافتتاح</th><th style={TH}>أعلى مزايدة</th><th style={TH}>المزايدات</th><th style={TH}>المصدر</th><th style={TH}>الحالة</th></tr></thead>
                  <tbody>
                    {lots.map((l) => {
                      const st = STATUS[l.status] ?? { t: l.status, bg: '#F0EEE8', fg: '#34424C' };
                      return (
                        <tr key={l.code}>
                          <td style={{ ...TD }}><a href={`/p/auctions/lots/${l.code}`} style={{ ...CODE, color: '#0F5C4D', textDecoration: 'none' }} dir="ltr">{l.code}</a></td>
                          <td style={{ ...TD, fontWeight: 600 }}>{veh(l)}{l.km ? <span style={{ color: '#6A747C', fontWeight: 400, fontSize: 12.5 }}> · {Number(l.km).toLocaleString('en-US')} كم</span> : null}</td>
                          <td style={{ ...TD, ...CODE }} dir="ltr">{l.plate_letters && l.plate_digits ? `${l.plate_letters} ${l.plate_digits}` : '—'}</td>
                          <td style={TD}>{l.location_label ?? '—'}</td>
                          <td style={{ ...TD, ...CODE }} dir="ltr">{sar(l.start_minor)}</td>
                          <td style={{ ...TD, ...CODE }} dir="ltr">{Number(l.current_bid_minor ?? 0) > 0 ? sar(l.current_bid_minor) : 'لا مزايدات'}</td>
                          <td style={{ ...TD, ...CODE }} dir="ltr">{l.bid_count ?? 0}</td>
                          <td style={TD}>{SOURCE_AR[l.source] ?? l.source}</td>
                          <td style={TD}><span style={{ background: st.bg, color: st.fg, borderRadius: 999, padding: '4px 12px', fontSize: 12.5, fontWeight: 600 }}>{st.t}</span></td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <section style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <a href={hrefFor('AuctionSales')} style={{ color: '#0F5C4D', fontWeight: 600, textDecoration: 'none' }}>بعد البيع · متابعة المبيعات ←</a>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(240px,1fr))', gap: 12 }}>
              {[
                { t: 'طلب خروج نهائي', d: 'يُرسل للمستودع تلقائياً بعد السداد.' },
                { t: 'طلب نقل ملكية', d: 'يُنشأ للمشتري مع مزوّد نقل الملكية.' },
                { t: 'طلب نقل اختياري', d: 'للمشتري من المستودع إلى عنوانه.' },
              ].map((c) => (
                <div key={c.t} style={{ ...CARD, padding: 16 }}>
                  <b style={{ fontSize: 14.5 }}>{c.t}</b>
                  <p style={{ margin: '6px 0 0', fontSize: 12.5, color: '#6A747C', lineHeight: 1.6 }}>{c.d}</p>
                </div>
              ))}
            </div>
          </section>
        </main>
      )}
    </>
  );
}
