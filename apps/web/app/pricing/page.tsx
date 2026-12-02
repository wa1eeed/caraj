'use client';

import { useState } from 'react';

const T = "'Readex Pro', sans-serif";
type Aud = 'prov' | 'co' | 'ind';
const AUD_API: Record<Aud, string> = { prov: 'provider', co: 'company', ind: 'individual' };
const WHO: Record<Aud, string> = { prov: 'مزوّد خدمة', co: 'شركة أو جهة', ind: 'فرد' };

const PLANS: { t: string; tag: string; d: string; lines: string[] }[] = [
  { t: 'أساسية', tag: 'للبداية', d: 'وحدة خدمة واحدة للمنشآت الصغيرة.', lines: ['وحدة واحدة (نقل أو تخزين)', 'حتى 5 سائقين', '3 مقاعد للفريق', 'رسائل وإشعارات أساسية'] },
  { t: 'احترافية', tag: 'الأكثر طلباً', d: 'كل الوحدات مع التتبّع والرحلات المتعددة.', lines: ['كل الوحدات (المزادات ونقل الملكية بترخيص)', 'حتى 20 سائقاً', '15 مقعداً', 'التتبّع المباشر والتقارير'] },
  { t: 'مؤسسات', tag: 'باتفاقية', d: 'حدود مفتوحة، API، ومدير حساب.', lines: ['حدود حسب الاتفاقية', 'الوصول عبر API', 'اتفاقية مستوى خدمة', 'تخصيص الهوية'] },
];
const CO = [['تسجيل مجاني', 'لا اشتراك على حساب الشركة، وتدفع قيمة الخدمات حسب العرض المتفق عليه.'], ['دفع آجل', 'حد ائتماني بعد التحقق، فاتورة ضريبية لكل طلب وكشف شهري.'], ['الفريق والاعتمادات', 'أدوار وسلاسل اعتماد ومراكز تكلفة للفروع.']];
const IND = [['تسعير لكل طلب', 'يحدد كل مزوّد سعره، وترى العرض كاملاً مع الضريبة قبل الدفع.'], ['قارن واختر', 'تظهر لك عروض أكثر من مزوّد مع التقييم ووقت التنفيذ.'], ['دفعك محفوظ', 'يُحتجز المبلغ ولا يُحرَّر للمزوّد إلا بعد التسليم برمز التحقق.']];
const FACTORS: Record<Aud, string[]> = {
  prov: ['عدد الوحدات المفعّلة', 'عدد السائقين والمواقع والمقاعد', 'حجم الطلبات الشهري المتوقع', 'الإضافات: التتبّع المباشر، API، الرسائل'],
  co: ['عدد المركبات والفروع', 'حجم الطلبات الشهري', 'مدة الدفع الآجل والحد الائتماني', 'التكامل مع أنظمتكم عبر API'],
  ind: ['المسافة ونوع المركبة', 'موعد الخدمة', 'الباقة ومدة التخزين', 'الإضافات التي تختارها'],
};
const SV: [string, string][] = [['t', 'نقل'], ['s', 'تخزين'], ['a', 'مزادات'], ['o', 'نقل ملكية']];
const STEPS = [['1', 'يراجع فريق المبيعات طلبك ويتصل بك خلال يوم عمل.'], ['2', 'يصلك عرض مكتوب بالبريد مع الخطة والإضافات وشروط الدفع.'], ['3', 'عند موافقتك يُفعَّل حسابك بالخطة المتفق عليها.']];

const card: React.CSSProperties = { background: '#FFFFFF', border: '1px solid #E6E4DE', borderRadius: 16, boxShadow: '0 1px 2px rgba(14,27,36,0.04)' };
const inp: React.CSSProperties = { height: 44, border: '1px solid #CFCBC0', borderRadius: 10, padding: '0 12px', fontFamily: 'inherit', fontSize: 14, background: '#FFFFFF', color: '#0E1B24', width: '100%', boxSizing: 'border-box' };
const lbl: React.CSSProperties = { display: 'flex', flexDirection: 'column', gap: 6, fontSize: 13, fontWeight: 600, color: '#34424C' };

export default function MarketingPricingPage() {
  const [a, setA] = useState<Aud>('prov');
  const [plan, setPlan] = useState(1);
  const [svc, setSvc] = useState<Record<string, boolean>>({ t: true, s: false, a: false, o: false });
  const [contactName, setContactName] = useState('');
  const [orgName, setOrgName] = useState('');
  const [phone, setPhone] = useState('');
  const [cities, setCities] = useState('');
  const [notes, setNotes] = useState('');
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const volLbl = a === 'prov' ? 'عدد السائقين أو المواقع' : a === 'co' ? 'عدد المركبات' : 'عدد السيارات';

  const send = async () => {
    setBusy(true); setErr(null);
    const services = Object.entries(svc).filter(([, v]) => v).map(([k]) => k);
    const body = {
      audience: AUD_API[a], contactName, orgName: orgName || undefined, phone, cities: cities || undefined, notes: notes || undefined,
      services, planInterest: a === 'prov' ? PLANS[plan].t : undefined, consentPrivacy: true,
    };
    try {
      const r = await fetch('/api/quote-requests', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
      const d = await r.json();
      if (r.ok) setSent(d.code);
      else setErr(d.error ?? 'تعذّر الإرسال');
    } finally {
      setBusy(false);
    }
  };

  const factors = FACTORS[a];
  const benefits = a === 'co' ? CO : IND;

  return (
    <div dir="rtl" style={{ fontFamily: "'IBM Plex Sans Arabic', sans-serif", color: '#0E1B24', background: '#F6F5F1', width: '100%', minHeight: '100vh' }}>
      <header style={{ maxWidth: 1280, margin: '0 auto', padding: '20px 32px', display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 16 }}>
        <a href="/" style={{ display: 'flex', alignItems: 'center', gap: 10, textDecoration: 'none', color: '#0E1B24' }}>
          <div style={{ width: 40, height: 40, borderRadius: 12, background: '#0F5C4D', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#F2B33D" strokeWidth={2.2} aria-hidden="true"><circle cx="12" cy="12" r="8" /><circle cx="12" cy="12" r="2.5" fill="#F2B33D" /></svg>
          </div>
          <span style={{ fontFamily: T, fontWeight: 700, fontSize: 24 }}>كراج</span>
        </a>
        <nav aria-label="القائمة الرئيسية" style={{ display: 'flex', flexWrap: 'wrap', gap: 24 }}>
          <a href="/" style={{ color: '#34424C', textDecoration: 'none' }}>الخدمات</a>
          <a href="/pricing" style={{ color: '#0F5C4D', fontWeight: 700, textDecoration: 'none' }}>اطلب عرض سعر</a>
          <a href="/help" style={{ color: '#34424C', textDecoration: 'none' }}>المساعدة</a>
        </nav>
        <div style={{ display: 'flex', gap: 10 }}>
          <a href="/login" style={{ ...inp, width: 'auto', display: 'inline-flex', alignItems: 'center', background: 'transparent', color: '#0E1B24', border: '1px solid #CFCBC0', fontWeight: 600, textDecoration: 'none' }}>تسجيل الدخول</a>
          <a href="/register" style={{ ...inp, width: 'auto', display: 'inline-flex', alignItems: 'center', background: '#0E1B24', color: '#FFFFFF', border: 0, fontWeight: 600, textDecoration: 'none' }}>إنشاء حساب</a>
        </div>
      </header>

      <div style={{ maxWidth: 1280, margin: '0 auto', padding: '24px 32px 64px', display: 'flex', flexDirection: 'column', gap: 28 }}>
        <div style={{ textAlign: 'center', display: 'flex', flexDirection: 'column', gap: 10, alignItems: 'center' }}>
          <h1 style={{ margin: 0, fontFamily: T, fontSize: 40, fontWeight: 600 }}>عرض سعر يناسب حجم عملك</h1>
          <p style={{ margin: 0, color: '#5A6670', fontSize: 17 }}>لا أسعار ثابتة. أخبرنا بخدماتك وحجم عملك، ويصلك عرض مكتوب خلال يوم عمل.</p>
          <div role="tablist" style={{ display: 'flex', gap: 4, background: '#FFFFFF', border: '1px solid #E6E4DE', borderRadius: 12, padding: 4, marginTop: 8 }}>
            {([['prov', 'المزوّدون'], ['co', 'الشركات'], ['ind', 'الأفراد']] as [Aud, string][]).map(([k, t]) => (
              <button key={k} role="tab" aria-selected={a === k} onClick={() => { setA(k); setSent(null); }} style={{ height: 42, padding: '0 20px', borderRadius: 9, border: 0, fontFamily: 'inherit', fontSize: 15, fontWeight: 600, cursor: 'pointer', ...(a === k ? { background: '#0E1B24', color: '#FFFFFF' } : { background: 'transparent', color: '#34424C' }) }}>{t}</button>
            ))}
          </div>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 24, alignItems: 'flex-start' }}>
          <div style={{ flex: '999 1 640px', minWidth: 0, display: 'flex', flexDirection: 'column', gap: 18 }}>
            {a === 'prov' ? (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(240px,1fr))', gap: 14 }}>
                {PLANS.map((p, i) => {
                  const hi = plan === i;
                  return (
                    <section key={p.t} style={{ borderRadius: 20, padding: 22, display: 'flex', flexDirection: 'column', gap: 10, ...(hi ? { background: '#0B1620', color: '#FFFFFF' } : { background: '#FFFFFF', border: '1px solid #E6E4DE' }) }}>
                      <span style={{ alignSelf: 'flex-start', fontSize: 12, fontWeight: 700, borderRadius: 999, padding: '4px 10px', ...(hi ? { background: '#F2B33D', color: '#0B1620' } : { background: '#F0EEE8', color: '#34424C' }) }}>{p.tag}</span>
                      <h2 style={{ margin: 0, fontFamily: T, fontSize: 22 }}>{p.t}</h2>
                      <span style={{ fontSize: 14, lineHeight: 1.7, color: hi ? '#C9D3DA' : '#5A6670' }}>{p.d}</span>
                      {p.lines.map((l) => <span key={l} style={{ fontSize: 14 }}>✓ {l}</span>)}
                      <button onClick={() => setPlan(i)} style={{ marginTop: 'auto', height: 46, borderRadius: 12, border: 0, fontFamily: 'inherit', fontWeight: 700, cursor: 'pointer', ...(hi ? { background: '#F2B33D', color: '#0B1620' } : { background: '#0E1B24', color: '#FFFFFF' }) }}>{hi ? '✓ ضمن طلب العرض' : 'اطلب عرض سعر'}</button>
                    </section>
                  );
                })}
              </div>
            ) : (
              <>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(240px,1fr))', gap: 14 }}>
                  {benefits.map(([t, d]) => (
                    <section key={t} style={{ ...card, padding: 22, display: 'flex', flexDirection: 'column', gap: 8 }}><b style={{ fontSize: 17 }}>{t}</b><span style={{ color: '#5A6670', lineHeight: 1.7 }}>{d}</span></section>
                  ))}
                </div>
                {a === 'ind' ? <a href="/home" style={{ ...inp, width: 'auto', alignSelf: 'flex-start', display: 'inline-flex', alignItems: 'center', background: '#0E1B24', color: '#FFFFFF', border: 0, fontWeight: 600, textDecoration: 'none' }}>حمّل التطبيق واطلب خدمتك</a> : null}
              </>
            )}
            <section style={{ ...card, padding: 22, display: 'flex', flexDirection: 'column', gap: 12 }}>
              <h2 style={{ margin: 0, fontSize: 17 }}>{a === 'ind' ? 'ما الذي يحدد سعر طلبك' : 'ما الذي يحدد عرضك'}</h2>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(220px,1fr))', gap: 10 }}>
                {factors.map((f) => (
                  <div key={f} style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}><span style={{ width: 8, height: 8, borderRadius: '50%', background: '#0F5C4D', marginTop: 8, flexShrink: 0 }} /><span style={{ fontSize: 14.5, lineHeight: 1.7, color: '#34424C' }}>{f}</span></div>
                ))}
              </div>
            </section>
          </div>

          <aside style={{ ...card, flex: '1 1 360px', minWidth: 0, padding: 22, display: 'flex', flexDirection: 'column', gap: 12 }}>
            {!sent ? (
              <>
                <h2 style={{ margin: 0, fontSize: 17 }}>اطلب عرض سعر</h2>
                <label style={lbl}>أنا<input style={{ ...inp, background: '#FAFAF8' }} value={WHO[a]} readOnly /></label>
                <label style={lbl}>الاسم<input style={inp} value={contactName} onChange={(e) => setContactName(e.target.value)} /></label>
                <label style={lbl}>المنشأة والسجل التجاري<input style={inp} value={orgName} onChange={(e) => setOrgName(e.target.value)} /></label>
                <label style={lbl}>الجوال<input style={inp} dir="ltr" value={phone} onChange={(e) => setPhone(e.target.value)} /></label>
                <span style={lbl}>الخدمات</span>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  {SV.map(([k, t]) => (
                    <button key={k} onClick={() => setSvc({ ...svc, [k]: !svc[k] })} aria-pressed={!!svc[k]} style={{ height: 36, padding: '0 12px', borderRadius: 999, fontFamily: 'inherit', fontSize: 13, fontWeight: 600, cursor: 'pointer', ...(svc[k] ? { background: '#0F5C4D', color: '#FFFFFF', border: 0 } : { background: '#FFFFFF', color: '#34424C', border: '1px solid #DAD7CE' }) }}>{t}</button>
                  ))}
                </div>
                <label style={lbl}>{volLbl}<input style={inp} value={cities} onChange={(e) => setCities(e.target.value)} placeholder="المدن أو الحجم" /></label>
                <label style={lbl}>ملاحظات<textarea style={{ ...inp, height: 70, paddingTop: 10 }} value={notes} onChange={(e) => setNotes(e.target.value)} /></label>
                {err ? <span style={{ fontSize: 12.5, color: '#912018', fontWeight: 600 }}>{err}</span> : null}
                <button onClick={send} disabled={busy || !contactName || !phone} style={{ height: 48, borderRadius: 10, border: 0, background: '#0E1B24', color: '#FFFFFF', fontFamily: 'inherit', fontWeight: 700, cursor: busy ? 'default' : 'pointer', opacity: !contactName || !phone ? 0.6 : 1 }}>{busy ? '…' : 'إرسال طلب العرض'}</button>
                <span style={{ color: '#5A6670', fontSize: 12.5, lineHeight: 1.7 }}>بالإرسال توافق على <a href="/legal" style={{ color: '#0F5C4D' }}>سياسة الخصوصية</a>. لا التزام عليك حتى توقّع العرض.</span>
              </>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10, alignItems: 'flex-start' }}>
                <span style={{ width: 56, height: 56, borderRadius: '50%', background: '#E3EFEA', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#0F5C4D" strokeWidth={2.4} aria-hidden="true"><path d="M5 12l4 4 10-10" /></svg>
                </span>
                <h2 style={{ margin: 0, fontSize: 17 }}>وصل طلبك · <span dir="ltr" style={{ fontFamily: T }}>{sent}</span></h2>
                {STEPS.map(([n, t]) => <div key={n} style={{ display: 'flex', gap: 10 }}><b style={{ color: '#0F5C4D' }}>{n}</b><span style={{ fontSize: 14, lineHeight: 1.7, color: '#34424C' }}>{t}</span></div>)}
                <button onClick={() => setSent(null)} style={{ height: 42, padding: '0 14px', borderRadius: 10, border: '1px solid #DAD7CE', background: '#FFFFFF', fontFamily: 'inherit', fontWeight: 600, cursor: 'pointer' }}>طلب آخر</button>
              </div>
            )}
          </aside>
        </div>
      </div>

      <footer style={{ borderTop: '1px solid #E3E1DA', background: '#FFFFFF' }}>
        <div style={{ maxWidth: 1280, margin: '0 auto', padding: 32, display: 'flex', flexWrap: 'wrap', gap: 20, justifyContent: 'space-between', color: '#4A5761', fontSize: 14 }}>
          <span style={{ fontFamily: T, fontWeight: 700, color: '#0E1B24', fontSize: 20 }}>كراج</span>
          <div style={{ display: 'flex', gap: 20, flexWrap: 'wrap' }}><a href="/legal" style={{ color: '#4A5761' }}>الشروط والسياسات</a><a href="/pricing" style={{ color: '#4A5761' }}>اطلب عرض سعر</a><a href="/help" style={{ color: '#4A5761' }}>المساعدة وتواصل معنا</a></div>
        </div>
      </footer>
    </div>
  );
}
