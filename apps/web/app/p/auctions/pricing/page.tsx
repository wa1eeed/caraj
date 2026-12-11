import { Topbar } from '@caraj/ui';
import { hrefFor } from '@/lib/routes';

const FEES: [string, string, string][] = [
  ['عمولة المشتري', 'نسبة من سعر البيع النهائي', '2.5%'],
  ['عمولة البائع', 'تُخصم من مستحقات البائع', '2.5%'],
  ['رسوم الإدراج للأفراد', 'تُدفع عند قبول طلب الإدراج', '150 ر.س'],
  ['رسوم الإدراج للشركات', 'ضمن عقد الشركة', 'ضمن العقد'],
];
const TIERS: [string, string, string][] = [
  ['حتى 30,000 ر.س', '1,000 ر.س', '50,000 ر.س'],
  ['30,000 – 80,000 ر.س', '2,000 ر.س', '100,000 ر.س'],
  ['80,000 – 150,000 ر.س', '4,000 ر.س', '200,000 ر.س'],
  ['أكثر من 150,000 ر.س', '8,000 ر.س', '400,000 ر.س'],
];
const EXAMPLE: [string, string][] = [
  ['سعر البيع', '92,000 ر.س'], ['عمولة المشتري 2.5%', '2,300 ر.س'], ['عمولة البائع 2.5%', '2,300 ر.س'],
  ['ضريبة القيمة المضافة 15% (على العمولات)', '690 ر.س'], ['صافي للبائع', '89,700 ر.س'],
];

const CARD = { background: '#FFFFFF', border: '1px solid #E6E4DE', borderRadius: 16 } as const;
const TH = { textAlign: 'right' as const, fontSize: 13, color: '#5A6670', fontWeight: 600, padding: '12px 16px', borderBottom: '1px solid #E6E4DE', whiteSpace: 'nowrap' as const };
const TD = { padding: '12px 16px', borderBottom: '1px solid #EEECE6', fontSize: 14 } as const;
const CODE = { fontFamily: "'Readex Pro', sans-serif", fontWeight: 600 } as const;

export default function AuctionPricingPage() {
  return (
    <>
      <Topbar section="المزادات" page="إعدادات تسعير المزادات" resolveHref={hrefFor} />
      <main style={{ padding: '28px 32px', display: 'flex', flexDirection: 'column', gap: 22, maxWidth: 1000 }}>
        <div>
          <h1 style={{ margin: 0, fontFamily: "'Readex Pro', sans-serif", fontSize: 28, fontWeight: 600 }}>إعدادات تسعير المزادات</h1>
          <p style={{ margin: '6px 0 0', color: '#5A6670', fontSize: 14 }}>العمولات، ورسوم الإدراج، والعربون حسب فئة السعر. يراها المشتري والبائع قبل المزايدة.</p>
        </div>

        <section style={{ ...CARD, padding: 0, overflow: 'hidden' }}>
          <div style={{ padding: '16px 20px', borderBottom: '1px solid #EEECE6', fontWeight: 700, fontSize: 15 }}>العمولات والرسوم</div>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <tbody>
              {FEES.map(([t, d, v]) => (
                <tr key={t}><td style={{ ...TD, fontWeight: 600 }}>{t}<div style={{ fontWeight: 400, fontSize: 12, color: '#6A747C' }}>{d}</div></td><td style={{ ...TD, ...CODE, textAlign: 'left' }} dir="ltr">{v}</td></tr>
              ))}
            </tbody>
          </table>
        </section>

        <section style={{ ...CARD, padding: 0, overflow: 'hidden' }}>
          <div style={{ padding: '16px 20px', borderBottom: '1px solid #EEECE6' }}><b style={{ fontSize: 15 }}>العربون حسب فئة السعر</b><p style={{ margin: '4px 0 0', fontSize: 12.5, color: '#6A747C' }}>يحدّد العربون سقف المزايدة: السقف = العربون × 50، ويُخصم العربون من السعر عند الفوز.</p></div>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead><tr><th style={TH}>فئة السعر المتوقّع</th><th style={TH}>العربون</th><th style={TH}>سقف المزايدة</th></tr></thead>
            <tbody>
              {TIERS.map((r, i) => <tr key={i}><td style={TD}>{r[0]}</td><td style={{ ...TD, ...CODE }} dir="ltr">{r[1]}</td><td style={{ ...TD, ...CODE }} dir="ltr">{r[2]}</td></tr>)}
            </tbody>
          </table>
        </section>

        <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
          <section style={{ ...CARD, padding: 20, flex: '1 1 300px', display: 'flex', flexDirection: 'column', gap: 10 }}>
            <b style={{ fontSize: 15 }}>الضريبة والسداد</b>
            <div style={{ fontSize: 13.5, color: '#34424C' }}>• العمولات خاضعة لضريبة القيمة المضافة 15%.</div>
            <div style={{ fontSize: 13.5, color: '#34424C' }}>• مهلة سداد الفائز: 48 ساعة.</div>
            <div style={{ fontSize: 13.5, color: '#34424C' }}>• عند عدم السداد: مصادرة العربون وعرض السيارة على الثاني.</div>
          </section>
          <section style={{ ...CARD, padding: 20, flex: '1 1 320px', display: 'flex', flexDirection: 'column', gap: 8 }}>
            <b style={{ fontSize: 15 }}>مثال: بيع بـ 92,000 ر.س</b>
            {EXAMPLE.map(([t, v], i) => (
              <div key={t} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13.5, ...(i === EXAMPLE.length - 1 ? { borderTop: '1px solid #E6E4DE', paddingTop: 8, fontWeight: 700 } : {}) }}><span style={{ color: i === EXAMPLE.length - 1 ? '#0E1B24' : '#5A6670' }}>{t}</span><span style={CODE} dir="ltr">{v}</span></div>
            ))}
            <p style={{ margin: '4px 0 0', fontSize: 11.5, color: '#6A747C', lineHeight: 1.6 }}>رسوم منصة كراج (15 ر.س + الضريبة لكل عملية) تُخصم في كشف التسوية، ولا تظهر للمشتري.</p>
          </section>
        </div>
      </main>
    </>
  );
}
