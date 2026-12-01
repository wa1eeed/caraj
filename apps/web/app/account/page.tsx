'use client';
import { useEffect, useState } from 'react';

const T = "'Readex Pro', sans-serif";
const card: React.CSSProperties = { background: '#FFFFFF', border: '1px solid #E6E4DE', borderRadius: 16, boxShadow: '0 1px 2px rgba(14,27,36,0.04)', padding: 24 };

interface Membership {
  tenant_code: string;
  tenant_type: string;
  role_key: string;
}
interface Me {
  code: string;
  name: string;
  phone: string;
  email?: string;
  locale: string;
  is_platform_staff: boolean;
  mfa_required: boolean;
  memberships: Membership[];
}

export default function AccountSettingsPage() {
  const [me, setMe] = useState<Me | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch('/api/v1/auth/me', { credentials: 'include' })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error('no_session'))))
      .then(setMe)
      .catch((e) => setError(e.message));
  }, []);

  async function logout() {
    await fetch('/api/v1/auth/logout', { method: 'POST', credentials: 'include' });
    window.location.href = '/login';
  }

  return (
    <div dir="rtl" style={{ fontFamily: "'IBM Plex Sans Arabic', sans-serif", color: '#0E1B24', background: '#F4F3EF', minHeight: '100vh' }}>
      <div style={{ maxWidth: 760, margin: '0 auto', padding: '40px 24px', display: 'flex', flexDirection: 'column', gap: 20 }}>
        <h1 style={{ margin: 0, fontFamily: T, fontSize: 28, fontWeight: 600 }}>إعدادات الحساب</h1>

        {error === 'no_session' && (
          <div style={{ ...card }}>
            <p style={{ margin: 0, color: '#5A6670' }}>لم تسجّل الدخول بعد.</p>
            <a href="/login" style={{ fontWeight: 700, color: '#0F5C4D' }}>تسجيل الدخول ←</a>
          </div>
        )}

        {me && (
          <>
            <section style={card}>
              <h2 style={{ margin: '0 0 16px', fontSize: 17 }}>الملف الشخصي</h2>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 16 }}>
                {[
                  ['الاسم', me.name],
                  ['المعرّف', me.code],
                  ['الجوال', me.phone],
                  ['البريد', me.email ?? '—'],
                ].map(([k, v]) => (
                  <div key={k} style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                    <span style={{ fontSize: 12.5, color: '#5A6670' }}>{k}</span>
                    <span dir={k === 'المعرّف' || k === 'الجوال' || k === 'البريد' ? 'ltr' : 'rtl'} style={{ fontSize: 15, fontWeight: 600, textAlign: 'right' }}>{v}</span>
                  </div>
                ))}
              </div>
            </section>

            {me.memberships.length > 0 && (
              <section style={card}>
                <h2 style={{ margin: '0 0 16px', fontSize: 17 }}>العضويات والصلاحيات</h2>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {me.memberships.map((m) => (
                    <div key={m.tenant_code} style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid #F0EEE8', paddingBottom: 10 }}>
                      <span dir="ltr" style={{ fontFamily: T }}>{m.tenant_code}</span>
                      <span style={{ color: '#5A6670' }}>{m.role_key}</span>
                    </div>
                  ))}
                </div>
              </section>
            )}

            <section style={card}>
              <h2 style={{ margin: '0 0 12px', fontSize: 17 }}>الأمان</h2>
              <p style={{ margin: 0, color: '#5A6670', fontSize: 14 }}>
                التحقق بخطوتين (MFA): {me.mfa_required ? 'مطلوب لحسابك' : 'اختياري'}. تُحفظ كلمة المرور مشفّرة.
              </p>
            </section>

            <button onClick={logout} style={{ alignSelf: 'flex-start', height: 44, padding: '0 18px', borderRadius: 10, border: '1px solid #CFCBC0', background: '#FFFFFF', color: '#912018', fontFamily: 'inherit', fontWeight: 600, fontSize: 14, cursor: 'pointer' }}>
              تسجيل الخروج
            </button>
          </>
        )}
      </div>
    </div>
  );
}
