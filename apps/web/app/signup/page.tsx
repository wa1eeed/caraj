'use client';
import { useState } from 'react';
import { OtpBoxes } from '@caraj/ui';

const T = "'Readex Pro', sans-serif";
const INP = { height: 52, border: '1px solid #CFCBC0', borderRadius: 14, padding: '0 14px', fontFamily: 'inherit', fontSize: 16, background: '#FFFFFF', color: '#0E1B24', width: '100%', boxSizing: 'border-box' } as const;
const CTA = (enabled: boolean): React.CSSProperties => ({ height: 54, width: '100%', borderRadius: 16, border: 0, background: enabled ? '#0B1620' : '#DAD7CE', color: '#FFFFFF', fontFamily: 'inherit', fontWeight: 700, fontSize: 16, cursor: enabled ? 'pointer' : 'not-allowed' });

export default function AppSignupPage() {
  const [step, setStep] = useState<'phone' | 'otp' | 'profile'>('phone');
  const [phone, setPhone] = useState('');
  const [challengeId, setChallengeId] = useState<string | null>(null);
  const [devCode, setDevCode] = useState<string | null>(null);
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [consent, setConsent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function post(path: string, body: unknown) {
    const res = await fetch(`/api/v1/auth/${path}`, { method: 'POST', headers: { 'content-type': 'application/json' }, credentials: 'include', body: JSON.stringify(body) });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error ?? 'خطأ');
    return data;
  }

  async function sendOtp() {
    setBusy(true);
    setError(null);
    try {
      const data = await post('signup/request', { phone });
      setChallengeId(data.challengeId);
      setDevCode(data.devCode ?? null);
      setStep('otp');
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function complete() {
    setBusy(true);
    setError(null);
    try {
      await post('signup/complete', { challengeId, code, name, email: email || undefined });
      window.location.href = '/';
    } catch (e) {
      const m = (e as Error).message;
      setError(m === 'otp_mismatch' ? 'الرمز غير صحيح' : m === 'already_registered' ? 'هذا الرقم مسجّل مسبقاً' : m);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div dir="rtl" style={{ fontFamily: "'IBM Plex Sans Arabic', sans-serif", color: '#0E1B24', background: '#F6F4EF', minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
      <div style={{ width: 390, background: '#FFFFFF', borderRadius: 24, border: '1px solid #E6E4DE', boxShadow: '0 10px 24px -18px rgba(11,22,32,0.35)', padding: 28, display: 'flex', flexDirection: 'column', gap: 18 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span style={{ width: 40, height: 40, borderRadius: 12, background: '#0F5C4D', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#F2B33D" strokeWidth={2.2} aria-hidden="true">
              <circle cx="12" cy="12" r="8" />
              <circle cx="12" cy="12" r="2.5" fill="#F2B33D" />
            </svg>
          </span>
          <span style={{ fontFamily: T, fontWeight: 700, fontSize: 22 }}>كراج</span>
        </div>

        {step === 'phone' && (
          <>
            <h1 style={{ margin: 0, fontFamily: T, fontSize: 24, fontWeight: 600 }}>أنشئ حسابك</h1>
            <p style={{ margin: 0, color: '#6A747C', fontSize: 14, lineHeight: 1.7 }}>سيارتك في جيبك: اطلب النقل والتخزين وتابع كل شيء من التطبيق.</p>
            <label style={{ display: 'flex', flexDirection: 'column', gap: 8, fontSize: 13, fontWeight: 600, color: '#34424C' }}>
              رقم الجوال
              <input dir="ltr" placeholder="05XXXXXXXX" value={phone} onChange={(e) => setPhone(e.target.value)} style={{ ...INP, textAlign: 'right' }} />
            </label>
            {error ? <span style={{ color: '#912018', fontSize: 14 }}>{error}</span> : null}
            <button onClick={sendOtp} disabled={busy || !phone} style={CTA(!busy && !!phone)}>إرسال رمز التحقق</button>
            <a href="/login" style={{ fontSize: 14, textAlign: 'center', color: '#0F5C4D' }}>لديك حساب؟ تسجيل الدخول</a>
          </>
        )}

        {step === 'otp' && (
          <>
            <h1 style={{ margin: 0, fontFamily: T, fontSize: 24, fontWeight: 600 }}>رمز التحقق</h1>
            <p style={{ margin: 0, color: '#6A747C', fontSize: 14 }} dir="ltr">
              {phone}
            </p>
            <OtpBoxes value={code} status={error ? 'error' : 'idle'} />
            <input dir="ltr" inputMode="numeric" placeholder="····" value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 4))} style={{ ...INP, textAlign: 'center', fontFamily: T, letterSpacing: 8, fontSize: 22 }} />
            {devCode ? <span dir="ltr" style={{ fontSize: 12, color: '#6A747C' }}>dev code: {devCode}</span> : null}
            {error ? <span style={{ color: '#912018', fontSize: 14 }}>{error}</span> : null}
            <button onClick={() => setStep('profile')} disabled={code.length < 4} style={CTA(code.length === 4)}>متابعة</button>
          </>
        )}

        {step === 'profile' && (
          <>
            <h1 style={{ margin: 0, fontFamily: T, fontSize: 24, fontWeight: 600 }}>أكمل بياناتك</h1>
            <label style={{ display: 'flex', flexDirection: 'column', gap: 8, fontSize: 13, fontWeight: 600, color: '#34424C' }}>
              الاسم
              <input value={name} onChange={(e) => setName(e.target.value)} style={INP} />
            </label>
            <label style={{ display: 'flex', flexDirection: 'column', gap: 8, fontSize: 13, fontWeight: 600, color: '#34424C' }}>
              البريد الإلكتروني (اختياري)
              <input dir="ltr" value={email} onChange={(e) => setEmail(e.target.value)} style={{ ...INP, textAlign: 'right' }} />
            </label>
            <label style={{ display: 'flex', gap: 10, alignItems: 'flex-start', fontSize: 13.5, color: '#34424C', lineHeight: 1.6 }}>
              <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} style={{ width: 18, height: 18, marginTop: 2 }} />
              أوافق على <a href="/legal">الشروط</a> و<a href="/legal">سياسة الخصوصية</a>، وعلى معالجة بياناتي وفق نظام حماية البيانات.
            </label>
            {error ? <span style={{ color: '#912018', fontSize: 14 }}>{error}</span> : null}
            <button onClick={complete} disabled={busy || !name || !consent} style={CTA(!busy && !!name && consent)}>إنشاء الحساب</button>
          </>
        )}
      </div>
    </div>
  );
}
