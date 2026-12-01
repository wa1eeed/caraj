'use client';
import { useState } from 'react';

interface Stop { seq: number; role: string; label: string; arrived_at?: string | null; departed_at?: string | null }
interface Props {
  code: string;
  status: string;
  stops: Stop[];
  vehicle: string;
}
const ANGLES: { k: string; t: string }[] = [
  { k: 'front', t: 'أمامية' },
  { k: 'back', t: 'خلفية' },
  { k: 'right', t: 'يمين' },
  { k: 'left', t: 'يسار' },
  { k: 'odometer', t: 'العداد' },
  { k: 'fuel', t: 'الوقود' },
];

export function DriverPickup({ code, status: initial, stops, vehicle }: Props) {
  const [status, setStatus] = useState(initial);
  const [shots, setShots] = useState<Record<string, boolean>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const done = ANGLES.filter((a) => shots[a.k]).length;

  async function post(path: string, body: unknown = {}) {
    setBusy(true); setError(null);
    try {
      const res = await fetch(`/api/v1/driver/orders/${code}/${path}`, { method: 'POST', headers: { 'content-type': 'application/json' }, credentials: 'include', body: JSON.stringify(body) });
      if (!res.ok) throw new Error((await res.json().catch(() => ({})))?.error ?? `HTTP ${res.status}`);
      return res.json();
    } catch (e) { setError((e as Error).message); throw e; } finally { setBusy(false); }
  }
  async function start() { try { await post('start'); setStatus('in_progress'); } catch { /* shown */ } }
  async function submitPickup() {
    try {
      await post('pickup', { photos: ANGLES.map((a) => ({ angle: a.k })) });
      window.location.href = '/driver';
    } catch { /* shown */ }
  }

  const pickupDeparted = stops.find((s) => s.role === 'pickup')?.departed_at;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div style={{ display: 'flex', gap: 6 }}>
        {stops.map((s, i) => (
          <span key={s.seq} style={{ flex: 1, height: 5, borderRadius: 3, background: s.departed_at ? '#3FB68B' : s.arrived_at ? '#F2B33D' : '#2A4250' }} />
        ))}
      </div>
      <div style={{ background: '#13222B', border: '1px solid #223742', borderRadius: 18, padding: 16, display: 'flex', flexDirection: 'column', gap: 4 }}>
        <span style={{ fontSize: 12.5, color: '#8FA1AD' }}>المركبة</span>
        <b style={{ fontSize: 16 }}>{vehicle}</b>
        <span style={{ fontSize: 13, color: '#C3CDD4', marginTop: 6 }}>{stops[0]?.label} ← {stops[stops.length - 1]?.label}</span>
      </div>

      {status === 'assigned' ? (
        <button onClick={start} disabled={busy} style={{ height: 56, borderRadius: 14, border: 0, background: '#0F5C4D', color: '#FFFFFF', fontFamily: 'inherit', fontWeight: 700, fontSize: 16, cursor: 'pointer' }}>بدء الرحلة والتوجه للاستلام</button>
      ) : pickupDeparted ? (
        <div style={{ background: '#173B33', borderRadius: 14, padding: 18, textAlign: 'center', color: '#BFE3D5', fontWeight: 600 }}>تم توثيق الاستلام ✓ — تابع إلى محطة التسليم</div>
      ) : (
        <>
          <div style={{ background: '#13222B', border: '1px solid #223742', borderRadius: 18, padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <b style={{ fontSize: 15 }}>صور الاستلام</b>
              <span style={{ fontSize: 13, color: '#8FA1AD' }} dir="ltr">{done}/6</span>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10 }}>
              {ANGLES.map((a) => {
                const on = !!shots[a.k];
                return (
                  <button key={a.k} onClick={() => setShots((s) => ({ ...s, [a.k]: !s[a.k] }))} style={{ aspectRatio: '1', borderRadius: 14, cursor: 'pointer', fontFamily: 'inherit', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 6, fontSize: 12.5, fontWeight: 600, border: on ? 0 : '1.5px dashed #3A5260', background: on ? '#0F5C4D' : '#0E1C24', color: on ? '#FFFFFF' : '#8FA1AD' }}>
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden="true">
                      <path d={on ? 'M5 12l4 4 10-10' : 'M4 8h3l2-3h6l2 3h3v11H4zM12 17a3.5 3.5 0 100-7 3.5 3.5 0 000 7z'} />
                    </svg>
                    {a.t}
                  </button>
                );
              })}
            </div>
            <span style={{ fontSize: 11.5, color: '#6D808C' }}>كل صورة موثّقة بالموقع والوقت تلقائياً.</span>
          </div>
          <button onClick={submitPickup} disabled={busy || done < 6} style={{ height: 56, borderRadius: 14, border: 0, background: done === 6 ? '#0F5C4D' : '#2A3B47', color: done === 6 ? '#FFFFFF' : '#8FA1AD', fontFamily: 'inherit', fontWeight: 700, fontSize: 16, cursor: done === 6 ? 'pointer' : 'not-allowed' }}>
            {done === 6 ? 'تأكيد الاستلام والمتابعة' : `أكمل الصور للمتابعة (${done}/6)`}
          </button>
        </>
      )}
      {error ? <span style={{ color: '#FF9B8A', fontSize: 13 }}>{error}</span> : null}
      <a href="/driver" style={{ textAlign: 'center', color: '#8FA1AD', textDecoration: 'none', fontSize: 14 }}>‹ المهام</a>
    </div>
  );
}
