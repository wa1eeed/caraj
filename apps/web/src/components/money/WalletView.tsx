'use client';
import { useState } from 'react';

interface Move { kind: string; ref_code?: string | null; memo?: string | null; created_at: string; delta_minor: string | number }
const sar = (m: string | number) => (Number(m) / 100).toLocaleString('en-US', { minimumFractionDigits: 2 });
const KIND_AR: Record<string, string> = {
  'wallet.topup': 'شحن المحفظة', 'payment.captured': 'دفع طلب', refund: 'استرداد', 'wallet.spend': 'دفع من المحفظة',
  'claim.compensate': 'تعويض مطالبة', 'deposit.hold': 'حجز عربون', 'deposit.release': 'ردّ عربون',
};
const AMOUNTS = [10000, 25000, 50000, 100000];

export function WalletView({ balanceMinor, movements }: { balanceMinor: number; movements: Move[] }) {
  const [amount, setAmount] = useState(50000);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function topUp() {
    setBusy(true); setError(null);
    try {
      const res = await fetch('/api/v1/money/wallet/topup', { method: 'POST', headers: { 'content-type': 'application/json' }, credentials: 'include', body: JSON.stringify({ amountMinor: amount }) });
      if (!res.ok) throw new Error((await res.json().catch(() => ({})))?.error ?? `HTTP ${res.status}`);
      window.location.reload();
    } catch (e) { setError((e as Error).message); setBusy(false); }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div style={{ background: '#0B1620', color: '#FFFFFF', borderRadius: 22, padding: 24, display: 'flex', flexDirection: 'column', gap: 6 }}>
        <span style={{ fontSize: 13, color: '#C3CDD4' }}>رصيد المحفظة</span>
        <b style={{ fontFamily: "'Readex Pro', sans-serif", fontSize: 34, fontWeight: 700 }}>{sar(balanceMinor)} <span style={{ fontSize: 16, color: '#8FA1AD' }}>ر.س</span></b>
      </div>

      <section style={{ background: '#FFFFFF', border: '1px solid #E6E4DE', borderRadius: 20, padding: 18, display: 'flex', flexDirection: 'column', gap: 12 }}>
        <b style={{ fontSize: 15 }}>شحن المحفظة</b>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8 }}>
          {AMOUNTS.map((a) => (
            <button key={a} onClick={() => setAmount(a)} style={{ height: 48, borderRadius: 12, cursor: 'pointer', fontFamily: "'Readex Pro', sans-serif", fontWeight: 700, fontSize: 14, border: amount === a ? 0 : '1px solid #CFCBC0', background: amount === a ? '#0F5C4D' : '#FFFFFF', color: amount === a ? '#FFFFFF' : '#0E1B24' }}>{(a / 100).toLocaleString('en-US')}</button>
          ))}
        </div>
        {error ? <span style={{ color: '#912018', fontSize: 13 }}>{error}</span> : null}
        <button onClick={topUp} disabled={busy} style={{ height: 52, borderRadius: 14, border: 0, background: '#0F5C4D', color: '#FFFFFF', fontFamily: 'inherit', fontWeight: 700, fontSize: 16, cursor: 'pointer' }}>{busy ? '…' : `اشحن ${sar(amount)} ر.س`}</button>
      </section>

      <section style={{ background: '#FFFFFF', border: '1px solid #E6E4DE', borderRadius: 20, padding: 18, display: 'flex', flexDirection: 'column', gap: 10 }}>
        <b style={{ fontSize: 15 }}>الحركات</b>
        {movements.length === 0 ? <span style={{ fontSize: 13, color: '#6A747C' }}>لا حركات بعد.</span> : (
          movements.map((m, i) => {
            const delta = Number(m.delta_minor);
            return (
              <div key={i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 0', borderBottom: i < movements.length - 1 ? '1px solid #F0EEE8' : 0 }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                  <span style={{ fontSize: 13.5, fontWeight: 600 }}>{KIND_AR[m.kind] ?? m.kind}</span>
                  <span style={{ fontSize: 11.5, color: '#8696A1' }}>{m.ref_code ? `${m.ref_code} · ` : ''}{new Date(m.created_at).toLocaleDateString('ar')}</span>
                </div>
                <b style={{ fontFamily: "'Readex Pro', sans-serif", fontSize: 14, color: delta >= 0 ? '#0B4539' : '#912018' }}>{delta >= 0 ? '+' : '−'}{sar(Math.abs(delta))}</b>
              </div>
            );
          })
        )}
      </section>
    </div>
  );
}
