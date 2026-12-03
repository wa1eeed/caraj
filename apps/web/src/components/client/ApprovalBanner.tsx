'use client';

import { useState } from 'react';

export interface Approval { id: string; subject: string; subject_code?: string | null; amount_minor?: string | number | null }
const sar = (m?: string | number | null) => (m ? `${Math.round(Number(m) / 100).toLocaleString('en-US')} ر.س` : '—');

export function ApprovalBanner({ approval }: { approval: Approval }) {
  const [state, setState] = useState<'pending' | 'done'>('pending');
  const [busy, setBusy] = useState(false);

  const decide = async () => {
    setBusy(true);
    try {
      const r = await fetch(`/api/company/approvals/${approval.id}/decide`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ decision: 'approved' }) });
      if (r.ok) setState('done');
    } finally { setBusy(false); }
  };

  if (state === 'done') {
    return <section style={{ background: '#F1F7F4', border: '1px solid #C9E2D8', borderRadius: 16, padding: '16px 20px', color: '#0B4539', fontWeight: 600 }}>تمت الموافقة على {approval.subject_code ?? 'الطلب'}.</section>;
  }
  return (
    <section style={{ background: '#FFF8F6', border: '1px solid #F0C9C3', borderRadius: 16, padding: '18px 20px', display: 'flex', flexWrap: 'wrap', gap: 14, alignItems: 'center' }}>
      <span style={{ width: 44, height: 44, borderRadius: 12, background: '#FBE4E2', color: '#912018', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden="true"><path d="M12 9v4M12 17h.01M10.3 3.9L2 18a2 2 0 001.7 3h16.6a2 2 0 001.7-3L13.7 3.9a2 2 0 00-3.4 0z" /></svg>
      </span>
      <div style={{ flex: '1 1 260px', display: 'flex', flexDirection: 'column', gap: 2 }}>
        <b>طلب بانتظار موافقتك</b>
        <span style={{ fontSize: 13, color: '#5A6670' }}><span dir="ltr" style={{ fontFamily: "'Readex Pro', sans-serif", letterSpacing: 1 }}>{approval.subject_code}</span> · {sar(approval.amount_minor)}</span>
      </div>
      <div style={{ display: 'flex', gap: 8 }}>
        <a href="/c/orders" style={{ display: 'inline-flex', alignItems: 'center', height: 42, padding: '0 14px', borderRadius: 10, border: '1px solid #DAD7CE', background: '#FFFFFF', color: '#0E1B24', textDecoration: 'none', fontWeight: 600 }}>التفاصيل</a>
        <button onClick={decide} disabled={busy} style={{ height: 42, padding: '0 16px', borderRadius: 10, border: 0, background: '#0F5C4D', color: '#FFFFFF', fontFamily: 'inherit', fontWeight: 700, cursor: 'pointer' }}>موافقة</button>
      </div>
    </section>
  );
}
