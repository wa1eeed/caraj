'use client';
import { useState } from 'react';

const GUIDES: [string, string][] = [
  ['اعتماد الطلبات', 'كيف تمرّ الطلبات في سلسلة الاعتماد قبل الإرسال.'],
  ['الحد الائتماني', 'كيف يُحتسب الحد، والكشف الشهري، والسداد المبكر.'],
  ['المطالبات', 'فتح مطالبة خلال 48 ساعة من التسليم ومتابعة قرارها.'],
  ['مراكز التكلفة', 'توزيع مصاريف الطلبات على فروعك وميزانياتها.'],
];
const CATS = ['طلب نقل أو تخزين', 'الفواتير والسداد', 'المزادات', 'الحساب والفريق', 'مشكلة تقنية'];

const CARD = { background: '#FFFFFF', border: '1px solid #E6E4DE', borderRadius: 16, padding: 20 } as const;
const inp = { height: 44, borderRadius: 10, border: '1px solid #CFCBC0', padding: '0 12px', fontFamily: 'inherit', fontSize: 14, width: '100%', boxSizing: 'border-box' as const };

export function SupportCenterBoard() {
  const [cat, setCat] = useState(0);
  const [sent, setSent] = useState(false);

  return (
    <main style={{ padding: '28px 32px', display: 'flex', flexDirection: 'column', gap: 20, maxWidth: 1000 }}>
      <div>
        <h1 style={{ margin: 0, fontFamily: "'Readex Pro', sans-serif", fontSize: 28, fontWeight: 600 }}>مركز المساعدة</h1>
        <p style={{ margin: '6px 0 0', color: '#5A6670', fontSize: 14 }}>أدلة قصيرة لكل مسار، وتذاكر يتابعها فريقك.</p>
      </div>

      <input placeholder="ابحث في المساعدة: اعتماد الطلبات، الحد الائتماني، المطالبات…" style={{ ...inp, height: 50 }} />

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(220px,1fr))', gap: 12 }}>
        {GUIDES.map(([t, d]) => (
          <div key={t} style={{ ...CARD, padding: 16 }}><b style={{ fontSize: 14.5 }}>{t}</b><p style={{ margin: '6px 0 0', fontSize: 12.5, color: '#6A747C', lineHeight: 1.6 }}>{d}</p></div>
        ))}
      </div>

      <section style={{ ...CARD, padding: 0, overflow: 'hidden' }}>
        <div style={{ padding: '16px 20px', borderBottom: '1px solid #EEECE6' }}><b style={{ fontSize: 15 }}>تذاكرنا</b><span style={{ fontSize: 12.5, color: '#6A747C', marginInlineStart: 10 }}>يراها كل من في الفريق بصلاحية «الدعم»</span></div>
        <div style={{ padding: '26px 20px', textAlign: 'center', color: '#6A747C', fontSize: 14 }}>لا تذاكر مفتوحة حالياً.</div>
      </section>

      <section style={{ ...CARD, display: 'flex', flexDirection: 'column', gap: 14 }}>
        <b style={{ fontSize: 16 }}>تذكرة جديدة</b>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <span style={{ fontSize: 13, color: '#5A6670' }}>التصنيف</span>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {CATS.map((c, i) => (
              <button key={c} onClick={() => setCat(i)} style={{ height: 36, padding: '0 14px', borderRadius: 999, fontFamily: 'inherit', fontSize: 13, fontWeight: 600, cursor: 'pointer', background: cat === i ? '#0E1B24' : '#FFFFFF', color: cat === i ? '#FFFFFF' : '#34424C', border: cat === i ? '1px solid #0E1B24' : '1px solid #CFCBC0' }}>{c}</button>
            ))}
          </div>
        </div>
        <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 13, color: '#5A6670' }}><span>الطلب أو الفاتورة (اختياري)</span><input placeholder="TR26… / IN26…" style={inp} dir="ltr" /></label>
        <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 13, color: '#5A6670' }}><span>الموضوع</span><input style={inp} /></label>
        <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 13, color: '#5A6670' }}><span>التفاصيل</span><textarea rows={4} placeholder="فاتورة IN26AC31 مدفوعة ولا تظهر في كشف نوفمبر." style={{ ...inp, height: 'auto', padding: 12, resize: 'vertical' }} /></label>
        <label style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 13.5 }}><input type="checkbox" style={{ width: 18, height: 18 }} />أسمح لفريق كراج بعرض حسابنا (قراءة فقط) لحل هذه التذكرة</label>
        <button onClick={() => setSent(true)} style={{ height: 46, borderRadius: 12, border: 0, fontFamily: 'inherit', fontWeight: 700, fontSize: 14.5, cursor: 'pointer', background: sent ? '#E3EFEA' : '#0F5C4D', color: sent ? '#0B4539' : '#FFFFFF', alignSelf: 'flex-start', padding: '0 24px' }}>{sent ? '✓ أُرسلت التذكرة SP26…' : 'إرسال التذكرة'}</button>
        <p style={{ margin: 0, fontSize: 12, color: '#6A747C', lineHeight: 1.7 }}>أول رد خلال ساعتين في أوقات العمل (أحد–خميس 8 ص – 10 م). الطلبات الجارية لها أولوية.</p>
      </section>
    </main>
  );
}
