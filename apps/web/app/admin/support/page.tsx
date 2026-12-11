import { Topbar } from '@caraj/ui';
import { hrefFor } from '@/lib/routes';

const KPIS: [string, string][] = [['تذاكر مفتوحة', '0'], ['ضمن SLA', '100%'], ['متوسط أول رد', '—'], ['دخول نيابي نشط', '0']];
const IMP_RULES = [
  'مدة 30 دقيقة ثم تنتهي تلقائياً.',
  'شريط أصفر ظاهر طوال الجلسة.',
  'يُشعَر مدير حساب العميل بالبريد.',
  'لا تُرى بيانات البطاقات، ولا يُعتمد دفع أو إلغاء.',
  '«تعديل محدود» يحتاج موافقة مشرف ثانٍ.',
];

const CARD = { background: '#FFFFFF', border: '1px solid #E6E4DE', borderRadius: 16 } as const;

export default function AdminSupportPage() {
  return (
    <>
      <Topbar section="إعدادات المنصة" page="تذاكر الدعم" resolveHref={hrefFor} />
      <main style={{ padding: '28px 32px', display: 'flex', flexDirection: 'column', gap: 22 }}>
        <div>
          <h1 style={{ margin: 0, fontFamily: "'Readex Pro', sans-serif", fontSize: 28, fontWeight: 600 }}>تذاكر الدعم</h1>
          <p style={{ margin: '6px 0 0', color: '#5A6670', fontSize: 14 }}>قناة واحدة لكل البوابات والتطبيق، مع SLA وعرض بصلاحية العميل عند الحاجة.</p>
        </div>

        <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap' }}>
          {KPIS.map(([t, v]) => (
            <div key={t} style={{ ...CARD, padding: '16px 18px', flex: '1 1 160px' }}>
              <div style={{ fontFamily: "'Readex Pro', sans-serif", fontSize: 24, fontWeight: 700 }}>{v}</div>
              <div style={{ fontSize: 13, color: '#5A6670', marginTop: 2 }}>{t}</div>
            </div>
          ))}
        </div>

        <section style={{ ...CARD, padding: 0, overflow: 'hidden' }}>
          <div style={{ padding: '16px 20px', borderBottom: '1px solid #EEECE6', fontWeight: 700, fontSize: 15 }}>التذاكر</div>
          <div style={{ padding: '26px 20px', textAlign: 'center', color: '#6A747C', fontSize: 14 }}>لا تذاكر مفتوحة حالياً.</div>
        </section>

        <section style={{ ...CARD, padding: 20, display: 'flex', flexDirection: 'column', gap: 12, borderInlineStart: '3px solid #F2B33D' }}>
          <b style={{ fontSize: 15 }}>الدخول النيابي — مقيّد ومُسجّل</b>
          <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 13, color: '#5A6670' }}>
            <span>السبب (إلزامي، يظهر للعميل)</span>
            <input placeholder="مثال: متابعة تذكرة SP26… بطلب العميل" style={{ height: 44, borderRadius: 10, border: '1px solid #CFCBC0', padding: '0 12px', fontFamily: 'inherit', fontSize: 14, maxWidth: 520 }} />
          </label>
          <ul style={{ margin: 0, paddingInlineStart: 18, display: 'flex', flexDirection: 'column', gap: 4, fontSize: 12.5, color: '#6A747C', lineHeight: 1.7 }}>
            {IMP_RULES.map((r) => <li key={r}>{r}</li>)}
          </ul>
          <button style={{ height: 44, padding: '0 20px', borderRadius: 10, border: 0, background: '#0E1B24', color: '#FFFFFF', fontFamily: 'inherit', fontWeight: 700, fontSize: 14, cursor: 'pointer', alignSelf: 'flex-start' }}>بدء جلسة دخول نيابي</button>
        </section>
      </main>
    </>
  );
}
