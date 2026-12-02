'use client';
import { useState } from 'react';

const sar = (m: number) => (m / 100).toLocaleString('en-US');

export function BidPanel({ code, currentMinor, startMinor, incrementMinor, live }: { code: string; currentMinor: number; startMinor: number; incrementMinor: number; live: boolean }) {
  const minNext = currentMinor ? currentMinor + incrementMinor : startMinor;
  const [amount, setAmount] = useState(minNext / 100);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  async function bid() {
    setBusy(true); setError(null); setMsg(null);
    try {
      const res = await fetch(`/api/v1/auctions/lots/${code}/bid`, { method: 'POST', headers: { 'content-type': 'application/json' }, credentials: 'include', body: JSON.stringify({ amountMinor: Math.round(amount * 100) }) });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(body?.error === 'exceeds_cap' ? `يتجاوز حدّك (${sar(body.capMinor)} ر.س)` : body?.error === 'bid_too_low' ? `أقل مزايدة ${sar(body.minNextMinor)} ر.س` : body?.error ?? `HTTP ${res.status}`);
      setMsg(body.needsApproval ? 'مزايدتك بانتظار اعتماد المدير المالي' : 'أنت الأعلى الآن');
      setTimeout(() => window.location.reload(), 800);
    } catch (e) { setError((e as Error).message); setBusy(false); }
  }

  if (!live) return <div style={{ background: '#F0EEE8', borderRadius: 16, padding: 18, textAlign: 'center', color: '#5A6670', fontWeight: 600 }}>المزايدة مغلقة على هذا اللوت.</div>;

  return (
    <div style={{ background: '#FFFFFF', border: '1px solid #E6E4DE', borderRadius: 20, padding: 18, display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span style={{ fontSize: 13, color: '#6A747C' }}>أعلى مزايدة</span>
        <b style={{ fontFamily: "'Readex Pro', sans-serif", fontSize: 22, color: '#6B2C85' }}>{sar(currentMinor || startMinor)} ر.س</b>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <button onClick={() => setAmount((a) => Math.max(minNext / 100, a - incrementMinor / 100))} style={{ width: 48, height: 48, borderRadius: 12, border: '1px solid #CFCBC0', background: '#FFFFFF', fontSize: 22, cursor: 'pointer' }}>−</button>
        <input dir="ltr" value={amount} onChange={(e) => setAmount(Number(e.target.value.replace(/[^\d]/g, '')) || 0)} style={{ flex: 1, height: 48, border: '1px solid #CFCBC0', borderRadius: 12, textAlign: 'center', fontFamily: "'Readex Pro', sans-serif", fontSize: 18 }} />
        <button onClick={() => setAmount((a) => a + incrementMinor / 100)} style={{ width: 48, height: 48, borderRadius: 12, border: '1px solid #CFCBC0', background: '#FFFFFF', fontSize: 22, cursor: 'pointer' }}>+</button>
      </div>
      <span style={{ fontSize: 12, color: '#8696A1', textAlign: 'center' }}>أقل مزايدة: {sar(minNext)} ر.س · الزيادة {sar(incrementMinor)} ر.س</span>
      {error ? <span style={{ color: '#912018', fontSize: 13 }}>{error}</span> : null}
      {msg ? <span style={{ color: '#0B4539', fontSize: 13, fontWeight: 600 }}>{msg}</span> : null}
      <button onClick={bid} disabled={busy || amount * 100 < minNext} style={{ height: 54, borderRadius: 16, border: 0, background: '#6B2C85', color: '#FFFFFF', fontFamily: 'inherit', fontWeight: 700, fontSize: 16, cursor: 'pointer' }}>{busy ? '…' : `زايد بـ ${sar(amount * 100)} ر.س`}</button>
    </div>
  );
}
