'use client';
import { useState } from 'react';

export function AddBay() {
  const [open, setOpen] = useState(false);
  const [code, setCode] = useState('');
  const [zone, setZone] = useState('');
  const [covered, setCovered] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    if (busy) return;
    if (!code.trim() || !zone.trim()) { setError('أدخل رمز الموقع والنطاق.'); return; }
    setBusy(true); setError(null);
    try {
      const res = await fetch('/api/storage/bays', { method: 'POST', headers: { 'content-type': 'application/json' }, credentials: 'include', body: JSON.stringify({ code: code.trim(), zone: zone.trim(), covered }) });
      if (!res.ok) {
        const e = (await res.json().catch(() => ({})))?.error;
        throw new Error(e === 'duplicate_code' ? 'رمز الموقع مستخدم بالفعل.' : e === 'code_required' || e === 'zone_required' ? 'أدخل رمز الموقع والنطاق.' : e ?? `HTTP ${res.status}`);
      }
      window.location.reload();
    } catch (e) { setError((e as Error).message); setBusy(false); }
  }

  const inp = { height: 40, borderRadius: 10, border: '1px solid #CFCBC0', padding: '0 12px', fontFamily: 'inherit', fontSize: 14, width: 120 } as const;

  if (!open) {
    return (
      <button onClick={() => setOpen(true)} style={{ height: 40, padding: '0 16px', borderRadius: 10, border: 0, background: '#0F5C4D', color: '#FFFFFF', fontFamily: 'inherit', fontWeight: 600, fontSize: 14, cursor: 'pointer' }}>+ إضافة موقع</button>
    );
  }
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', background: '#FFFFFF', border: '1px solid #E6E4DE', borderRadius: 12, padding: '10px 14px' }}>
      <input placeholder="الرمز (مثل A-07)" value={code} onChange={(e) => setCode(e.target.value)} style={inp} dir="ltr" />
      <input placeholder="النطاق (مثل A)" value={zone} onChange={(e) => setZone(e.target.value)} style={{ ...inp, width: 90 }} />
      <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13.5 }}><input type="checkbox" checked={covered} onChange={(e) => setCovered(e.target.checked)} style={{ width: 16, height: 16 }} />مظلّل</label>
      {error ? <span style={{ color: '#912018', fontSize: 12.5 }}>{error}</span> : null}
      <button onClick={submit} disabled={busy} style={{ height: 40, padding: '0 16px', borderRadius: 10, border: 0, background: '#0F5C4D', color: '#FFFFFF', fontFamily: 'inherit', fontWeight: 600, fontSize: 14, cursor: 'pointer' }}>{busy ? '…' : 'إضافة'}</button>
      <button onClick={() => { setOpen(false); setError(null); }} style={{ height: 40, padding: '0 14px', borderRadius: 10, border: '1px solid #CFCBC0', background: '#FFFFFF', color: '#5A6670', fontFamily: 'inherit', fontSize: 14, cursor: 'pointer' }}>إلغاء</button>
    </div>
  );
}
