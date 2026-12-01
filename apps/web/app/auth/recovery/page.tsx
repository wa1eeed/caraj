'use client';
import { useState } from 'react';

const CARD = { background: '#FFFFFF', border: '1px solid #E6E4DE', borderRadius: 16, boxShadow: '0 1px 2px rgba(14,27,36,0.04)' } as const;
const LBL = { display: 'flex', flexDirection: 'column', gap: 6, fontSize: 13, fontWeight: 600, color: '#34424C' } as const;
const INP = { height: 50, border: '1px solid #CFCBC0', borderRadius: 10, padding: '0 12px', fontFamily: 'inherit', fontSize: 14, background: '#FFFFFF', color: '#0E1B24', textAlign: 'right' } as const;
const BTN = (h = 52) => ({ height: h, padding: '0 18px', borderRadius: 10, border: 0, background: '#0F5C4D', color: '#FFFFFF', fontFamily: 'inherit', fontWeight: 700, fontSize: 16, cursor: 'pointer' }) as const;
const T = "'Readex Pro', sans-serif";

const PW_PRESETS: [string, string][] = [
  ['ضعيفة', 'caraj123'],
  ['متوسطة', 'Caraj2026'],
  ['قوية', 'Caraj#Riyadh2026'],
];
const FOOT = [
  'البريد عبر Resend · الرموز عبر Authentica',
  'لحمايتك: 5 طلبات استعادة كحد أقصى في الساعة',
  'الرابط يحمل رمزاً لمرة واحدة ويُلغى بعد الاستخدام',
  'تُحفظ كلمة المرور مشفّرة ولا يراها أحد',
  '5 محاولات خاطئة تقفل الدخول 15 دقيقة',
  '',
];

export default function AuthRecoveryPage() {
  const [step, setStep] = useState(0);
  const [email, setEmail] = useState('khaled@safe-transport.sa');
  const [password, setPassword] = useState('');
  const [pwChoice, setPwChoice] = useState(0);
  const [resetToken, setResetToken] = useState<string | null>(null);
  const [challengeId, setChallengeId] = useState<string | null>(null);
  const [code, setCode] = useState('');
  const [bad, setBad] = useState(false);
  const [tries, setTries] = useState(5);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const pw = PW_PRESETS[pwChoice][1];
  const rules: [string, boolean][] = [
    ['12 حرفاً على الأقل', pw.length >= 12],
    ['حرف كبير وصغير', /[a-z]/.test(pw) && /[A-Z]/.test(pw)],
    ['رقم', /[0-9]/.test(pw)],
    ['رمز خاص', /[^A-Za-z0-9]/.test(pw)],
  ];
  const score = rules.filter((r) => r[1]).length;
  const ok = score === 4;

  async function post(path: string, body: unknown) {
    const res = await fetch(`/api/v1/auth/${path}`, { method: 'POST', headers: { 'content-type': 'application/json' }, credentials: 'include', body: JSON.stringify(body) });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error ?? 'خطأ');
    return data;
  }

  async function login() {
    setBusy(true);
    setError(null);
    try {
      const data = await post('password/login', { email, password });
      if (data.mfaRequired) {
        setChallengeId(data.challengeId);
        setStep(4);
      } else {
        window.location.href = '/';
      }
    } catch (e) {
      setError((e as Error).message === 'invalid_credentials' ? 'بيانات الدخول غير صحيحة' : (e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function sendLink() {
    setBusy(true);
    try {
      const data = await post('password/forgot', { email });
      setResetToken(data.devToken ?? null);
      setStep(2);
    } finally {
      setBusy(false);
    }
  }
  async function saveNewPassword() {
    if (!ok || !resetToken) return;
    setBusy(true);
    setError(null);
    try {
      await post('password/reset', { token: resetToken, newPassword: pw });
      setStep(5);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function pressKey(k: string) {
    if (k === '⌫') return setCode(code.slice(0, -1));
    if (code.length >= 4) return;
    const c = code + k;
    setBad(false);
    if (c.length === 4) {
      try {
        await post('otp/verify', { challengeId, code: c });
        setCode(c);
        setStep(5);
      } catch {
        setCode('');
        setBad(true);
        setTries((t) => t - 1);
      }
    } else {
      setCode(c);
    }
  }

  return (
    <div dir="rtl" style={{ fontFamily: "'IBM Plex Sans Arabic', sans-serif", color: '#0E1B24', background: '#F4F3EF', width: '100%', minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '40px 20px', boxSizing: 'border-box' }}>
      <div style={{ width: '100%', maxWidth: 480, display: 'flex', flexDirection: 'column', gap: 18 }}>
        <a href="/login" style={{ display: 'flex', alignItems: 'center', gap: 10, textDecoration: 'none', color: '#0E1B24', alignSelf: 'center' }}>
          <span style={{ width: 40, height: 40, borderRadius: 12, background: '#0F5C4D', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#F2B33D" strokeWidth={2.2} aria-hidden="true">
              <circle cx="12" cy="12" r="8" />
              <circle cx="12" cy="12" r="2.5" fill="#F2B33D" />
            </svg>
          </span>
          <span style={{ fontFamily: T, fontWeight: 700, fontSize: 24 }}>كراج</span>
        </a>
        <div style={{ display: 'flex', gap: 6 }}>
          {[0, 1, 2, 3, 4].map((i) => (
            <span key={i} style={{ flex: 1, height: 4, borderRadius: 2, background: i <= Math.min(step, 4) ? '#0F5C4D' : '#DAD7CE' }} />
          ))}
        </div>

        <section style={{ ...CARD, padding: 32, display: 'flex', flexDirection: 'column', gap: 16 }}>
          {step === 0 && (
            <>
              <h1 style={{ margin: 0, fontFamily: T, fontSize: 26, fontWeight: 600 }}>الدخول بكلمة المرور</h1>
              <label style={LBL}>
                البريد الإلكتروني
                <input dir="ltr" value={email} onChange={(e) => setEmail(e.target.value)} style={INP} />
              </label>
              <label style={LBL}>
                كلمة المرور
                <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} style={{ ...INP, textAlign: 'left' }} />
              </label>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 14 }}>
                  <input type="checkbox" defaultChecked style={{ width: 18, height: 18 }} />
                  تذكّر هذا الجهاز
                </label>
                <button onClick={() => setStep(1)} style={{ border: 0, background: 'transparent', color: '#0F5C4D', fontFamily: 'inherit', fontWeight: 700, fontSize: 14, cursor: 'pointer', padding: '8px 0' }}>نسيت كلمة المرور؟</button>
              </div>
              {error ? <span style={{ color: '#912018', fontSize: 14 }}>{error}</span> : null}
              <button onClick={login} disabled={busy} style={BTN()}>دخول</button>
              <a href="/login" style={{ fontSize: 14, textAlign: 'center', color: '#0F5C4D' }}>الدخول برمز على الجوال بدلاً من ذلك</a>
            </>
          )}

          {step === 1 && (
            <>
              <h1 style={{ margin: 0, fontFamily: T, fontSize: 26, fontWeight: 600 }}>استعادة كلمة المرور</h1>
              <p style={{ margin: 0, color: '#5A6670', lineHeight: 1.7 }}>أدخل بريدك المسجّل وسنرسل رابطاً لتعيين كلمة مرور جديدة. الرابط صالح 30 دقيقة ولمرة واحدة.</p>
              <label style={LBL}>
                البريد الإلكتروني
                <input dir="ltr" value={email} onChange={(e) => setEmail(e.target.value)} style={INP} />
              </label>
              <button onClick={sendLink} disabled={busy} style={BTN()}>إرسال الرابط</button>
              <button onClick={() => setStep(0)} style={{ border: 0, background: 'transparent', color: '#34424C', fontFamily: 'inherit', fontSize: 14, cursor: 'pointer', padding: 8 }}>رجوع لتسجيل الدخول</button>
            </>
          )}

          {step === 2 && (
            <>
              <span style={{ width: 64, height: 64, borderRadius: '50%', background: '#E3EFEA', display: 'flex', alignItems: 'center', justifyContent: 'center', alignSelf: 'center' }}>
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#0F5C4D" strokeWidth={2} aria-hidden="true">
                  <path d="M4 6h16v12H4zM4 7l8 6 8-6" />
                </svg>
              </span>
              <h1 style={{ margin: 0, fontFamily: T, fontSize: 24, fontWeight: 600, textAlign: 'center' }}>تحقق من بريدك</h1>
              <p style={{ margin: 0, color: '#5A6670', lineHeight: 1.7, textAlign: 'center' }}>إن كان البريد مسجّلاً لدينا فسيصلك رابط خلال دقيقة. لا نُظهر إن كان البريد موجوداً أم لا.</p>
              <div style={{ border: '1px solid #E6E4DE', borderRadius: 14, padding: 14, background: '#FAFAF8', display: 'flex', flexDirection: 'column', gap: 6 }}>
                <span style={{ color: '#5A6670', fontSize: 13 }}>معاينة الرسالة · noreply@caraj.sa</span>
                <b>تعيين كلمة مرور جديدة لحسابك في كراج</b>
                <span style={{ fontSize: 13.5, color: '#34424C' }}>طلبت إعادة تعيين كلمة المرور. اضغط الزر خلال 30 دقيقة.</span>
                <button onClick={() => setStep(3)} style={{ ...BTN(40), alignSelf: 'flex-start', fontSize: 14 }}>تعيين كلمة المرور</button>
              </div>
            </>
          )}

          {step === 3 && (
            <>
              <h1 style={{ margin: 0, fontFamily: T, fontSize: 26, fontWeight: 600 }}>كلمة مرور جديدة</h1>
              <label style={LBL}>
                كلمة المرور الجديدة
                <span style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  {PW_PRESETS.map(([label, val], i) => (
                    <button key={val} onClick={() => setPwChoice(i)} style={{ height: 34, padding: '0 10px', borderRadius: 8, fontFamily: T, fontSize: 12.5, cursor: 'pointer', direction: 'ltr', ...(i === pwChoice ? { background: '#0E1B24', color: '#FFFFFF', border: 0 } : { background: '#FFFFFF', color: '#34424C', border: '1px solid #CFCBC0' }) }}>
                      {label}: {val}
                    </button>
                  ))}
                </span>
              </label>
              <div style={{ display: 'flex', gap: 4 }}>
                {[1, 2, 3, 4].map((i) => (
                  <span key={i} style={{ flex: 1, height: 6, borderRadius: 3, background: i <= score ? (score === 4 ? '#0F5C4D' : score >= 2 ? '#D98A1F' : '#D4502F') : '#E6E4DE' }} />
                ))}
              </div>
              <span style={{ fontSize: 13, fontWeight: 700, color: ok ? '#0B6B4F' : '#9A5B00' }}>{ok ? 'كلمة مرور قوية' : 'أكمل الشروط أدناه'}</span>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 13.5 }}>
                {rules.map(([label, v]) => (
                  <span key={label} style={{ color: v ? '#0B6B4F' : '#5A6670' }}>
                    {v ? '✓' : '○'} {label}
                  </span>
                ))}
              </div>
              {error ? <span style={{ color: '#912018', fontSize: 14 }}>{error}</span> : null}
              <button onClick={saveNewPassword} disabled={busy || !ok} style={{ height: 52, borderRadius: 10, border: 0, fontFamily: 'inherit', fontWeight: 700, fontSize: 15, cursor: ok ? 'pointer' : 'not-allowed', ...(ok ? { background: '#0F5C4D', color: '#FFFFFF' } : { background: '#DAD7CE', color: '#34424C' }) }}>
                حفظ وتسجيل الخروج من الأجهزة الأخرى
              </button>
            </>
          )}

          {step === 4 && (
            <>
              <h1 style={{ margin: 0, fontFamily: T, fontSize: 26, fontWeight: 600 }}>رمز التحقق</h1>
              <p style={{ margin: 0, color: '#5A6670', lineHeight: 1.7 }}>أرسلنا رمزاً من 4 أرقام برسالة نصية. صالح 5 دقائق.</p>
              <div style={{ display: 'flex', gap: 10, justifyContent: 'center', direction: 'ltr' }}>
                {[0, 1, 2, 3].map((i) => (
                  <span key={i} style={{ width: 56, height: 62, borderRadius: 12, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: T, fontSize: 26, fontWeight: 600, background: '#FFFFFF', border: bad ? '2px solid #D4502F' : i === code.length ? '2px solid #0E1B24' : '1.5px solid #DAD7CE' }}>
                    {code[i] ?? ''}
                  </span>
                ))}
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, minmax(0,1fr))', gap: 6, direction: 'ltr' }}>
                {['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'].map((k) => (
                  <button key={k} onClick={() => pressKey(k)} aria-label={`الرقم ${k}`} style={{ height: 46, borderRadius: 10, border: '1px solid #E6E4DE', background: '#FFFFFF', fontFamily: T, fontSize: 18, fontWeight: 600, cursor: 'pointer', color: '#0E1B24' }}>
                    {k}
                  </button>
                ))}
              </div>
              {bad ? <span style={{ color: '#912018', fontWeight: 600, fontSize: 13.5 }}>الرمز غير صحيح · بقيت {tries} محاولات</span> : null}
            </>
          )}

          {step === 5 && (
            <>
              <span style={{ width: 64, height: 64, borderRadius: '50%', background: '#E3EFEA', display: 'flex', alignItems: 'center', justifyContent: 'center', alignSelf: 'center' }}>
                <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="#0F5C4D" strokeWidth={2.4} aria-hidden="true">
                  <path d="M5 12l4 4 10-10" />
                </svg>
              </span>
              <h1 style={{ margin: 0, fontFamily: T, fontSize: 24, fontWeight: 600, textAlign: 'center' }}>تم التحقق</h1>
              <p style={{ margin: 0, color: '#5A6670', textAlign: 'center' }}>أُرسل إشعار بريدي بتسجيل الدخول من هذا الجهاز.</p>
              <a href="/" style={{ ...BTN(), display: 'flex', alignItems: 'center', justifyContent: 'center', textDecoration: 'none' }}>متابعة إلى لوحة التحكم</a>
            </>
          )}
        </section>
        <span style={{ color: '#5A6670', fontSize: 13, textAlign: 'center' }}>{FOOT[step]}</span>
      </div>
    </div>
  );
}
