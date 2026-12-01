'use client';
import { useState } from 'react';
import { useParams } from 'next/navigation';

const INP = { height: 52, border: '1px solid #CFCBC0', borderRadius: 14, padding: '0 14px', fontFamily: 'inherit', fontSize: 15, background: '#FFFFFF', color: '#0E1B24', width: '100%', boxSizing: 'border-box' } as const;

export default function RescheduleOrderPage() {
  const code = String(useParams().code ?? '');
  const [start, setStart] = useState('');
  const [end, setEnd] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function save() {
    setBusy(true); setError(null);
    try {
      const res = await fetch(`/api/v1/orders/${code}/reschedule`, { method: 'POST', headers: { 'content-type': 'application/json' }, credentials: 'include', body: JSON.stringify({ windowStart: start || undefined, windowEnd: end || undefined }) });
      if (!res.ok) throw new Error((await res.json().catch(() => ({})))?.error ?? `HTTP ${res.status}`);
      window.location.href = `/orders/${code}`;
    } catch (e) { setError((e as Error).message); setBusy(false); }
  }

  return (
    <div dir="rtl" style={{ fontFamily: "'IBM Plex Sans Arabic', sans-serif", background: '#F6F4EF', minHeight: '100vh', color: '#0E1B24' }}>
      <div style={{ maxWidth: 420, margin: '0 auto', padding: '24px 18px 60px', display: 'flex', flexDirection: 'column', gap: 16 }}>
        <a href={`/orders/${code}`} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: '#5A6670', textDecoration: 'none', fontSize: 14 }}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden="true"><path d="M9 6l6 6-6 6" /></svg>
          الطلب
        </a>
        <h1 style={{ margin: 0, fontFamily: "'Readex Pro', sans-serif", fontSize: 24, fontWeight: 600 }}>موعد جديد</h1>
        <div style={{ background: '#FFFFFF', borderRadius: 20, border: '1px solid #E6E4DE', padding: 20, display: 'flex', flexDirection: 'column', gap: 14 }}>
          <label style={{ fontSize: 13, fontWeight: 600, color: '#34424C', display: 'flex', flexDirection: 'column', gap: 8 }}>
            من
            <input type="datetime-local" value={start} onChange={(e) => setStart(e.target.value)} style={INP} />
          </label>
          <label style={{ fontSize: 13, fontWeight: 600, color: '#34424C', display: 'flex', flexDirection: 'column', gap: 8 }}>
            إلى
            <input type="datetime-local" value={end} onChange={(e) => setEnd(e.target.value)} style={INP} />
          </label>
          <span style={{ fontSize: 12.5, color: '#6A747C' }}>تغيير الموعد مجاني قبل إسناد السائق، ويصل للناقل فوراً.</span>
        </div>
        {error ? <span style={{ color: '#912018', fontSize: 13 }}>{error}</span> : null}
        <button onClick={save} disabled={busy || !start} style={{ height: 54, borderRadius: 16, border: 0, background: start ? '#0F5C4D' : '#E6E4DE', color: start ? '#FFFFFF' : '#5A6670', fontFamily: 'inherit', fontWeight: 700, fontSize: 16, cursor: start ? 'pointer' : 'not-allowed' }}>حفظ الموعد</button>
      </div>
    </div>
  );
}
