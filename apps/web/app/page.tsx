'use client';
import { useState } from 'react';
import { Plate } from '@caraj/ui';

const T = "'Readex Pro', sans-serif";
const btn = (extra: React.CSSProperties = {}): React.CSSProperties => ({ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 8, minHeight: 48, padding: '0 22px', borderRadius: 12, fontWeight: 600, fontSize: 16, textDecoration: 'none', cursor: 'pointer', border: 0, fontFamily: 'inherit', ...extra });
const Check = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#0F5C4D" strokeWidth={2.4} aria-hidden="true">
    <path d="M5 12l4 4 10-10" />
  </svg>
);

const SERVICES = [
  { title: 'نقل المركبات', desc: 'ناقلون معتمدون بأسعار معلنة بين المدن، لوجهة واحدة أو لمسار متعدد الوجهات.', points: ['تحديد الاستلام والتسليم من الخريطة', 'الوجهة مستودع أو مركز تقدير أو ورشة', 'إثبات استلام وتسليم بالصور'] },
  { title: 'تخزين المركبات', desc: 'مستودعات تجرد المركبة عند الدخول وتمنحها موقعاً داخلياً وسجلاً زمنياً كاملاً.', points: ['جرد موثّق قبل الدخول', 'تسعير يومي أو شهري حسب نوع المركبة', 'خروج مؤقت للتقدير أو خروج نهائي'] },
  { title: 'المزادات', desc: 'اعرض مركباتك لدى مزوّدي مزادات معتمدين، من المستودع إلى البيع دون نقل إضافي.', points: ['إدراج المركبة من ملفها مباشرة', 'تقرير الحالة والصور مرفقة', 'متابعة المزايدات ونتيجة البيع'] },
  { title: 'نقل الملكية', desc: 'مزوّدون معتمدون يتولّون إجراءات نقل الملكية ويوثّقون كل خطوة.', points: ['رفع المستندات مرة واحدة', 'متابعة حالة الطلب لحظياً', 'إشعار عند اكتمال النقل'] },
];

export default function MainPage() {
  const [active, setActive] = useState(0);
  const cur = SERVICES[active];

  return (
    <div dir="rtl" style={{ fontFamily: "'IBM Plex Sans Arabic', sans-serif", color: '#0E1B24', background: '#F6F5F1', width: '100%', minHeight: '100vh' }}>
      {/* header */}
      <header style={{ maxWidth: 1280, margin: '0 auto', padding: '20px 32px', display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 16 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{ width: 40, height: 40, borderRadius: 12, background: '#0F5C4D', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#F2B33D" strokeWidth={2.2} aria-hidden="true">
              <circle cx="12" cy="12" r="8" />
              <circle cx="12" cy="12" r="2.5" fill="#F2B33D" />
            </svg>
          </div>
          <span style={{ fontFamily: T, fontWeight: 700, fontSize: 24 }}>كراج</span>
        </div>
        <nav aria-label="القائمة الرئيسية" style={{ display: 'flex', flexWrap: 'wrap', gap: 24 }}>
          {['الخدمات|#services', 'كيف تعمل|#how', 'للشركات|#business', 'للمزوّدين|#providers', 'التطبيق|#app', 'اطلب عرض سعر|/pricing', 'المساعدة|/help'].map((l) => {
            const [label, href] = l.split('|');
            return (
              <a key={label} href={href} style={{ color: '#24323C', textDecoration: 'none', fontSize: 15, fontWeight: 500, padding: '10px 4px' }}>
                {label}
              </a>
            );
          })}
        </nav>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <a href="/login" style={btn({ background: 'transparent', color: '#0E1B24', border: '1px solid #CFCBC0' })}>تسجيل الدخول</a>
          <a href="/c/new" style={btn({ background: '#0E1B24', color: '#FFFFFF' })}>اطلب خدمة</a>
        </div>
      </header>

      {/* hero */}
      <section style={{ maxWidth: 1280, margin: '0 auto', padding: '48px 32px 72px', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 520px), 1fr))', gap: 56, alignItems: 'center' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 28 }}>
          <span style={{ alignSelf: 'flex-start', background: '#E3EFEA', color: '#0B4539', fontSize: 14, fontWeight: 600, padding: '8px 14px', borderRadius: 999 }}>نقل · تخزين · مزادات · نقل ملكية</span>
          <h1 style={{ margin: 0, fontFamily: T, fontWeight: 700, fontSize: 60, lineHeight: 1.15, letterSpacing: '-0.5px' }}>
            كل ما تحتاجه مركبتك، في <span style={{ color: '#0F5C4D' }}>كراج</span> واحد.
          </h1>
          <p style={{ margin: 0, fontSize: 20, lineHeight: 1.8, color: '#4A5761', maxWidth: 560 }}>منصة سعودية تربط الشركات والأفراد بمزوّدين معتمدين لنقل المركبات وتخزينها وبيعها في المزادات ونقل ملكيتها، بأسعار معلنة مسبقاً وتتبّع لكل خطوة.</p>
          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
            <a href="/c/new" style={btn({ background: '#0F5C4D', color: '#FFFFFF', minHeight: 56, padding: '0 28px', fontSize: 17 })}>ابدأ طلبك الأول</a>
            <a href="/register" style={btn({ background: '#FFFFFF', color: '#0E1B24', border: '1px solid #CFCBC0', minHeight: 56, padding: '0 28px', fontSize: 17 })}>سجّل كمزوّد خدمة</a>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 20, color: '#4A5761', fontSize: 15 }}>
            {['أسعار المزوّدين ظاهرة قبل الطلب', 'رقم طلب فريد لكل عملية', 'فواتير شاملة الضريبة'].map((t) => (
              <span key={t} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Check />
                {t}
              </span>
            ))}
          </div>
        </div>

        {/* order tracking card */}
        <div style={{ position: 'relative', background: '#0E1B24', borderRadius: 28, padding: 28, color: '#FFFFFF', display: 'flex', flexDirection: 'column', gap: 20, boxShadow: '0 30px 60px -30px rgba(14,27,36,0.45)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <span style={{ fontSize: 13, color: '#A9B6BF' }}>رقم الطلب</span>
              <span dir="ltr" style={{ fontFamily: T, fontSize: 24, fontWeight: 600, letterSpacing: 2, textAlign: 'right' }}>TR26AK47</span>
            </div>
            <span style={{ background: '#F2B33D', color: '#0E1B24', fontWeight: 600, fontSize: 14, padding: '8px 14px', borderRadius: 999 }}>في الطريق</span>
          </div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/hero-camry.jpg" alt="تويوتا كامري 2024" style={{ display: 'block', width: '100%', height: 230, objectFit: 'cover', borderRadius: 18 }} />
          <div style={{ background: '#FFFFFF', color: '#0E1B24', borderRadius: 18, padding: 18, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <span style={{ fontWeight: 700, fontSize: 18 }}>تويوتا كامري 2024</span>
              <span style={{ color: '#5A6670', fontSize: 14 }}>سيدان · بنزين · أوتوماتيك</span>
              <span dir="ltr" style={{ color: '#5A6670', fontSize: 13, textAlign: 'right' }}>VIN 4T1B11HK5RU123456</span>
            </div>
            <Plate letters="ABJ" digits="1234" format="standard" width={160} />
          </div>
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            {[
              { dot: '#3FB68B', line: '#3FB68B', title: 'استلام · الرياض، حي السلي', sub: 'تم الاستلام 08:14 ص · 6 صور توثيق', last: false },
              { dot: '#F2B33D', line: '#3A4A55', title: 'مركز تقدير أضرار معتمد', sub: 'الوصول المتوقع 10:40 ص', ring: true, last: false },
              { dot: 'ring', line: null, title: 'العودة إلى المستودع · موقع B-12', sub: 'رحلة تقدير ذهاب وعودة', last: true },
            ].map((s, i) => (
              <div key={i} style={{ display: 'flex', gap: 14 }}>
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                  <span style={s.dot === 'ring' ? { width: 14, height: 14, borderRadius: '50%', border: '2px solid #5C6E7A', boxSizing: 'border-box' } : { width: 14, height: 14, borderRadius: '50%', background: s.dot, ...(s.ring ? { boxShadow: '0 0 0 5px rgba(242,179,61,0.25)' } : {}) }} />
                  {s.line ? <span style={{ width: 2, flex: 1, background: s.line, minHeight: 34 }} /> : null}
                </div>
                <div style={{ paddingBottom: s.last ? 0 : 16, display: 'flex', flexDirection: 'column', gap: 2 }}>
                  <span style={{ fontWeight: 600 }}>{s.title}</span>
                  <span style={{ color: '#A9B6BF', fontSize: 14 }}>{s.sub}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* services (interactive tabs) */}
      <section id="services" style={{ background: '#FFFFFF', borderTop: '1px solid #E3E1DA', borderBottom: '1px solid #E3E1DA' }}>
        <div style={{ maxWidth: 1280, margin: '0 auto', padding: '88px 32px', display: 'flex', flexDirection: 'column', gap: 40 }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12, maxWidth: 720 }}>
            <span style={{ color: '#0F5C4D', fontWeight: 600, fontSize: 15 }}>الخدمات</span>
            <h2 style={{ margin: 0, fontFamily: T, fontSize: 42, lineHeight: 1.25 }}>أربع خدمات، ملف واحد لمركبتك</h2>
            <p style={{ margin: 0, color: '#4A5761', fontSize: 18, lineHeight: 1.8 }}>تُسجَّل المركبة مرة واحدة، ثم تنتقل بين الخدمات دون إعادة إدخال بياناتها.</p>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 320px), 1fr))', gap: 28, alignItems: 'start' }}>
            <div role="tablist" aria-label="الخدمات" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {SERVICES.map((s, i) => {
                const on = i === active;
                return (
                  <button
                    key={s.title}
                    role="tab"
                    aria-selected={on}
                    onClick={() => setActive(i)}
                    style={{ display: 'flex', alignItems: 'center', gap: 12, width: '100%', textAlign: 'right', minHeight: 64, padding: '12px 16px', borderRadius: 14, fontFamily: 'inherit', fontSize: 17, fontWeight: 600, cursor: 'pointer', border: '1px solid transparent', ...(on ? { background: '#0E1B24', color: '#FFFFFF' } : { background: '#F6F5F1', color: '#0E1B24' }) }}
                  >
                    <span style={{ width: 40, height: 40, borderRadius: 10, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: T, ...(on ? { background: '#F2B33D', color: '#0E1B24' } : { background: '#FFFFFF', border: '1px solid #E3E1DA' }) }}>{String(i + 1).padStart(2, '0')}</span>
                    {s.title}
                  </button>
                );
              })}
            </div>
            <div role="tabpanel" style={{ gridColumn: 'span 2', minWidth: 0, background: '#F6F5F1', borderRadius: 24, padding: 40, display: 'flex', flexDirection: 'column', gap: 24, border: '1px solid #E3E1DA' }}>
              <h3 style={{ margin: 0, fontFamily: T, fontSize: 32 }}>{cur.title}</h3>
              <p style={{ margin: 0, fontSize: 19, lineHeight: 1.8, color: '#34424C', maxWidth: 640 }}>{cur.desc}</p>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 14 }}>
                {cur.points.map((p) => (
                  <div key={p} style={{ background: '#FFFFFF', borderRadius: 16, padding: 20, display: 'flex', flexDirection: 'column', gap: 12, border: '1px solid #E3E1DA' }}>
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#0F5C4D" strokeWidth={2.4} aria-hidden="true">
                      <path d="M5 12l4 4 10-10" />
                    </svg>
                    <span style={{ fontWeight: 600, fontSize: 16, lineHeight: 1.6 }}>{p}</span>
                  </div>
                ))}
              </div>
              <a href="/c/new" style={btn({ alignSelf: 'flex-start', background: '#0F5C4D', color: '#FFFFFF' })}>اطلب {cur.title}</a>
            </div>
          </div>
        </div>
      </section>

      {/* how it works */}
      <section id="how" style={{ maxWidth: 1280, margin: '0 auto', padding: '88px 32px', display: 'flex', flexDirection: 'column', gap: 40 }}>
        <h2 style={{ margin: 0, fontFamily: T, fontSize: 42 }}>كيف تعمل كراج</h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 20 }}>
          {[
            ['01', 'أضف مركبتك', 'البراند والطراز والفئة من قائمة موحّدة، مع رقم الهيكل واللوحة.'],
            ['02', 'اختر الخدمة والمزوّد', 'قارن الأسعار المعلنة من المزوّدين بين المدن أو حسب نوع المركبة.'],
            ['03', 'تابع التنفيذ', 'كل طلب برقم فريد وسجل زمني يوثّق كل حركة بالصور والوقت.'],
            ['04', 'استلم الفاتورة والتقرير', 'فاتورة إلكترونية واحدة لكل طلب، وتقارير جاهزة لفريقك المالي.'],
          ].map(([n, t, d]) => (
            <div key={n} style={{ display: 'flex', flexDirection: 'column', gap: 14, padding: 28, background: '#FFFFFF', borderRadius: 20, border: '1px solid #E3E1DA' }}>
              <span style={{ fontFamily: T, fontSize: 40, color: '#0F5C4D', fontWeight: 700 }}>{n}</span>
              <h3 style={{ margin: 0, fontSize: 20 }}>{t}</h3>
              <p style={{ margin: 0, color: '#4A5761', lineHeight: 1.8 }}>{d}</p>
            </div>
          ))}
        </div>
      </section>

      {/* business section */}
      <section id="business" style={{ maxWidth: 1280, margin: '0 auto', padding: '0 32px 88px', display: 'flex', flexDirection: 'column', gap: 40 }}>
        <h2 style={{ margin: 0, fontFamily: T, fontSize: 42 }}>مصمّمة لكل طرف في الرحلة</h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 320px), 1fr))', gap: 20 }}>
          <div style={{ background: '#FFFFFF', border: '1px solid #E3E1DA', borderRadius: 24, padding: 32, display: 'flex', flexDirection: 'column', gap: 16 }}>
            <h3 style={{ margin: 0, fontSize: 24, fontFamily: T }}>للشركات</h3>
            <p style={{ margin: 0, color: '#4A5761', lineHeight: 1.8 }}>شركات التأجير والتأمين والأساطيل والوكالات: لوحة لفريقك بصلاحيات محددة، وطلبات لعدة مركبات، وفواتير موحّدة.</p>
            <a href="/c/new" style={{ fontWeight: 600, marginTop: 'auto', color: '#0F5C4D' }}>افتح حساب شركة ←</a>
          </div>
          <div style={{ background: '#FFFFFF', border: '1px solid #E3E1DA', borderRadius: 24, padding: 32, display: 'flex', flexDirection: 'column', gap: 16 }}>
            <h3 style={{ margin: 0, fontSize: 24, fontFamily: T }}>للأفراد</h3>
            <p style={{ margin: 0, color: '#4A5761', lineHeight: 1.8 }}>اطلب نقل سيارتك أو تخزينها أو نقل ملكيتها من التطبيق، وتابعها حتى التسليم.</p>
            <a href="/signup" style={{ fontWeight: 600, marginTop: 'auto', color: '#0F5C4D' }}>حمّل التطبيق ←</a>
          </div>
          <div id="providers" style={{ background: '#0F5C4D', color: '#FFFFFF', borderRadius: 24, padding: 32, display: 'flex', flexDirection: 'column', gap: 16 }}>
            <h3 style={{ margin: 0, fontSize: 24, fontFamily: T }}>لمزوّدي الخدمة</h3>
            <p style={{ margin: 0, color: '#D7E8E1', lineHeight: 1.8 }}>ناقلون ومستودعات وشركات مزادات ونقل ملكية: سجّل منشأتك، اختر خدماتك، وتظهر وحداتها في حسابك فوراً.</p>
            <a href="/register" style={btn({ marginTop: 'auto', alignSelf: 'flex-start', background: '#F2B33D', color: '#0E1B24' })}>سجّل منشأتك</a>
          </div>
        </div>
      </section>

      {/* footer */}
      <footer style={{ borderTop: '1px solid #E3E1DA', background: '#FFFFFF' }}>
        <div style={{ maxWidth: 1280, margin: '0 auto', padding: '40px 32px', display: 'flex', flexWrap: 'wrap', gap: 24, justifyContent: 'space-between', color: '#4A5761', fontSize: 14 }}>
          <span style={{ fontFamily: T, fontWeight: 700, color: '#0E1B24', fontSize: 20 }}>كراج</span>
          <div style={{ display: 'flex', gap: 20, flexWrap: 'wrap' }}>
            <a href="/legal">الشروط والأحكام</a>
            <a href="/legal">سياسة الخصوصية</a>
            <a href="/pricing">اطلب عرض سعر</a>
            <a href="/help">تواصل معنا</a>
          </div>
          <span>السجل التجاري [رقم السجل] · الرقم الضريبي [الرقم] · صور السيارات: ويكيميديا كومنز بتراخيص CC</span>
        </div>
      </footer>
    </div>
  );
}
