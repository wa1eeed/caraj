import { Topbar } from '@caraj/ui';
import { apiGet } from '@/lib/api';
import { hrefFor } from '@/lib/routes';

interface Statement { ref?: string; total_minor?: string | number; period_label?: string }
const sar = (m: number) => m.toLocaleString('en-US');

// Current-statement rows (from the live statement when available; the design's
// canonical demo matches the seed for شركة الأفق).
const DEMO_TX: [string, string, string, string, string][] = [
  ['19 نوفمبر', 'TR26AM05', 'فرع الدمام', 'ناقلات الحجاز', '1,138.50'],
  ['18 نوفمبر', 'OT26AA47', 'المبيعات المستعملة', 'مزادات الخليج', '402.50'],
  ['12 نوفمبر', 'ST26AC12', 'أسطول الرياض', 'مستودعات الشرقية', '258.75'],
  ['12 نوفمبر', 'TR26AK31', 'أسطول الرياض', 'النقل الآمن', '207.00'],
  ['9 نوفمبر', 'TR26AJ88', 'فرع القصيم', 'ساحة الجنوب', '747.50'],
];
const COST_CENTERS: [string, number, number][] = [['أسطول الرياض', 21300, 30000], ['فرع الدمام', 9870, 10000], ['المبيعات المستعملة', 7250, 25000]];
const LIMIT = 150000, USED = 38420;

const CARD = { background: '#FFFFFF', border: '1px solid #E6E4DE', borderRadius: 16, padding: 20 } as const;
const TH = { textAlign: 'right' as const, fontSize: 13, color: '#5A6670', fontWeight: 600, padding: '12px 16px', borderBottom: '1px solid #E6E4DE', whiteSpace: 'nowrap' as const };
const TD = { padding: '12px 16px', borderBottom: '1px solid #EEECE6', fontSize: 14, whiteSpace: 'nowrap' as const };
const CODE = { fontFamily: "'Readex Pro', sans-serif", letterSpacing: 0.5, fontWeight: 600 } as const;

export default async function ClientAccountPage() {
  // best-effort: surface the latest real statement ref if the endpoint responds
  let statementRef: string | null = null;
  try {
    const s = await apiGet<Statement[]>('/money/statements');
    statementRef = s?.[0]?.ref ?? null;
  } catch {
    /* fall back to the demo statement */
  }
  const available = LIMIT - USED;

  return (
    <>
      <Topbar section="شركة الأفق" page="الحساب والفوترة" resolveHref={hrefFor} />
      <main style={{ padding: '28px 32px', display: 'flex', flexDirection: 'column', gap: 20, maxWidth: 1080 }}>
        <div>
          <h1 style={{ margin: 0, fontFamily: "'Readex Pro', sans-serif", fontSize: 28, fontWeight: 600 }}>الحساب والفوترة</h1>
          <p style={{ margin: '6px 0 0', color: '#5A6670', fontSize: 14 }}>حساب آجل بكشف شهري، ومراكز تكلفة، وسلسلة اعتماد قبل إرسال الطلبات.</p>
        </div>

        <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
          {/* credit card */}
          <section style={{ background: '#0B1620', color: '#FFFFFF', borderRadius: 16, padding: 22, flex: '1 1 320px', display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}><span style={{ fontSize: 13, color: '#8FA1AD' }}>الحد الائتماني</span><span style={{ fontSize: 12, background: '#1E3A33', color: '#9FE7CE', borderRadius: 999, padding: '3px 10px' }}>آجل 30 يوماً</span></div>
            <b style={{ fontFamily: "'Readex Pro', sans-serif", fontSize: 32, fontWeight: 600 }}>{sar(LIMIT)} ر.س</b>
            <div style={{ height: 8, borderRadius: 4, background: '#1E2C35', overflow: 'hidden' }}><div style={{ height: '100%', width: `${(USED / LIMIT) * 100}%`, background: '#F2B33D' }} /></div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5, color: '#C9D3DA' }}><span>المستخدم {sar(USED)}</span><span>المتاح {sar(available)}</span></div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid #1E2C35', paddingTop: 10, marginTop: 4 }}><span style={{ fontSize: 12, color: '#A9B6BF' }}>كشف نوفمبر يصدر 30 نوفمبر · السداد حتى 30 ديسمبر{statementRef ? ` · ${statementRef}` : ''}</span><a href={hrefFor('ClientStatement')} style={{ color: '#F2B33D', fontSize: 13, fontWeight: 700, textDecoration: 'none' }}>سداد مبكر</a></div>
          </section>
          {/* payment methods */}
          <section style={{ ...CARD, flex: '1 1 320px', display: 'flex', flexDirection: 'column', gap: 10 }}>
            <b style={{ fontSize: 15 }}>طرق الدفع</b>
            {[['حساب آجل · كشف شهري', 'الافتراضي لكل الطلبات', 'مفعّل'], ['تحويل بنكي · SADAD', 'لسداد الكشف الشهري', 'رقم الفوترة 0091 •••• 44'], ['بطاقة الشركة', 'للطلبات خارج الحد', '•••• 4417']].map(([t, d, v]) => (
              <div key={t} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, padding: '8px 0', borderBottom: '1px solid #F0ECE3' }}>
                <span style={{ display: 'flex', flexDirection: 'column' }}><b style={{ fontSize: 13.5 }}>{t}</b><span style={{ fontSize: 11.5, color: '#6A747C' }}>{d}</span></span>
                <span style={{ fontSize: 12.5, color: '#5A6670', fontFamily: v.includes('••') ? "'Readex Pro', sans-serif" : 'inherit' }} dir={v.includes('••') ? 'ltr' : 'rtl'}>{v}</span>
              </div>
            ))}
          </section>
        </div>

        {/* current statement */}
        <section style={{ ...CARD, padding: 0, overflow: 'hidden' }}>
          <div style={{ padding: '16px 20px', borderBottom: '1px solid #EEECE6', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}><b style={{ fontSize: 15 }}>الكشف الجاري · نوفمبر</b><a href={hrefFor('ClientStatement')} style={{ color: '#0F5C4D', fontWeight: 600, fontSize: 13.5, textDecoration: 'none' }}>كشف الحساب PDF</a></div>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead><tr><th style={TH}>التاريخ</th><th style={TH}>الطلب</th><th style={TH}>مركز التكلفة</th><th style={TH}>المزوّد</th><th style={TH}>المبلغ مع الضريبة</th></tr></thead>
            <tbody>
              {DEMO_TX.map((r, i) => (
                <tr key={i}><td style={{ ...TD, color: '#6A747C' }}>{r[0]}</td><td style={{ ...TD, ...CODE }} dir="ltr">{r[1]}</td><td style={TD}>{r[2]}</td><td style={TD}>{r[3]}</td><td style={{ ...TD, ...CODE }} dir="ltr">{r[4]}</td></tr>
              ))}
            </tbody>
          </table>
          <div style={{ padding: '12px 20px', fontSize: 12.5, color: '#6A747C' }}>يظهر هنا 5 من 52 حركة. الإجمالي حتى اليوم {sar(USED)} ر.س.</div>
        </section>

        {/* cost centers */}
        <section style={{ ...CARD, display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}><b style={{ fontSize: 15 }}>مراكز التكلفة</b><span style={{ color: '#0F5C4D', fontWeight: 600, fontSize: 13.5 }}>+ مركز</span></div>
          {COST_CENTERS.map(([t, used, cap]) => (
            <div key={t} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13.5 }}><span>{t}</span><span style={{ fontFamily: "'Readex Pro', sans-serif", color: '#5A6670' }} dir="ltr">{sar(used)} / {sar(cap)}</span></div>
              <div style={{ height: 8, borderRadius: 4, background: '#EEECE6', overflow: 'hidden' }}><div style={{ height: '100%', width: `${Math.min(100, (used / cap) * 100)}%`, background: used / cap > 0.9 ? '#C2410C' : '#0F5C4D' }} /></div>
            </div>
          ))}
        </section>
      </main>
    </>
  );
}
