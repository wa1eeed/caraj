'use client';
import { useEffect, useState } from 'react';

interface Driver { user_id: string; name: string; status: string; online: boolean; busy?: number | null }
interface Props {
  code: string;
  status: string;
  offerExpiresAt?: string | null;
  drivers: Driver[];
}

const BTN = (bg: string, fg: string, border: string | 0 = 0) => ({ height: 44, borderRadius: 10, border: border ? `1px solid ${border}` : 0, background: bg, color: fg, fontFamily: 'inherit', fontWeight: 700, fontSize: 14.5, cursor: 'pointer', width: '100%' } as const);

function Countdown({ to }: { to: string }) {
  const [left, setLeft] = useState(() => Math.max(0, Math.floor((new Date(to).getTime() - Date.now()) / 1000)));
  useEffect(() => {
    const id = setInterval(() => setLeft((l) => Math.max(0, l - 1)), 1000);
    return () => clearInterval(id);
  }, []);
  const mm = String(Math.floor(left / 60)).padStart(2, '0');
  const ss = String(left % 60).padStart(2, '0');
  const warn = left < 180;
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: warn ? '#FBE4E2' : '#FDF1D6', color: warn ? '#912018' : '#6B4700', borderRadius: 10, padding: '10px 14px' }}>
      <span style={{ fontSize: 13, fontWeight: 600 }}>مهلة الرد</span>
      <span dir="ltr" style={{ fontFamily: "'Readex Pro', sans-serif", fontWeight: 700, fontSize: 16 }}>{left === 0 ? 'انتهت' : `${mm}:${ss}`}</span>
    </div>
  );
}

export function ProviderOrderActions({ code, status, offerExpiresAt, drivers }: Props) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [driverId, setDriverId] = useState(drivers.find((d) => d.status === 'active' && !d.busy)?.user_id ?? '');

  async function act(path: string, body: unknown = {}) {
    setBusy(true); setError(null);
    try {
      const res = await fetch(`/api/v1/orders/${code}/${path}`, { method: 'POST', headers: { 'content-type': 'application/json' }, credentials: 'include', body: JSON.stringify(body) });
      if (!res.ok) throw new Error((await res.json().catch(() => ({})))?.error ?? `HTTP ${res.status}`);
      window.location.reload();
    } catch (e) { setError((e as Error).message); setBusy(false); }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <b style={{ fontSize: 15 }}>إجراءات المزوّد</b>
      {status === 'pending_provider' ? (
        <>
          {offerExpiresAt ? <Countdown to={offerExpiresAt} /> : null}
          <button onClick={() => act('accept')} disabled={busy} style={BTN('#0F5C4D', '#FFFFFF')}>قبول الطلب</button>
          <button onClick={() => act('decline', { reason: 'غير متاح' })} disabled={busy} style={BTN('#FFFFFF', '#912018', '#E6CFC9')}>رفض</button>
        </>
      ) : status === 'accepted' ? (
        <>
          <label style={{ fontSize: 13, fontWeight: 600, color: '#34424C', display: 'flex', flexDirection: 'column', gap: 8 }}>
            إسناد سائق
            <select value={driverId} onChange={(e) => setDriverId(e.target.value)} style={{ height: 44, border: '1px solid #CFCBC0', borderRadius: 10, padding: '0 12px', fontFamily: 'inherit', fontSize: 14 }}>
              <option value="">اختر سائقاً…</option>
              {drivers.map((d) => (
                <option key={d.user_id} value={d.user_id} disabled={d.status !== 'active' || !!d.busy}>
                  {d.name}{d.status !== 'active' ? ' · غير مفعّل' : d.busy ? ' · مشغول' : d.online ? ' · متصل' : ''}
                </option>
              ))}
            </select>
          </label>
          <button onClick={() => act('assign', { driverUserId: driverId })} disabled={busy || !driverId} style={BTN(driverId ? '#0F5C4D' : '#E6E4DE', driverId ? '#FFFFFF' : '#5A6670')}>إسناد ومتابعة</button>
        </>
      ) : (
        <span style={{ fontSize: 13, color: '#6A747C' }}>لا إجراءات متاحة في هذه الحالة.</span>
      )}
      {error ? <span style={{ color: '#912018', fontSize: 13 }}>{error}</span> : null}
    </div>
  );
}
