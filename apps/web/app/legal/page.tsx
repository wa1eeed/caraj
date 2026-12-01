'use client';
import { useState } from 'react';

const T = "'Readex Pro', sans-serif";

const DOCS: Record<string, [string, [string, string][]]> = {
  terms: [
    'شروط الاستخدام',
    [
      ['1. الأطراف والدور', 'كراج منصة وسيطة تربط العملاء بمزوّدي خدمات النقل والتخزين والمزادات ونقل الملكية المرخّصين. المزوّد هو مقدّم الخدمة والمسؤول عن تنفيذها.'],
      ['2. الحساب والتحقق', 'يُتحقق من الأفراد برقم الجوال ومن الشركات والمزوّدين عبر السجل التجاري (واثق). أنت مسؤول عن سرية رمز الدخول وعن تصرفات فريقك حسب الصلاحيات التي تمنحها.'],
      ['3. الدفع والضمان', 'يُحتجز مبلغ الطلب لدى مزوّد دفع مرخّص، ولا يُحرَّر للمزوّد إلا بعد التسليم برمز التحقق والتوقيع. رسوم المنصة وضريبة القيمة المضافة تظهر قبل التأكيد.'],
      ['4. التسليم ورمز الاستلام', 'لا تعطِ رمز التسليم إلا بعد معاينة السيارة. إعطاء الرمز إقرار بالاستلام بالحالة الموثّقة في الصور.'],
      ['5. المطالبات', 'تُفتح خلال 48 ساعة من التسليم، ويُحجز المبلغ المطلوب من مستحقات المزوّد حتى القرار. يحق للطرفين الاعتراض خلال 7 أيام، ويراجع الاعتراض مراجع ثانٍ وقراره نهائي داخل المنصة دون الإخلال بحق اللجوء للجهات المختصة.'],
      ['6. القانون الحاكم', 'تخضع هذه الشروط لأنظمة المملكة العربية السعودية، وتختص محاكم الرياض بأي نزاع.'],
    ],
  ],
  privacy: [
    'سياسة الخصوصية',
    [
      ['البيانات التي نجمعها', 'الاسم والجوال والهوية عند الحاجة، بيانات السيارات واللوحات، العناوين، صور الاستلام والتسليم، وموقع السائق أثناء المهمة فقط.'],
      ['لماذا نستخدمها', 'تنفيذ الطلبات، التحقق ومنع الاحتيال، الفوترة الإلكترونية لدى هيئة الزكاة، ودعمك. لا نبيع بياناتك.'],
      ['مع من نشاركها', 'المزوّد المنفذ لطلبك بالقدر اللازم، مزوّد الدفع، مزوّدو الرسائل والبريد (Authentica وResend)، والجهات الحكومية عند الإلزام النظامي.'],
      ['أين تُحفظ', 'داخل المملكة، وفق نظام حماية البيانات الشخصية ولوائحه. لكل مستأجر عزل بيانات مستقل.'],
      ['حقوقك', 'الاطلاع، والتصحيح، وطلب الحذف، ونسخة من بياناتك، من «إعدادات الحساب» أو عبر الدعم، والرد خلال 30 يوماً. تُستثنى السجلات المالية التي يلزم النظام بحفظها.'],
    ],
  ],
  refund: [
    'الإلغاء والاسترداد',
    [
      ['قبل الإسناد لسائق', 'إلغاء مجاني واسترداد كامل.'],
      ['بعد الإسناد وقبل التحرك', 'رسوم 25 ر.س، ويُعاد الباقي.'],
      ['بعد تحرك السائق للاستلام', 'رسوم 75 ر.س تعويضاً للمزوّد، ويُعاد الباقي.'],
      ['التخزين', 'يُحتسب الشهر الجاري كاملاً للباقات، واليومي بالأيام الفعلية. التجديد التلقائي يمكن إيقافه قبل موعده.'],
      ['مدة الاسترداد', 'يُعاد للوسيلة الأصلية خلال 3–5 أيام عمل، أو فوراً إلى رصيد كراج إن اخترته.'],
    ],
  ],
  auction: [
    'شروط المزادات',
    [
      ['الأهلية والعربون', 'يلزم التحقق من الهوية ودفع عربون. حدّ المزايدة 50 ضعف العربون. عربون الشركات بضمان الحد الائتماني.'],
      ['المزايدة', 'المزايدة ملزمة ولا تُسحب. المزايدة في آخر دقيقتين تمدّد الوقت دقيقتين.'],
      ['بعد الفوز', 'عمولة المشتري 2.5% + ضريبة القيمة المضافة. السداد خلال 48 ساعة وإلا يُصادر العربون. للبائع 24 ساعة لقبول أعلى سعر إن لم يبلغ الحد الأدنى.'],
      ['نقل الملكية والتسليم', 'يُنقل التسجيل عبر مكتب نقل ملكية معتمد على المنصة، ثم تُسلَّم السيارة من مكانها أو تُنقل بطلب نقل.'],
      ['الحالة', 'تُباع السيارة بحالتها الموثّقة في تقرير الفحص المرفق بالإدراج.'],
    ],
  ],
};

export default function LegalPage() {
  const [doc, setDoc] = useState('terms');
  const [title, sections] = DOCS[doc];

  return (
    <div dir="rtl" style={{ fontFamily: "'IBM Plex Sans Arabic', sans-serif", color: '#0E1B24', background: '#F6F5F1', width: '100%', minHeight: '100vh' }}>
      <header style={{ maxWidth: 1280, margin: '0 auto', padding: '20px 32px', display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 16 }}>
        <a href="/" style={{ display: 'flex', alignItems: 'center', gap: 10, textDecoration: 'none', color: '#0E1B24' }}>
          <div style={{ width: 40, height: 40, borderRadius: 12, background: '#0F5C4D', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#F2B33D" strokeWidth={2.2} aria-hidden="true">
              <circle cx="12" cy="12" r="8" />
              <circle cx="12" cy="12" r="2.5" fill="#F2B33D" />
            </svg>
          </div>
          <span style={{ fontFamily: T, fontWeight: 700, fontSize: 24 }}>كراج</span>
        </a>
        <div style={{ display: 'flex', gap: 10 }}>
          <a href="/login" style={{ display: 'inline-flex', alignItems: 'center', minHeight: 46, padding: '0 20px', borderRadius: 12, fontWeight: 600, fontSize: 15, textDecoration: 'none', background: 'transparent', color: '#0E1B24', border: '1px solid #CFCBC0' }}>تسجيل الدخول</a>
          <a href="/register" style={{ display: 'inline-flex', alignItems: 'center', minHeight: 46, padding: '0 20px', borderRadius: 12, fontWeight: 600, fontSize: 15, textDecoration: 'none', background: '#0E1B24', color: '#FFFFFF' }}>إنشاء حساب</a>
        </div>
      </header>

      <div style={{ maxWidth: 1280, margin: '0 auto', padding: '24px 32px 64px', display: 'flex', flexDirection: 'column', gap: 28 }}>
        <div>
          <h1 style={{ margin: 0, fontFamily: T, fontSize: 36, fontWeight: 600 }}>الشروط والسياسات</h1>
          <p style={{ margin: '8px 0 0', color: '#5A6670' }}>الإصدار 1.0 · ساري من 1 يناير 2027 · نُبلغك بأي تعديل قبل 30 يوماً</p>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 28, alignItems: 'flex-start' }}>
          <nav aria-label="الوثائق" style={{ flex: '1 1 260px', display: 'flex', flexDirection: 'column', gap: 6, position: 'sticky', top: 20 }}>
            {Object.entries(DOCS).map(([k, [t]]) => {
              const on = k === doc;
              return (
                <button key={k} onClick={() => setDoc(k)} style={{ textAlign: 'right', height: 46, padding: '0 14px', borderRadius: 10, fontFamily: 'inherit', fontSize: 15, fontWeight: 600, cursor: 'pointer', border: 0, ...(on ? { background: '#0E1B24', color: '#FFFFFF' } : { background: 'transparent', color: '#34424C' }) }}>
                  {t}
                </button>
              );
            })}
            <div style={{ background: '#FFFFFF', border: '1px solid #E6E4DE', borderRadius: 16, padding: 14, marginTop: 8, fontSize: 13, lineHeight: 1.7, color: '#4A5761' }}>نص قانوني مبدئي لأغراض التصميم. يُراجع من مستشار نظامي قبل الإطلاق.</div>
          </nav>
          <article style={{ flex: '999 1 640px', minWidth: 0, background: '#FFFFFF', border: '1px solid #E6E4DE', borderRadius: 16, padding: '32px 36px', display: 'flex', flexDirection: 'column', gap: 22 }}>
            <h2 style={{ margin: 0, fontFamily: T, fontSize: 26, fontWeight: 600 }}>{title}</h2>
            {sections.map(([h, p]) => (
              <section key={h} style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <h3 style={{ margin: 0, fontSize: 17, fontWeight: 700 }}>{h}</h3>
                <p style={{ margin: 0, fontSize: 15, lineHeight: 1.9, color: '#34424C' }}>{p}</p>
              </section>
            ))}
          </article>
        </div>
      </div>
    </div>
  );
}
