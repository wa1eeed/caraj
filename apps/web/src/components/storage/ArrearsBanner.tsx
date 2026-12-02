'use client';

import { useState } from 'react';

interface Arrears { orderCode: string; inArrears: boolean; status: string | null; amountDueMinor: number; graceUntil?: string | null; dailyRateMinor: number }
const sar = (m: number) => (m / 100).toLocaleString('en-US', { minimumFractionDigits: 2 });
const LABEL: Record<string, string> = { failed: 'تعذّر التجديد', grace: 'مهلة سداد', daily_rate: 'رسوم يومية', collections: 'تحصيل' };

export function ArrearsBanner({ initial }: { initial: Arrears }) {
  const [a, setA] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  if (!a.inArrears) return null;

  const settle = async () => {
    setBusy(true); setMsg(null);
    try {
      const r = await fetch(`/api/storage/orders/${a.orderCode}/settle`, { method: 'POST' });
      const d = await r.json();
      if (r.ok) { setA({ ...a, inArrears: false }); setMsg('تم السداد ✓'); }
      else setMsg(d.error === 'insufficient_funds' ? 'رصيد المحفظة غير كافٍ — اشحن المحفظة أولاً' : d.error ?? 'تعذّر السداد');
    } finally { setBusy(false); }
  };

  return (
    <div style={{ background: '#FBE4DD', border: '1px solid #F0C4B8', borderRadius: 18, padding: 18, display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
        <b style={{ color: '#912018', fontSize: 15 }}>{a.status ? LABEL[a.status] ?? a.status : 'متأخرات'} · تجديد التخزين</b>
        <span style={{ fontFamily: "'Readex Pro', sans-serif", fontWeight: 700, color: '#912018' }}>{sar(a.amountDueMinor)} ر.س</span>
      </div>
      <span style={{ fontSize: 13, color: '#7A2318', lineHeight: 1.7 }}>
        {a.status === 'grace' && a.graceUntil ? `أمامك مهلة حتى ${a.graceUntil} قبل احتساب رسوم يومية.` : a.status === 'daily_rate' ? `يُحتسب رسم يومي ${sar(a.dailyRateMinor)} ر.س على التأخّر.` : 'سدّد المتأخرات لإتمام التجديد.'}
        {' '}لا يمكن إخراج السيارة قبل السداد.
      </span>
      {msg ? <span style={{ fontSize: 13, color: msg.includes('✓') ? '#0B4539' : '#912018', fontWeight: 600 }}>{msg}</span> : null}
      <button onClick={settle} disabled={busy} style={{ height: 46, borderRadius: 12, border: 0, background: '#0F5C4D', color: '#FFFFFF', fontFamily: 'inherit', fontWeight: 700, fontSize: 14, cursor: busy ? 'default' : 'pointer' }}>سداد المتأخرات من المحفظة</button>
    </div>
  );
}
