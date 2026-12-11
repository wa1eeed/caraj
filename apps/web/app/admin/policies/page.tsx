import { Topbar } from '@caraj/ui';
import { hrefFor } from '@/lib/routes';

// Cancellation policy (shown to the customer at checkout). Matches docs/03 + the design.
const CANCEL: [string, string, string, string][] = [
  ['نقل', 'قبل إسناد سائق', '—', 'كامل'],
  ['نقل', 'بعد الإسناد وقبل التحرك', '25 ر.س للناقل', 'المبلغ ناقص الرسوم'],
  ['نقل', 'بعد وصول السائق للاستلام', '75 ر.س للناقل', 'المبلغ ناقص الرسوم'],
  ['تخزين', 'قبل تاريخ الدخول بـ 24 ساعة', '—', 'كامل'],
  ['تخزين', 'خروج قبل نهاية الباقة الشهرية', '—', 'الأيام المتبقية ناقص 15%'],
  ['مزاد', 'سحب السيارة بعد بدء المزاد', 'يُصادر رسم الإدراج', '—'],
  ['مزاد', 'الفائز لم يسدد خلال 48 ساعة', 'يُصادر العربون', '—'],
];
const EVENTS: [string, string, boolean[]][] = [
  ['تأكيد الطلب', 'العميل', [true, false, true, true]],
  ['إسناد السائق', 'العميل', [true, false, true, false]],
  ['رمز التسليم (OTP)', 'العميل', [true, false, true, false]],
  ['صدور الفاتورة', 'العميل', [false, false, true, true]],
  ['قرار المطالبة', 'العميل', [true, false, true, true]],
  ['تذكير تجديد التخزين', 'العميل', [true, true, true, true]],
  ['رسوّ المزاد', 'الفائز', [true, false, true, true]],
];
const CH = ['رسالة نصية', 'واتساب', 'إشعار التطبيق', 'بريد'];

const CARD = { background: '#FFFFFF', border: '1px solid #E6E4DE', borderRadius: 16 } as const;
const TH = { textAlign: 'right' as const, fontSize: 13, color: '#5A6670', fontWeight: 600, padding: '12px 16px', borderBottom: '1px solid #E6E4DE', whiteSpace: 'nowrap' as const };
const TD = { padding: '12px 16px', borderBottom: '1px solid #EEECE6', fontSize: 14 } as const;
const TC = { ...TD, textAlign: 'center' as const };

export default function AdminPoliciesPage() {
  return (
    <>
      <Topbar section="إعدادات المنصة" page="السياسات والإشعارات والأدوار" resolveHref={hrefFor} />
      <main style={{ padding: '28px 32px', display: 'flex', flexDirection: 'column', gap: 22 }}>
        <div>
          <h1 style={{ margin: 0, fontFamily: "'Readex Pro', sans-serif", fontSize: 28, fontWeight: 600 }}>السياسات والإشعارات والأدوار</h1>
          <p style={{ margin: '6px 0 0', color: '#5A6670', fontSize: 14 }}>قواعد تطبّق على كل المستأجرين. أي تعديل يُسجَّل في سجل التدقيق ويسري على الطلبات الجديدة فقط.</p>
        </div>

        <section style={{ ...CARD, padding: 0, overflow: 'hidden' }}>
          <div style={{ padding: '16px 20px', borderBottom: '1px solid #EEECE6' }}><b style={{ fontSize: 15 }}>سياسة الإلغاء</b><p style={{ margin: '4px 0 0', fontSize: 12.5, color: '#6A747C' }}>تظهر للعميل في صفحة الدفع قبل التأكيد. رسوم الإلغاء تذهب للمزوّد تعويضاً عن الحجز.</p></div>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead><tr><th style={TH}>الخدمة</th><th style={TH}>متى يُلغى</th><th style={TH}>رسوم الإلغاء</th><th style={TH}>الاسترداد للعميل</th></tr></thead>
              <tbody>
                {CANCEL.map((r, i) => (
                  <tr key={i}><td style={{ ...TD, fontWeight: 600 }}>{r[0]}</td><td style={TD}>{r[1]}</td><td style={TD}>{r[2]}</td><td style={TD}>{r[3]}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section style={{ ...CARD, padding: 0, overflow: 'hidden' }}>
          <div style={{ padding: '16px 20px', borderBottom: '1px solid #EEECE6' }}><b style={{ fontSize: 15 }}>مصفوفة الإشعارات</b><p style={{ margin: '4px 0 0', fontSize: 12.5, color: '#6A747C' }}>القنوات المفعّلة لكل حدث. يمكن للمستخدم تعطيل غير الإلزامية من تفضيلاته.</p></div>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead><tr><th style={TH}>الحدث</th><th style={TH}>لمن</th>{CH.map((c) => <th key={c} style={{ ...TH, textAlign: 'center' }}>{c}</th>)}</tr></thead>
              <tbody>
                {EVENTS.map(([t, to, chans], i) => (
                  <tr key={i}><td style={{ ...TD, fontWeight: 600 }}>{t}</td><td style={{ ...TD, color: '#6A747C' }}>{to}</td>{chans.map((on, j) => <td key={j} style={TC}>{on ? <span style={{ color: '#0F5C4D', fontWeight: 700 }}>✓</span> : <span style={{ color: '#CFCBC0' }}>—</span>}</td>)}</tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </main>
    </>
  );
}
