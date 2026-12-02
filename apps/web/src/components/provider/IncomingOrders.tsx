'use client';

import { useEffect, useState } from 'react';

export interface Incoming {
  code: string; service: string; customer_kind: string; price_minor: string | number; scheduled_at?: string | null;
  customer_name_snapshot?: string | null; make?: string; model?: string; year?: number;
  from_label?: string; to_label?: string; expires_at?: string | null;
}

const sar = (m: string | number) => `${Math.round(Number(m) / 100).toLocaleString('en-US')} ر.س`;
const SVC: Record<string, [string, string, string, string]> = {
  // label, bg, color, icon path
  transport: ['نقل', '#E3EFEA', '#0B4539', 'M3 7h11v9H3zM14 10h4l3 3v3h-7z'],
  storage: ['تخزين', '#E7EEFA', '#1D4A8C', 'M3 10l9-6 9 6v10H3zM7 20v-6h10v6'],
  auction: ['رحلة تقدير', '#F3E8F7', '#6B2C85', 'M12 21a9 9 0 100-18 9 9 0 000 18zM12 7v5l3 2'],
  ownership: ['نقل ملكية', '#F0EEE8', '#34424C', 'M12 21a9 9 0 100-18 9 9 0 000 18z'],
};

function useCountdown(expiresAt?: string | null): string {
  // null until mounted so SSR and the first client render agree (no hydration mismatch);
  // the live value appears only after mount, where Date.now() is the client's clock.
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => { setNow(Date.now()); const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);
  if (now === null || !expiresAt) return '';
  const s = Math.floor((new Date(expiresAt).getTime() - now) / 1000);
  if (s <= 0) return 'انتهت المهلة';
  return `متبقٍ ${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

function Row({ r, onDone }: { r: Incoming; onDone: (code: string, res: 'ok' | 'no') => void }) {
  const [busy, setBusy] = useState(false);
  const [res, setRes] = useState<'ok' | 'no' | null>(null);
  const timer = useCountdown(r.expires_at);
  const overdue = timer === 'انتهت المهلة';
  const [label, bg, color, path] = SVC[r.service] ?? SVC.transport;
  const isIndividual = r.customer_kind === 'individual';

  const act = async (op: 'accept' | 'decline') => {
    setBusy(true);
    try {
      const r2 = await fetch(`/api/orders/${r.code}/${op}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(op === 'decline' ? { reason: 'اعتذار من اللوحة' } : {}) });
      if (r2.ok) { const result = op === 'accept' ? 'ok' : 'no'; setRes(result); onDone(r.code, result); }
    } finally { setBusy(false); }
  };

  return (
    <div style={{ padding: '16px 20px', borderBottom: '1px solid #F0EEE8', display: 'flex', flexWrap: 'wrap', gap: 14, alignItems: 'center' }}>
      <span style={{ width: 44, height: 44, borderRadius: 12, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, background: bg, color }}>
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden="true"><path d={path} /></svg>
      </span>
      <div style={{ flex: '1 1 260px', minWidth: 0, display: 'flex', flexDirection: 'column', gap: 4 }}>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
          <span style={{ fontFamily: "'Readex Pro', sans-serif", letterSpacing: 1, fontWeight: 600 }} dir="ltr">{r.code}</span>
          <span style={{ fontSize: 12, fontWeight: 600, color: '#5A6670', background: '#F0EEE8', borderRadius: 999, padding: '2px 8px' }}>{label}</span>
          {r.customer_name_snapshot ? <span style={{ fontSize: 12, color: '#5A6670' }}>{r.customer_name_snapshot}</span> : null}
          {isIndividual ? <span style={{ fontSize: 11.5, fontWeight: 700, color: '#6B2C85', background: '#F3E8F7', borderRadius: 999, padding: '2px 9px' }}>عميل فرد</span> : null}
        </div>
        <span style={{ fontSize: 14 }}>{[r.from_label, r.to_label].filter(Boolean).join(' ← ')}</span>
        <span style={{ fontSize: 12.5, color: '#5A6670' }}>{[[r.make, r.model, r.year].filter(Boolean).join(' '), r.scheduled_at ? new Date(r.scheduled_at).toLocaleString('ar', { day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit' }) : null].filter(Boolean).join(' · ')}</span>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 2, minWidth: 110 }}>
        <b style={{ fontSize: 16 }}>{sar(r.price_minor)}</b>
        {!res ? <span style={{ fontSize: 12, fontWeight: 600, color: overdue ? '#912018' : '#5A6670' }}>{timer}</span> : null}
      </div>
      {res ? (
        <span style={{ fontSize: 13, fontWeight: 700, padding: '8px 12px', borderRadius: 10, ...(res === 'ok' ? { background: '#E3EFEA', color: '#0B4539' } : { background: '#F0EEE8', color: '#5A6670' }) }}>{res === 'ok' ? 'مقبول · أُسند في التتبّع' : 'تم الاعتذار'}</span>
      ) : (
        <div style={{ display: 'flex', gap: 8 }}>
          <button onClick={() => act('decline')} disabled={busy} style={{ height: 42, padding: '0 14px', borderRadius: 10, border: '1px solid #DAD7CE', background: '#FFFFFF', fontFamily: 'inherit', fontWeight: 600, cursor: 'pointer' }}>اعتذار</button>
          <button onClick={() => act('accept')} disabled={busy} style={{ height: 42, padding: '0 16px', borderRadius: 10, border: 0, background: '#0F5C4D', color: '#FFFFFF', fontFamily: 'inherit', fontWeight: 700, cursor: 'pointer' }}>قبول</button>
        </div>
      )}
    </div>
  );
}

export function IncomingOrders({ initial }: { initial: Incoming[] }) {
  const [rows] = useState(initial);
  const [done, setDone] = useState<Record<string, 'ok' | 'no'>>({});
  const pending = rows.filter((r) => !done[r.code]).length;

  return (
    <section style={{ background: '#FFFFFF', border: '1px solid #E6E4DE', borderRadius: 16, overflow: 'hidden' }}>
      <div style={{ padding: '18px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #F0EEE8', flexWrap: 'wrap', gap: 8 }}>
        <h2 style={{ margin: 0, fontSize: 18 }}>طلبات واردة{pending ? ` · ${pending}` : ''}</h2>
        <span style={{ fontSize: 13, color: '#5A6670' }}>يُعاد الطلب للعميل إن لم تردّ خلال 15 دقيقة</span>
      </div>
      {rows.length ? (
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          {rows.map((r) => <Row key={r.code} r={r} onDone={(code, res) => setDone((d) => ({ ...d, [code]: res }))} />)}
        </div>
      ) : (
        <div style={{ padding: 28, textAlign: 'center', color: '#6A747C' }}>لا طلبات واردة الآن.</div>
      )}
    </section>
  );
}
