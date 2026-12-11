const FAQ: [string, string][] = [
  ['كيف أطلب خدمة نقل؟', 'أنشئ حساباً، سجّل مركبتك، ثم اطلب نقلاً متعدد المحطات — تصلك عروض المزوّدين المعتمدين وتختار الأنسب. يُحجز المبلغ لدى كراج حتى تأكيد التسليم.'],
  ['هل الأسعار معلنة؟', 'لا. الأسعار تُحسب حسب المسافة والخدمة وتظهر لك كعرض قبل التأكيد. للشركات والمزوّدين: اطلب عرض سعر مخصّصاً.'],
  ['كيف أنضمّ كمزوّد خدمة؟', 'سجّل منشأتك وارفع المستندات المطلوبة (السجل التجاري، العنوان الوطني، وغيرها). بعد التحقق تُفعّل الوحدات التي تحتاجها: نقل، تخزين، مزادات، نقل ملكية.'],
  ['ما ضمان حقوقي عند وجود ضرر؟', 'يمكنك فتح مطالبة خلال 48 ساعة من التسليم. يُحجز مبلغ المطالبة من مستحقات المزوّد حتى صدور قرار المنصة، مع حق الاستئناف.'],
  ['كيف تتم الفوترة للشركات؟', 'حساب آجل بكشف شهري ومراكز تكلفة وسلسلة اعتماد، أو دفع لكل طلب. الفواتير ضريبية متوافقة مع هيئة الزكاة والضريبة والدخل.'],
];
const CONTACT: [string, string][] = [['الهاتف', '920000000'], ['البريد', 'help@caraj.sa'], ['أوقات العمل', 'أحد–خميس · 8 ص – 10 م']];
const inp = { height: 46, borderRadius: 10, border: '1px solid #CFCBC0', padding: '0 12px', fontFamily: 'inherit', fontSize: 14, width: '100%', boxSizing: 'border-box' as const };

export default function MarketingHelpPage() {
  return (
    <div dir="rtl" style={{ fontFamily: "'IBM Plex Sans Arabic', sans-serif", color: '#0E1B24', background: '#F4F3EF', minHeight: '100vh' }}>
      <header style={{ height: 68, background: '#FFFFFF', borderBottom: '1px solid #E6E4DE', display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 32px' }}>
        <a href="/" style={{ display: 'flex', alignItems: 'center', gap: 10, textDecoration: 'none', color: '#0E1B24' }}>
          <span style={{ width: 36, height: 36, borderRadius: 11, background: '#0F5C4D', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#F2B33D" strokeWidth={2.2} aria-hidden="true"><circle cx="12" cy="12" r="8" /><circle cx="12" cy="12" r="2.5" fill="#F2B33D" /></svg></span>
          <b style={{ fontFamily: "'Readex Pro', sans-serif", fontSize: 22 }}>كراج</b>
        </a>
        <nav style={{ display: 'flex', gap: 18, alignItems: 'center', fontSize: 14 }}>
          <a href="/pricing" style={{ color: '#34424C', textDecoration: 'none' }}>اطلب عرض سعر</a>
          <a href="/login" style={{ color: '#34424C', textDecoration: 'none' }}>تسجيل الدخول</a>
          <a href="/register" style={{ background: '#0F5C4D', color: '#FFFFFF', padding: '9px 16px', borderRadius: 10, textDecoration: 'none', fontWeight: 600 }}>إنشاء حساب</a>
        </nav>
      </header>

      <main style={{ maxWidth: 920, margin: '0 auto', padding: '40px 24px 80px', display: 'flex', flexDirection: 'column', gap: 28 }}>
        <div style={{ textAlign: 'center' }}>
          <h1 style={{ margin: 0, fontFamily: "'Readex Pro', sans-serif", fontSize: 34, fontWeight: 600 }}>كيف نساعدك؟</h1>
          <input placeholder="ابحث في الأسئلة الشائعة" style={{ ...inp, maxWidth: 520, marginTop: 18, height: 52 }} />
        </div>

        <section style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {FAQ.map(([q, a]) => (
            <details key={q} style={{ background: '#FFFFFF', border: '1px solid #E6E4DE', borderRadius: 14, padding: '14px 18px' }}>
              <summary style={{ cursor: 'pointer', fontWeight: 600, fontSize: 15, listStyle: 'none' }}>{q}</summary>
              <p style={{ margin: '10px 0 0', color: '#5A6670', fontSize: 14, lineHeight: 1.8 }}>{a}</p>
            </details>
          ))}
        </section>

        <section style={{ background: '#FFFFFF', border: '1px solid #E6E4DE', borderRadius: 16, padding: 24, display: 'flex', gap: 24, flexWrap: 'wrap' }}>
          <div style={{ flex: '1 1 240px', display: 'flex', flexDirection: 'column', gap: 12 }}>
            <b style={{ fontSize: 18, fontFamily: "'Readex Pro', sans-serif" }}>تواصل معنا</b>
            {CONTACT.map(([t, v]) => (
              <div key={t} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14, borderBottom: '1px solid #F0ECE3', paddingBottom: 8 }}><span style={{ color: '#6A747C' }}>{t}</span><span dir={t === 'الهاتف' || t === 'البريد' ? 'ltr' : 'rtl'} style={{ fontWeight: 600 }}>{v}</span></div>
            ))}
            <p style={{ margin: 0, fontSize: 12.5, color: '#6A747C', lineHeight: 1.7 }}>لديك حساب؟ <a href="/login" style={{ color: '#0F5C4D' }}>سجّل الدخول</a> لفتح تذكرة مرتبطة بطلبك، فهي أسرع.</p>
          </div>
          <form style={{ flex: '1 1 300px', display: 'flex', flexDirection: 'column', gap: 10 }}>
            <input placeholder="الاسم" style={inp} />
            <input placeholder="الجوال أو البريد" style={inp} dir="ltr" />
            <select style={{ ...inp, appearance: 'auto' }} defaultValue=""><option value="" disabled>نوع الاستفسار</option><option>أرغب بالانضمام كمزوّد</option><option>حساب شركة</option><option>استفسار عن طلب</option><option>أخرى</option></select>
            <textarea rows={3} placeholder="لدينا 6 سطحات في جدة ونرغب بالانضمام." style={{ ...inp, height: 'auto', padding: 12, resize: 'vertical' }} />
            <button type="button" style={{ height: 48, borderRadius: 12, border: 0, background: '#0F5C4D', color: '#FFFFFF', fontFamily: 'inherit', fontWeight: 700, fontSize: 15, cursor: 'pointer' }}>إرسال</button>
          </form>
        </section>
      </main>

      <footer style={{ borderTop: '1px solid #E6E4DE', padding: '20px 32px', textAlign: 'center', fontSize: 12.5, color: '#6A747C' }}>
        كراج · <a href="/legal" style={{ color: '#0F5C4D' }}>الشروط والسياسات</a> · <a href="/pricing" style={{ color: '#0F5C4D' }}>اطلب عرض سعر</a>
      </footer>
    </div>
  );
}
