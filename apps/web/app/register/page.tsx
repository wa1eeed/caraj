'use client';
import { useState } from 'react';

const T = "'Readex Pro', sans-serif";
const INP = { height: 48, border: '1px solid #CFCBC0', borderRadius: 10, padding: '0 12px', fontFamily: 'inherit', fontSize: 15, background: '#FFFFFF', color: '#0E1B24', width: '100%', boxSizing: 'border-box' } as const;
const LBL = { display: 'flex', flexDirection: 'column', gap: 8, fontSize: 13, fontWeight: 600, color: '#34424C' } as const;
const MODULES = [
  { key: 'transport', label: 'النقل' },
  { key: 'storage', label: 'التخزين' },
  { key: 'auction', label: 'المزادات' },
  { key: 'ownership', label: 'نقل الملكية' },
];
const FEES = [
  { key: 'per_order', label: 'عمولة لكل طلب' },
  { key: 'monthly', label: 'اشتراك شهري' },
  { key: 'both', label: 'كلاهما' },
];

export default function RegisterPage() {
  const [orgName, setOrgName] = useState('');
  const [legalName, setLegalName] = useState('');
  const [crNumber, setCrNumber] = useState('');
  const [modules, setModules] = useState<string[]>([]);
  const [feeModel, setFeeModel] = useState('per_order');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  function toggleMod(k: string) {
    setModules((m) => (m.includes(k) ? m.filter((x) => x !== k) : [...m, k]));
  }

  async function submit() {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch('/api/v1/onboarding/register', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ orgName, legalName: legalName || undefined, crNumber: crNumber || undefined, modules, feeModel }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? 'تعذّر التسجيل');
      window.location.href = `/register/status?id=${data.applicationId}`;
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div dir="rtl" style={{ fontFamily: "'IBM Plex Sans Arabic', sans-serif", color: '#0E1B24', background: '#F6F5F1', minHeight: '100vh' }}>
      <header style={{ maxWidth: 1280, margin: '0 auto', padding: '20px 32px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <a href="/" style={{ display: 'flex', alignItems: 'center', gap: 10, textDecoration: 'none', color: '#0E1B24' }}>
          <span style={{ width: 40, height: 40, borderRadius: 12, background: '#0F5C4D', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#F2B33D" strokeWidth={2.2} aria-hidden="true">
              <circle cx="12" cy="12" r="8" />
              <circle cx="12" cy="12" r="2.5" fill="#F2B33D" />
            </svg>
          </span>
          <span style={{ fontFamily: T, fontWeight: 700, fontSize: 24 }}>كراج</span>
        </a>
        <a href="/login" style={{ fontSize: 14, fontWeight: 600 }}>تسجيل الدخول</a>
      </header>

      <div style={{ maxWidth: 680, margin: '0 auto', padding: '24px 24px 64px', display: 'flex', flexDirection: 'column', gap: 20 }}>
        <div>
          <h1 style={{ margin: 0, fontFamily: T, fontSize: 32, fontWeight: 600 }}>سجّل منشأتك كمزوّد خدمة</h1>
          <p style={{ margin: '8px 0 0', color: '#5A6670' }}>اختر خدماتك، وارفع مستنداتك، ثم نراجع طلبك وتظهر وحداتك في حسابك.</p>
        </div>
        <section style={{ background: '#FFFFFF', border: '1px solid #E6E4DE', borderRadius: 16, padding: 28, display: 'flex', flexDirection: 'column', gap: 18 }}>
          <label style={LBL}>
            اسم المنشأة
            <input value={orgName} onChange={(e) => setOrgName(e.target.value)} style={INP} />
          </label>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 14 }}>
            <label style={LBL}>
              الاسم النظامي (اختياري)
              <input value={legalName} onChange={(e) => setLegalName(e.target.value)} style={INP} />
            </label>
            <label style={LBL}>
              رقم السجل التجاري
              <input dir="ltr" value={crNumber} onChange={(e) => setCrNumber(e.target.value)} style={{ ...INP, textAlign: 'right' }} />
            </label>
          </div>
          <div style={LBL}>
            الخدمات المطلوبة
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 10 }}>
              {MODULES.map((m) => {
                const on = modules.includes(m.key);
                return (
                  <button key={m.key} onClick={() => toggleMod(m.key)} style={{ height: 48, borderRadius: 10, fontFamily: 'inherit', fontSize: 15, fontWeight: 600, cursor: 'pointer', ...(on ? { background: '#0F5C4D', color: '#FFFFFF', border: 0 } : { background: '#FFFFFF', color: '#34424C', border: '1px solid #CFCBC0' }) }}>
                    {m.label}
                  </button>
                );
              })}
            </div>
          </div>
          <div style={LBL}>
            نموذج الرسوم
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              {FEES.map((f) => {
                const on = f.key === feeModel;
                return (
                  <button key={f.key} onClick={() => setFeeModel(f.key)} style={{ height: 44, padding: '0 16px', borderRadius: 999, fontFamily: 'inherit', fontSize: 14, fontWeight: 600, cursor: 'pointer', ...(on ? { background: '#0E1B24', color: '#FFFFFF', border: 0 } : { background: '#FFFFFF', color: '#34424C', border: '1px solid #CFCBC0' }) }}>
                    {f.label}
                  </button>
                );
              })}
            </div>
          </div>
          {error ? <span style={{ color: '#912018', fontSize: 14 }}>{error}</span> : null}
          <button onClick={submit} disabled={busy || !orgName || !modules.length} style={{ height: 52, borderRadius: 12, border: 0, background: busy || !orgName || !modules.length ? '#DAD7CE' : '#0F5C4D', color: '#FFFFFF', fontFamily: 'inherit', fontWeight: 700, fontSize: 16, cursor: 'pointer' }}>
            تقديم الطلب
          </button>
        </section>
      </div>
    </div>
  );
}
