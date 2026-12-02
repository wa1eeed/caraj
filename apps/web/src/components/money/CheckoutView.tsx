'use client';
import { useState } from 'react';

const sar = (m: number) => (m / 100).toLocaleString('en-US', { minimumFractionDigits: 2 });

export function CheckoutView({ code, title, subtitle, priceMinor, vatMinor, totalMinor, walletMinor }: { code: string; title: string; subtitle: string; priceMinor: number; vatMinor: number; totalMinor: number; walletMinor: number }) {
  const [method, setMethod] = useState<'card' | 'wallet'>('card');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const walletCovers = walletMinor >= totalMinor;

  async function pay() {
    setBusy(true); setError(null);
    try {
      const body = method === 'wallet' ? { method: 'wallet', walletPartMinor: totalMinor } : { method: 'card' };
      const res = await fetch(`/api/v1/money/checkout/${code}`, { method: 'POST', headers: { 'content-type': 'application/json' }, credentials: 'include', body: JSON.stringify(body) });
      if (!res.ok) throw new Error((await res.json().catch(() => ({})))?.error ?? `HTTP ${res.status}`);
      window.location.href = `/orders/${code}`;
    } catch (e) { setError((e as Error).message); setBusy(false); }
  }

  const CARD = { background: '#FFFFFF', border: '1px solid #E6E4DE', borderRadius: 20, padding: 18 } as const;
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <section style={{ ...CARD }}>
        <b style={{ fontFamily: "'Readex Pro', sans-serif", fontSize: 17 }}>{title}</b>
        <div style={{ fontSize: 13, color: '#6A747C', marginTop: 4 }}>{subtitle}</div>
      </section>

      <section style={{ ...CARD, display: 'flex', flexDirection: 'column', gap: 8 }}>
        <Row k="الخدمة" v={sar(priceMinor)} />
        <Row k="ضريبة القيمة المضافة 15%" v={sar(vatMinor)} />
        <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1px solid #EEECE6', paddingTop: 8, fontWeight: 700 }}>
          <span>الإجمالي</span><b style={{ fontFamily: "'Readex Pro', sans-serif", fontSize: 17 }}>{sar(totalMinor)} ر.س</b>
        </div>
      </section>

      <section style={{ ...CARD, display: 'flex', flexDirection: 'column', gap: 10 }}>
        <b style={{ fontSize: 15 }}>طريقة الدفع</b>
        <button onClick={() => setMethod('card')} style={pm(method === 'card')}>
          <span>بطاقة ••• 4040</span><span>{method === 'card' ? '✓' : ''}</span>
        </button>
        <button onClick={() => walletCovers && setMethod('wallet')} disabled={!walletCovers} style={{ ...pm(method === 'wallet'), opacity: walletCovers ? 1 : 0.5 }}>
          <span>المحفظة · {sar(walletMinor)} ر.س{walletCovers ? '' : ' (رصيد غير كافٍ)'}</span><span>{method === 'wallet' ? '✓' : ''}</span>
        </button>
      </section>

      {error ? <span style={{ color: '#912018', fontSize: 13 }}>{error}</span> : null}
      <button onClick={pay} disabled={busy} style={{ height: 54, borderRadius: 16, border: 0, background: '#0F5C4D', color: '#FFFFFF', fontFamily: 'inherit', fontWeight: 700, fontSize: 16, cursor: 'pointer' }}>{busy ? '…' : `ادفع ${sar(totalMinor)} ر.س`}</button>
      <span style={{ fontSize: 11.5, color: '#8696A1', textAlign: 'center' }}>يُحجز المبلغ لدى كراج حتى تأكيد التسليم.</span>
    </div>
  );
}
const pm = (on: boolean) => ({ height: 52, borderRadius: 12, cursor: 'pointer', fontFamily: 'inherit', fontSize: 14, fontWeight: 600, display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0 16px', border: on ? '2px solid #0F5C4D' : '1px solid #CFCBC0', background: on ? '#F1F7F4' : '#FFFFFF', color: '#0E1B24' } as const);
function Row({ k, v }: { k: string; v: string }) {
  return <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13.5 }}><span style={{ color: '#6A747C' }}>{k}</span><span style={{ fontFamily: "'Readex Pro', sans-serif" }}>{v} ر.س</span></div>;
}
