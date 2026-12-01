import { Topbar } from '@caraj/ui';
import { apiGet } from '@/lib/api';
import { hrefFor } from '@/lib/routes';
import { ErrorBox } from '@/components/admin/AdminShell';

interface Fee {
  service: string;
  kind: string;
  fixed_minor: string | number | null;
  percent_bp: number | null;
  charged_to: string;
}
const SERVICE_AR: Record<string, string> = {
  transport: 'طلب نقل',
  assessment: 'رحلة تقدير (ذهاب وعودة)',
  storage: 'تخزين (لكل مركبة شهرياً)',
  auction: 'بيع في مزاد',
  ownership: 'نقل ملكية',
};
const ORDER = ['transport', 'assessment', 'storage', 'auction', 'ownership'];
const feeValue = (f: Fee) => (f.kind === 'fixed' ? `${(Number(f.fixed_minor) / 100).toLocaleString('en-US')} ر.س` : `${(Number(f.percent_bp) / 100).toLocaleString('en-US')}%`);
const feeKind = (k: string) => (k === 'fixed' ? 'مبلغ ثابت' : 'نسبة %');

const CARD = { background: '#FFFFFF', border: '1px solid #E6E4DE', borderRadius: 16, padding: 24 } as const;
const TH = { textAlign: 'right' as const, fontSize: 13, color: '#5A6670', fontWeight: 600, padding: '12px 16px', borderBottom: '1px solid #E6E4DE' };
const TD = { padding: '12px 16px', borderBottom: '1px solid #EEECE6', fontSize: 14 } as const;

// ID numbering explainer (CLAUDE.md §5): PREFIX + YY + 2 letters + 2 digits.
const SEG = ({ v, label, mono }: { v: string; label: string; mono?: boolean }) => (
  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
    <span style={{ fontFamily: mono ? "'Readex Pro', sans-serif" : 'inherit', fontSize: 22, fontWeight: 700, letterSpacing: mono ? 2 : 0, background: '#F4F3EF', borderRadius: 10, padding: '8px 14px', minWidth: 48, textAlign: 'center' }} dir="ltr">{v}</span>
    <span style={{ fontSize: 12, color: '#6A747C' }}>{label}</span>
  </div>
);

export default async function AdminBillingPage() {
  let fees: Fee[] = [];
  let error: string | null = null;
  try {
    fees = await apiGet<Fee[]>('/pricing/platform-fees');
  } catch (e) {
    error = (e as Error).message;
  }
  const byService = new Map(fees.map((f) => [f.service, f]));

  return (
    <>
      <Topbar section="المالية" page="رسوم المزوّدين وترقيم المعرّفات" resolveHref={hrefFor} />
      <main style={{ padding: '28px 32px', display: 'flex', flexDirection: 'column', gap: 24 }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <h1 style={{ margin: 0, fontFamily: "'Readex Pro', sans-serif", fontSize: 28, fontWeight: 600 }}>رسوم المزوّدين</h1>
          <span style={{ color: '#5A6670', fontSize: 14 }}>ما يدفعه المزوّد للمنصة. منفصل عن أسعار خدماته التي يدفعها العميل.</span>
        </div>

        {error ? (
          <ErrorBox message={error} />
        ) : (
          <section style={{ ...CARD, padding: 0, overflow: 'hidden' }}>
            <div style={{ padding: '16px 20px', borderBottom: '1px solid #EEECE6', fontWeight: 700, fontSize: 15 }}>رسوم لكل طلب مكتمل</div>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr><th style={TH}>الخدمة</th><th style={TH}>طريقة الاحتساب</th><th style={TH}>القيمة</th><th style={TH}>تُحتسب على</th></tr>
              </thead>
              <tbody>
                {ORDER.filter((s) => byService.has(s)).map((s) => {
                  const f = byService.get(s)!;
                  return (
                    <tr key={s}>
                      <td style={{ ...TD, fontWeight: 600 }}>{SERVICE_AR[s] ?? s}</td>
                      <td style={TD}>{feeKind(f.kind)}</td>
                      <td style={{ ...TD, fontFamily: "'Readex Pro', sans-serif" }} dir="ltr">{feeValue(f)}</td>
                      <td style={TD}>{f.charged_to === 'provider' ? 'المزوّد' : 'العميل'}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            <div style={{ padding: '14px 20px', fontSize: 12.5, color: '#6A747C', display: 'flex', flexDirection: 'column', gap: 4 }}>
              <span>إضافة ضريبة القيمة المضافة 15% على فواتير الرسوم.</span>
              <span>يمكن تجاوز هذه القيم لمزوّد معيّن من ملفه عند تسجيله أو بعد تفعيله.</span>
            </div>
          </section>
        )}

        <section style={{ ...CARD, display: 'flex', flexDirection: 'column', gap: 18 }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <b style={{ fontSize: 18, fontFamily: "'Readex Pro', sans-serif" }}>ترقيم المعرّفات</b>
            <span style={{ fontSize: 13, color: '#5A6670' }}>قصيرة وقابلة للقراءة، وفريدة بقيد قاعدة بيانات وتسلسل ذرّي لكل بادئة وسنة.</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'flex-end', gap: 14, flexWrap: 'wrap' }}>
            <SEG v="TR" label="نوع السجل" mono />
            <SEG v="26" label="السنة" mono />
            <SEG v="AK" label="تسلسل حرفي" mono />
            <SEG v="47" label="تسلسل رقمي 01–99" mono />
            <span style={{ fontSize: 24, color: '#CFCBC0', paddingBottom: 26 }}>←</span>
            <SEG v="TR26AK47" label="المعرّف الكامل" mono />
          </div>
          <div style={{ fontSize: 12.5, color: '#6A747C', display: 'flex', flexDirection: 'column', gap: 4 }}>
            <span>استبعاد الحرفين I و O لتجنّب الالتباس مع 1 و 0.</span>
            <span>السعة: 24 × 24 × 99 = 57,024 لكل بادئة في السنة، ثم تمتدّ إلى ثلاثة أرقام.</span>
          </div>
        </section>
      </main>
    </>
  );
}
