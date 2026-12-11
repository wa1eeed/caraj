'use client';
import { useState } from 'react';
import { Plate } from '@caraj/ui';

const PERSONAS: { href: string; bg: string; fg: string; d: string; title: string; sub: string }[] = [
  { href: '/c', bg: '#E3EFEA', fg: '#0B4539', d: 'M4 21V5l8-2v18M12 9h8v12', title: 'شركة عميلة', sub: 'نورة · شركة الأفق لتأجير السيارات' },
  { href: '/p', bg: '#FDF1D6', fg: '#6B4700', d: 'M3 7h11v9H3zM14 10h4l3 3v3h-7z', title: 'ناقل', sub: 'خالد · النقل الآمن (نقل + تخزين)' },
  { href: '/p/bays', bg: '#E7EEFA', fg: '#1D4A8C', d: 'M3 10l9-6 9 6v10H3zM7 20v-6h10v6', title: 'مستودع', sub: 'أحمد · مستودعات الشرقية' },
  { href: '/p/auctions', bg: '#F3E8F7', fg: '#6B2C85', d: 'M14 4l6 6M11 7l6 6M14 10l-9 9M13 21h8', title: 'مزادات ونقل ملكية', sub: 'سعد · مزادات الخليج' },
  { href: '/admin', bg: '#0B1620', fg: '#F2B33D', d: 'M12 3l8 3v6c0 4.5-3.4 8.3-8 9-4.6-.7-8-4.5-8-9V6z', title: 'مشرف المنصة', sub: 'وليد · السوبر أدمن' },
  { href: '/signup', bg: '#FDF1D6', fg: '#6B4700', d: 'M12 5v14M5 12h14', title: 'فرد جديد · التسجيل', sub: 'الترحيب ورمز التحقق' },
  { href: '/a', bg: '#FBE4DD', fg: '#912018', d: 'M9 4h6v3H9zM7 5H5v16h14V5h-2M9 13l2 2 4-4', title: 'مركز تقدير', sub: 'ماجد · مركز تقدير معتمد' },
];

export default function LoginPage() {
  const [step, setStep] = useState<'identifier' | 'otp'>('identifier');
  const [identifier, setIdentifier] = useState('');
  const [challengeId, setChallengeId] = useState<string | null>(null);
  const [code, setCode] = useState('');
  const [devCode, setDevCode] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function requestOtp(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch('/api/auth/otp/request', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ identifier }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? 'تعذّر الإرسال');
      setChallengeId(data.challengeId);
      setDevCode(data.devCode ?? null);
      setStep('otp');
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function verifyOtp(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch('/api/auth/otp/verify', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ challengeId, code }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error === 'otp_mismatch' ? 'رمز غير صحيح' : (data.error ?? 'تعذّر التحقق'));
      const next = new URLSearchParams(window.location.search).get('next');
      window.location.href = next && next.startsWith('/') ? next : '/';
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div dir="rtl" style={{ fontFamily: "'IBM Plex Sans Arabic', sans-serif", color: '#0E1B24', background: '#F4F3EF', width: '100%', minHeight: '100vh', display: 'flex', flexWrap: 'wrap' }}>
      {/* left dark panel */}
      <section style={{ flex: '1 1 480px', background: '#0B1620', color: '#FFFFFF', padding: 56, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 40, boxSizing: 'border-box' }}>
        <a href="/" style={{ display: 'flex', alignItems: 'center', gap: 10, textDecoration: 'none', color: '#FFFFFF' }}>
          <span style={{ width: 40, height: 40, borderRadius: 12, background: '#0F5C4D', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#F2B33D" strokeWidth={2.2} aria-hidden="true">
              <circle cx="12" cy="12" r="8" />
              <circle cx="12" cy="12" r="2.5" fill="#F2B33D" />
            </svg>
          </span>
          <span style={{ fontFamily: "'Readex Pro', sans-serif", fontWeight: 700, fontSize: 24 }}>كراج</span>
        </a>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 24, maxWidth: 520 }}>
          <h1 style={{ margin: 0, fontFamily: "'Readex Pro', sans-serif", fontSize: 44, lineHeight: 1.25, fontWeight: 600 }}>منصة واحدة لكل أطراف رحلة المركبة.</h1>
          <p style={{ margin: 0, color: '#A9B6BF', fontSize: 18, lineHeight: 1.8 }}>العملاء والناقلون والمستودعات وشركات المزادات ونقل الملكية، كلٌّ في لوحته وبصلاحياته، على ملف مركبة واحد.</p>
          <div style={{ background: '#132330', border: '1px solid #1E3341', borderRadius: 18, padding: 20, display: 'flex', alignItems: 'center', gap: 18, flexWrap: 'wrap' }}>
            <Plate letters="ZEA" digits="999" format="standard" width={150} />
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 14 }}>
              <span style={{ color: '#A9B6BF' }}>آخر حركة</span>
              <b>دخلت مستودعات الشرقية · B-12</b>
              <span style={{ color: '#A9B6BF' }}>ST26AC12 · قبل 4 دقائق</span>
            </div>
          </div>
        </div>
        <span style={{ color: '#6F8492', fontSize: 13 }}>نموذج أولي للعرض · البيانات تجريبية</span>
      </section>

      {/* right form panel */}
      <section style={{ flex: '1 1 520px', padding: 56, display: 'flex', flexDirection: 'column', gap: 28, boxSizing: 'border-box', maxWidth: 720 }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <h2 style={{ margin: 0, fontFamily: "'Readex Pro', sans-serif", fontSize: 30, fontWeight: 600 }}>تسجيل الدخول</h2>
          <p style={{ margin: 0, color: '#5A6670' }}>برقم الجوال أو البريد المسجّل لدى منشأتك.</p>
        </div>

        {step === 'identifier' ? (
          <form onSubmit={requestOtp} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <label style={{ display: 'flex', flexDirection: 'column', gap: 8, fontSize: 14, fontWeight: 600 }}>
              الجوال أو البريد الإلكتروني
              <input
                dir="ltr"
                placeholder="05XXXXXXXX"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                style={{ height: 50, border: '1px solid #CFCBC0', borderRadius: 12, padding: '0 14px', fontFamily: 'inherit', fontSize: 16, textAlign: 'right', background: '#FFFFFF' }}
              />
            </label>
            {error ? <span style={{ color: '#912018', fontSize: 14 }}>{error}</span> : null}
            <button type="submit" disabled={busy || !identifier} style={{ height: 52, borderRadius: 12, border: 0, background: busy ? '#DAD7CE' : '#0F5C4D', color: '#FFFFFF', fontFamily: 'inherit', fontWeight: 700, fontSize: 16, cursor: 'pointer' }}>
              {busy ? '...' : 'إرسال رمز التحقق'}
            </button>
            <a href="/auth/recovery" style={{ fontSize: 14, fontWeight: 600 }}>الدخول بالبريد وكلمة المرور · نسيت كلمة المرور؟</a>
          </form>
        ) : (
          <form onSubmit={verifyOtp} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <span style={{ fontSize: 14, color: '#5A6670' }}>أدخل رمز التحقق المُرسل إلى {identifier}</span>
            <input
              dir="ltr"
              inputMode="numeric"
              placeholder="····"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              style={{ height: 56, border: '1px solid #CFCBC0', borderRadius: 12, padding: '0 14px', fontFamily: "'Readex Pro', sans-serif", fontSize: 24, letterSpacing: 8, textAlign: 'center', background: '#FFFFFF' }}
            />
            {devCode ? <span style={{ fontSize: 12, color: '#5A6670' }} dir="ltr">dev code: {devCode}</span> : null}
            {error ? <span style={{ color: '#912018', fontSize: 14 }}>{error}</span> : null}
            <button type="submit" disabled={busy || code.length < 4} style={{ height: 52, borderRadius: 12, border: 0, background: busy ? '#DAD7CE' : '#0F5C4D', color: '#FFFFFF', fontFamily: 'inherit', fontWeight: 700, fontSize: 16, cursor: 'pointer' }}>
              {busy ? '...' : 'تحقّق وتسجيل الدخول'}
            </button>
            <button type="button" onClick={() => setStep('identifier')} style={{ background: 'none', border: 0, color: '#0F5C4D', fontWeight: 600, fontSize: 14, cursor: 'pointer' }}>
              تغيير الرقم
            </button>
          </form>
        )}

        <div style={{ display: 'flex', alignItems: 'center', gap: 12, color: '#5A6670', fontSize: 13 }}>
          <span style={{ flex: 1, height: 1, background: '#E6E4DE' }} />
          أو جرّب النموذج كأحد الأطراف
          <span style={{ flex: 1, height: 1, background: '#E6E4DE' }} />
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 10 }}>
          {PERSONAS.map((p) => (
            <a key={p.title} href={p.href} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: 14, borderRadius: 14, border: '1px solid #E6E4DE', background: '#FFFFFF', textDecoration: 'none', color: '#0E1B24', minHeight: 44 }}>
              <span style={{ width: 42, height: 42, borderRadius: 12, display: 'flex', alignItems: 'center', justifyContent: 'center', background: p.bg, color: p.fg, flexShrink: 0 }}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden="true">
                  <path d={p.d} />
                </svg>
              </span>
              <span>
                <b>{p.title}</b>
                <br />
                <span style={{ fontSize: 13, color: '#5A6670' }}>{p.sub}</span>
              </span>
            </a>
          ))}
        </div>
      </section>
    </div>
  );
}
