'use client';

import { useState } from 'react';

interface Pending { id: string; amount_minor: string | number; at: string; lot_code: string; current_bid_minor?: string | number; lot_status: string; make_text?: string; year?: number; placed_by_name?: string }
const sar = (m?: string | number) => (m ? `${(Number(m) / 100).toLocaleString('en-US')} ر.س` : '—');

export function BidApprovals({ initial }: { initial: Pending[] }) {
  const [rows, setRows] = useState(initial);
  const [note, setNote] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  const decide = async (id: string, approve: boolean) => {
    setBusy(id); setMsg(null);
    try {
      const r = await fetch(`/api/auctions/bid-approvals/${id}/decide`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ approve, note: note[id] }) });
      const d = await r.json();
      if (r.ok) { setRows((rs) => rs.filter((x) => x.id !== id)); setMsg(approve ? 'اعتُمدت المزايدة ✓' : 'رُفضت المزايدة'); }
      else setMsg(d.error === 'reason_required' ? 'اكتب سبب الرفض' : d.error ?? 'تعذّر');
    } finally { setBusy(null); }
  };

  if (!rows.length) return <div style={{ background: '#FFFFFF', border: '1px solid #E6E4DE', borderRadius: 16, padding: 28, textAlign: 'center', color: '#6A747C' }}>{msg ?? 'لا مزايدات بانتظار الاعتماد.'}</div>;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      {msg ? <div style={{ fontSize: 13.5, color: '#0B4539', fontWeight: 600 }}>{msg}</div> : null}
      {rows.map((b) => (
        <section key={b.id} style={{ background: '#FFFFFF', border: '1px solid #E6E4DE', borderRadius: 16, padding: 20, display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <div>
              <b style={{ fontSize: 15 }}>{[b.make_text, b.year].filter(Boolean).join(' ')}</b> <span dir="ltr" style={{ color: '#5A6670', fontFamily: "'Readex Pro', sans-serif" }}>{b.lot_code}</span>
              <br /><span style={{ fontSize: 12.5, color: '#5A6670' }}>قدّمها {b.placed_by_name ?? '—'}{b.lot_status !== 'live' ? ' · انتهى اللوت' : ''}</span>
            </div>
            <div style={{ textAlign: 'left' }}><span style={{ fontSize: 12.5, color: '#5A6670' }}>قيمة المزايدة</span><br /><b style={{ fontFamily: "'Readex Pro', sans-serif", fontSize: 20, color: '#6B2C85' }}>{sar(b.amount_minor)}</b></div>
          </div>
          <span style={{ fontSize: 13, color: '#5A6670' }}>أعلى مزايدة حالية على اللوت: {sar(b.current_bid_minor)}. تتجاوز هذه المزايدة حدّ الاعتماد (100,000 ر.س) وتحتاج موافقة معتمد الشركة.</span>
          <input value={note[b.id] ?? ''} onChange={(e) => setNote((n) => ({ ...n, [b.id]: e.target.value }))} placeholder="سبب الرفض (مطلوب للرفض)" style={{ height: 42, border: '1px solid #CFCBC0', borderRadius: 10, padding: '0 12px', fontFamily: 'inherit', fontSize: 13.5 }} />
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button onClick={() => decide(b.id, true)} disabled={busy === b.id || b.lot_status !== 'live'} style={{ height: 42, padding: '0 18px', borderRadius: 10, border: 0, background: '#0F5C4D', color: '#FFFFFF', fontWeight: 700, fontSize: 14, cursor: 'pointer', fontFamily: 'inherit', opacity: b.lot_status !== 'live' ? 0.5 : 1 }}>اعتماد المزايدة</button>
            <button onClick={() => decide(b.id, false)} disabled={busy === b.id} style={{ height: 42, padding: '0 16px', borderRadius: 10, border: '1px solid #E8B4A8', background: '#FFFFFF', color: '#912018', fontWeight: 700, fontSize: 14, cursor: 'pointer', fontFamily: 'inherit' }}>رفض</button>
          </div>
        </section>
      ))}
    </div>
  );
}
