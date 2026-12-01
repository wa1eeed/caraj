'use client';
import { useState } from 'react';

const sar = (m: number) => (m / 100).toLocaleString('en-US', { minimumFractionDigits: (m / 100) % 1 ? 2 : 0 });
const REASONS = ['تغيّرت خطتي', 'وجدت خياراً أفضل', 'تأخّر الموعد', 'سبب آخر'];

export function CancelOrder({ code, feeMinor, refundMinor, cancellable }: { code: string; feeMinor: number; refundMinor: number; cancellable: boolean }) {
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function confirm() {
    setBusy(true); setError(null);
    try {
      const res = await fetch(`/api/v1/orders/${code}/cancel`, { method: 'POST', headers: { 'content-type': 'application/json' }, credentials: 'include', body: JSON.stringify({ reason }) });
      if (!res.ok) throw new Error((await res.json().catch(() => ({})))?.error ?? `HTTP ${res.status}`);
      window.location.href = '/orders';
    } catch (e) { setError((e as Error).message); setBusy(false); }
  }

  if (!cancellable) {
    return <div style={{ background: '#FFFFFF', borderRadius: 20, border: '1px solid #E6E4DE', padding: 24, textAlign: 'center', color: '#6A747C' }}>لا يمكن إلغاء هذا الطلب في حالته الحالية.</div>;
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div style={{ background: '#FFFFFF', borderRadius: 20, border: '1px solid #E6E4DE', padding: 20, display: 'flex', flexDirection: 'column', gap: 10 }}>
        <b style={{ fontSize: 15 }}>سياسة الإلغاء لهذا الطلب</b>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14 }}>
          <span style={{ color: '#6A747C' }}>رسوم الإلغاء الآن</span>
          <b style={{ fontFamily: "'Readex Pro', sans-serif", color: feeMinor ? '#912018' : '#0B4539' }}>{feeMinor ? `${sar(feeMinor)} ر.س` : 'مجاني'}</b>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14, borderTop: '1px solid #F0EEE8', paddingTop: 10 }}>
          <span style={{ color: '#6A747C' }}>يُعاد إليك</span>
          <b style={{ fontFamily: "'Readex Pro', sans-serif" }}>{sar(refundMinor)} ر.س</b>
        </div>
      </div>

      <div style={{ background: '#FFFFFF', borderRadius: 20, border: '1px solid #E6E4DE', padding: 20, display: 'flex', flexDirection: 'column', gap: 10 }}>
        <b style={{ fontSize: 15 }}>لماذا تلغي؟</b>
        {REASONS.map((r) => (
          <button key={r} onClick={() => setReason(r)} style={{ textAlign: 'right', border: `1px solid ${reason === r ? '#0F5C4D' : '#E6E4DE'}`, background: reason === r ? '#F1F7F4' : '#FFFFFF', borderRadius: 12, padding: '12px 14px', fontFamily: 'inherit', fontSize: 14, cursor: 'pointer', color: '#0E1B24' }}>{r}</button>
        ))}
      </div>

      {error ? <span style={{ color: '#912018', fontSize: 13 }}>{error}</span> : null}
      <div style={{ display: 'flex', gap: 10 }}>
        <a href={`/orders/${code}`} style={{ flex: 1, height: 52, borderRadius: 14, border: '1px solid #CFCBC0', background: '#FFFFFF', color: '#0E1B24', display: 'flex', alignItems: 'center', justifyContent: 'center', textDecoration: 'none', fontWeight: 700, fontSize: 15 }}>تراجع</a>
        <button onClick={confirm} disabled={busy || !reason} style={{ flex: 1, height: 52, borderRadius: 14, border: 0, background: reason ? '#912018' : '#E6E4DE', color: reason ? '#FFFFFF' : '#5A6670', fontFamily: 'inherit', fontWeight: 700, fontSize: 15, cursor: reason ? 'pointer' : 'not-allowed' }}>تأكيد الإلغاء</button>
      </div>
    </div>
  );
}
