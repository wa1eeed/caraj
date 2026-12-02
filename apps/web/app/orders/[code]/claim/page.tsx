'use client';
import { useState } from 'react';
import { useParams } from 'next/navigation';

const TYPES = [{ k: 'damage', t: 'ضرر' }, { k: 'delay', t: 'تأخير' }, { k: 'loss', t: 'فقدان' }, { k: 'other', t: 'أخرى' }];
const ZONES = [{ k: 'front_bumper', t: 'الصدام الأمامي' }, { k: 'rear_bumper', t: 'الصدام الخلفي' }, { k: 'front_left_door', t: 'باب أمامي أيسر' }, { k: 'rear_right_door', t: 'باب خلفي أيمن' }, { k: 'hood', t: 'غطاء المحرك' }, { k: 'roof', t: 'السقف' }];
const CARD = { background: '#FFFFFF', border: '1px solid #E6E4DE', borderRadius: 20, padding: 18 } as const;
const chip = (on: boolean, danger = false) => ({ padding: '9px 14px', borderRadius: 10, cursor: 'pointer', fontFamily: 'inherit', fontSize: 13.5, fontWeight: 600, border: on ? 0 : '1px solid #CFCBC0', background: on ? (danger ? '#912018' : '#0F5C4D') : '#FFFFFF', color: on ? '#FFFFFF' : '#34424C' });

export default function AppClaimPage() {
  const code = String(useParams().code ?? '');
  const [type, setType] = useState('damage');
  const [zones, setZones] = useState<Record<string, boolean>>({});
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    setBusy(true); setError(null);
    try {
      const res = await fetch(`/api/v1/money/claims/open/${code}`, {
        method: 'POST', headers: { 'content-type': 'application/json' }, credentials: 'include',
        body: JSON.stringify({ type, description, zones: ZONES.filter((z) => zones[z.k]).map((z) => z.k), requestedMinor: Math.round(Number(amount || 0) * 100) }),
      });
      if (!res.ok) throw new Error((await res.json().catch(() => ({})))?.error ?? `HTTP ${res.status}`);
      window.location.href = '/orders';
    } catch (e) { setError((e as Error).message); setBusy(false); }
  }
  const ready = description.trim() && Number(amount) > 0;

  return (
    <div dir="rtl" style={{ fontFamily: "'IBM Plex Sans Arabic', sans-serif", background: '#F6F4EF', minHeight: '100vh', color: '#0E1B24' }}>
      <div style={{ maxWidth: 420, margin: '0 auto', padding: '24px 18px 60px', display: 'flex', flexDirection: 'column', gap: 14 }}>
        <a href={`/orders/${code}`} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: '#5A6670', textDecoration: 'none', fontSize: 14 }}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden="true"><path d="M9 6l6 6-6 6" /></svg>
          الطلب
        </a>
        <h1 style={{ margin: 0, fontFamily: "'Readex Pro', sans-serif", fontSize: 24, fontWeight: 600 }}>فتح مطالبة</h1>
        <span style={{ fontSize: 12.5, color: '#6A747C' }}>تُفتح المطالبة خلال 48 ساعة من التسليم بمقارنة صور الاستلام والتسليم.</span>

        <section style={{ ...CARD, display: 'flex', flexDirection: 'column', gap: 10 }}>
          <b style={{ fontSize: 15 }}>نوع المطالبة</b>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>{TYPES.map((t) => <button key={t.k} onClick={() => setType(t.k)} style={chip(type === t.k)}>{t.t}</button>)}</div>
        </section>

        {type === 'damage' ? (
          <section style={{ ...CARD, display: 'flex', flexDirection: 'column', gap: 10 }}>
            <b style={{ fontSize: 15 }}>المناطق المتضررة</b>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>{ZONES.map((z) => <button key={z.k} onClick={() => setZones((s) => ({ ...s, [z.k]: !s[z.k] }))} style={chip(!!zones[z.k], true)}>{z.t}</button>)}</div>
          </section>
        ) : null}

        <section style={{ ...CARD, display: 'flex', flexDirection: 'column', gap: 10 }}>
          <label style={{ fontSize: 13, fontWeight: 600, color: '#34424C', display: 'flex', flexDirection: 'column', gap: 8 }}>
            الوصف
            <textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={3} style={{ border: '1px solid #CFCBC0', borderRadius: 12, padding: 12, fontFamily: 'inherit', fontSize: 14.5, resize: 'vertical' }} />
          </label>
          <label style={{ fontSize: 13, fontWeight: 600, color: '#34424C', display: 'flex', flexDirection: 'column', gap: 8 }}>
            المبلغ المطلوب (ر.س)
            <input dir="ltr" value={amount} onChange={(e) => setAmount(e.target.value.replace(/[^\d.]/g, ''))} style={{ height: 48, border: '1px solid #CFCBC0', borderRadius: 12, padding: '0 14px', fontFamily: "'Readex Pro', sans-serif", fontSize: 16, textAlign: 'right' }} />
          </label>
        </section>

        {error ? <span style={{ color: '#912018', fontSize: 13 }}>{error}</span> : null}
        <button onClick={submit} disabled={busy || !ready} style={{ height: 54, borderRadius: 16, border: 0, background: ready ? '#0F5C4D' : '#E6E4DE', color: ready ? '#FFFFFF' : '#5A6670', fontFamily: 'inherit', fontWeight: 700, fontSize: 16, cursor: ready ? 'pointer' : 'not-allowed' }}>{busy ? '…' : 'إرسال المطالبة'}</button>
      </div>
    </div>
  );
}
