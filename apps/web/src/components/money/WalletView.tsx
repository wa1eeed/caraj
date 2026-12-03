'use client';
import { useMemo, useState } from 'react';

interface Move { kind: string; ref_code?: string | null; memo?: string | null; created_at: string; delta_minor: string | number }
const sar = (m: number) => (Math.abs(m) / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

// Wallet movement kind → Arabic label (wf-22: stored refund/compensation balance only).
const KIND_AR: Record<string, string> = {
  'claim.compensate': 'تعويض مطالبة',
  'refund.to_wallet': 'استرداد إلغاء',
  refund: 'استرداد إلغاء',
  'wallet.spend': 'استُخدم في',
  'wallet.refund_request': 'طلب إعادة للبطاقة',
  'deposit.release': 'ردّ عربون',
  'wallet.topup': 'إضافة رصيد',
  'payment.captured': 'دفع طلب',
  'deposit.hold': 'حجز عربون',
};
const DATE_AR = (iso: string) => new Date(iso).toLocaleDateString('ar-SA-u-nu-latn', { day: 'numeric', month: 'long' });
const IN_PATH = 'M12 5v14M5 12l7 7 7-7';
const OUT_PATH = 'M12 19V5M5 12l7-7 7 7';
const TABS = [['all', 'الكل'], ['in', 'إضافات'], ['out', 'استخدامات']] as const;

export function WalletView({ balanceMinor, movements }: { balanceMinor: number; movements: Move[] }) {
  const [filter, setFilter] = useState<'all' | 'in' | 'out'>('all');
  const [requested, setRequested] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const rows = useMemo(
    () =>
      movements
        .map((m) => ({ ...m, delta: Number(m.delta_minor) }))
        .filter((m) => filter === 'all' || (filter === 'in' ? m.delta >= 0 : m.delta < 0)),
    [movements, filter],
  );

  async function refundToCard() {
    if (busy || balanceMinor <= 0) return;
    setBusy(true); setError(null);
    try {
      const res = await fetch('/api/v1/money/wallet/refund', { method: 'POST', headers: { 'content-type': 'application/json' }, credentials: 'include', body: '{}' });
      if (!res.ok) throw new Error((await res.json().catch(() => ({})))?.error ?? `HTTP ${res.status}`);
      setRequested(true);
    } catch (e) { setError((e as Error).message); } finally { setBusy(false); }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      {/* balance card */}
      <div style={{ background: '#0B1620', color: '#FFFFFF', borderRadius: 22, padding: 18, display: 'flex', flexDirection: 'column', gap: 8 }}>
        <span style={{ fontSize: 12.5, color: '#8FA1AD' }}>الرصيد المتاح</span>
        <b style={{ fontFamily: "'Readex Pro', sans-serif", fontSize: 34, fontWeight: 600 }}>{sar(balanceMinor)} ر.س</b>
        <span style={{ fontSize: 12.5, color: '#C9D3DA', lineHeight: 1.6 }}>رصيد من استردادات وتعويضات. يُستخدم في أي طلب، أو يُعاد إلى بطاقتك الأصلية.</span>
        <div style={{ display: 'flex', gap: 8 }}>
          <button onClick={refundToCard} disabled={busy || balanceMinor <= 0 || requested}
            style={{ flex: 1, height: 44, borderRadius: 14, border: 0, background: requested ? '#1E6F57' : '#F2B33D', color: requested ? '#FFFFFF' : '#0B1620', fontFamily: 'inherit', fontWeight: 700, cursor: requested || balanceMinor <= 0 ? 'default' : 'pointer', opacity: balanceMinor <= 0 && !requested ? 0.55 : 1 }}>
            {requested ? '✓ طلب الإعادة للبطاقة · 3 – 5 أيام' : busy ? '…' : 'إعادة الرصيد لبطاقتي'}
          </button>
        </div>
        {error ? <span style={{ fontSize: 12, color: '#FBB' }}>تعذّر الطلب: {error}</span> : null}
      </div>

      {/* filter tabs */}
      <div style={{ display: 'flex', gap: 6 }}>
        {TABS.map(([k, t]) => (
          <button key={k} onClick={() => setFilter(k)}
            style={{ height: 36, padding: '0 14px', borderRadius: 999, border: 0, fontFamily: 'inherit', fontSize: 13, fontWeight: 600, cursor: 'pointer', background: filter === k ? '#0B1620' : '#FFFFFF', color: filter === k ? '#FFFFFF' : '#34424C' }}>{t}</button>
        ))}
      </div>

      {/* movements */}
      <div style={{ background: '#FFFFFF', borderRadius: 20, overflow: 'hidden' }}>
        {rows.length === 0 ? (
          <div style={{ padding: '22px 14px', fontSize: 13, color: '#6A747C', textAlign: 'center' }}>لا حركات في هذا التصنيف.</div>
        ) : (
          rows.map((m, i) => {
            const isIn = m.delta >= 0;
            return (
              <div key={i} style={{ display: 'flex', gap: 12, alignItems: 'center', padding: '12px 14px', borderBottom: i < rows.length - 1 ? '1px solid #F0ECE3' : 0 }}>
                <span style={{ width: 38, height: 38, borderRadius: 12, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, background: isIn ? '#E3EFEA' : '#F0ECE3', color: isIn ? '#0F5C4D' : '#34424C' }}>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true"><path d={isIn ? IN_PATH : OUT_PATH} /></svg>
                </span>
                <span style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 2 }}>
                  <b style={{ fontSize: 13.5 }}>{KIND_AR[m.kind] ?? m.kind}{m.ref_code ? ` ${m.ref_code}` : ''}</b>
                  <span style={{ fontSize: 11.5, color: '#6A747C' }}>{m.memo ? `${m.memo} · ` : ''}{DATE_AR(m.created_at)}</span>
                </span>
                <b style={{ fontFamily: "'Readex Pro', sans-serif", fontSize: 14, fontWeight: 600, color: isIn ? '#0B6B4F' : '#0B1620', whiteSpace: 'nowrap' }} dir="ltr">{isIn ? '+ ' : '− '}{sar(m.delta)}</b>
              </div>
            );
          })
        )}
      </div>

      <span style={{ fontSize: 11.5, color: '#6A747C', lineHeight: 1.7 }}>الرصيد ليس محفظة دفع مسبق ولا يُشحن نقداً. يُعاد أي رصيد غير مستخدم لوسيلة الدفع الأصلية عند طلبك أو عند إغلاق الحساب.</span>
    </div>
  );
}
