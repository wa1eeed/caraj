'use client';
import { useState } from 'react';
import { Plate, type PlateType } from '@caraj/ui';

interface Detail {
  code: string;
  status: string;
  total_minor: string | number;
  make?: string; model?: string; year?: number;
  plate_letters?: string; plate_digits?: string; plate_type?: string;
  unit: string; qty: number; start_date: string; end_date?: string | null; auto_renew: boolean;
  package?: string | null; warehouse?: string | null; bay?: string | null; provider_name?: string;
  timeline: { type: string; at: string }[];
}
const plateType = (t?: string): PlateType => (t === 'transport' ? 'transport' : t === 'truck' ? 'truck' : 'private');
const EV_AR: Record<string, string> = { 'storage.booked': 'حجز التخزين', 'intake.done': 'فحص الدخول · 8 صور', 'exit.temporary': 'خروج مؤقت', 'exit.final': 'خروج نهائي', 'storage.extend': 'تمديد الباقة' };
const CARD = { background: '#FFFFFF', border: '1px solid #E6E4DE', borderRadius: 20, padding: 18 } as const;

export function AppStorageManage({ d }: { d: Detail }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [mode, setMode] = useState<'view' | 'extend'>('view');
  const [addQty, setAddQty] = useState(1);

  async function post(path: string, body: unknown) {
    setBusy(true); setError(null);
    try {
      const res = await fetch(`/api/v1/storage/orders/${d.code}/${path}`, { method: 'POST', headers: { 'content-type': 'application/json' }, credentials: 'include', body: JSON.stringify(body) });
      if (!res.ok) throw new Error((await res.json().catch(() => ({})))?.error ?? `HTTP ${res.status}`);
      window.location.reload();
    } catch (e) { setError((e as Error).message); setBusy(false); }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <section style={{ ...CARD, display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <div>
            <b className="t" style={{ fontFamily: "'Readex Pro', sans-serif", fontSize: 19 }}>{[d.make, d.model, d.year].filter(Boolean).join(' ')}</b>
            <div dir="ltr" style={{ fontFamily: "'Readex Pro', sans-serif", fontSize: 12.5, color: '#5A6670', letterSpacing: 1 }}>{d.code}</div>
          </div>
          {d.plate_letters ? <Plate letters={d.plate_letters} digits={d.plate_digits ?? ''} type={plateType(d.plate_type)} width={120} /> : null}
        </div>
        <span style={{ fontSize: 13, color: '#5A6670' }}>{d.provider_name}{d.warehouse ? ` · ${d.warehouse}` : ''}{d.bay ? ` · الموقع ${d.bay}` : ''}{d.package ? ` · باقة ${d.package}` : ''}</span>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, borderTop: '1px solid #F0EEE8', paddingTop: 10 }}>
          <span style={{ color: '#6A747C' }}>من {d.start_date}{d.end_date ? ` حتى ${d.end_date}` : ''}</span>
          {d.auto_renew ? <span style={{ color: '#0B4539', fontWeight: 600 }}>تجديد تلقائي</span> : null}
        </div>
      </section>

      {mode === 'view' ? (
        <section style={{ ...CARD, display: 'flex', flexDirection: 'column', gap: 10 }}>
          <b style={{ fontSize: 15 }}>ماذا تريد؟</b>
          <button onClick={() => setMode('extend')} style={{ height: 52, borderRadius: 14, border: '1px solid #CFCBC0', background: '#FFFFFF', color: '#0E1B24', fontFamily: 'inherit', fontWeight: 700, fontSize: 15, cursor: 'pointer' }}>تمديد الباقة</button>
          <button onClick={() => post('exit', { type: 'permanent', reason: 'owner_request', recipientName: 'المالك' })} disabled={busy} style={{ height: 52, borderRadius: 14, border: '1px solid #CFCBC0', background: '#FFFFFF', color: '#0E1B24', fontFamily: 'inherit', fontWeight: 700, fontSize: 15, cursor: 'pointer' }}>أستلمها بنفسي</button>
          <a href="/transport" style={{ height: 52, borderRadius: 14, border: '1px solid #CFCBC0', background: '#FFFFFF', color: '#0E1B24', display: 'flex', alignItems: 'center', justifyContent: 'center', textDecoration: 'none', fontWeight: 700, fontSize: 15 }}>سلّمها لي (نقل)</a>
        </section>
      ) : (
        <section style={{ ...CARD, display: 'flex', flexDirection: 'column', gap: 12 }}>
          <b style={{ fontSize: 15 }}>تمديد الباقة</b>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontSize: 14, color: '#34424C' }}>المدة الإضافية</span>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <button onClick={() => setAddQty((q) => Math.max(1, q - 1))} style={{ width: 40, height: 40, borderRadius: 12, border: '1px solid #CFCBC0', background: '#FFFFFF', fontSize: 20, cursor: 'pointer' }}>−</button>
              <b style={{ fontFamily: "'Readex Pro', sans-serif", fontSize: 16, minWidth: 70, textAlign: 'center' }}>{addQty} {d.unit === 'month' ? 'شهر' : 'يوم'}</b>
              <button onClick={() => setAddQty((q) => q + 1)} style={{ width: 40, height: 40, borderRadius: 12, border: '1px solid #CFCBC0', background: '#FFFFFF', fontSize: 20, cursor: 'pointer' }}>+</button>
            </div>
          </div>
          <div style={{ display: 'flex', gap: 10 }}>
            <button onClick={() => setMode('view')} style={{ flex: 1, height: 50, borderRadius: 14, border: '1px solid #CFCBC0', background: '#FFFFFF', color: '#34424C', fontFamily: 'inherit', fontWeight: 700, cursor: 'pointer' }}>رجوع</button>
            <button onClick={() => post('extend', { addQty })} disabled={busy} style={{ flex: 1, height: 50, borderRadius: 14, border: 0, background: '#0F5C4D', color: '#FFFFFF', fontFamily: 'inherit', fontWeight: 700, cursor: 'pointer' }}>الدفع والتمديد</button>
          </div>
        </section>
      )}

      {d.timeline.length ? (
        <section style={{ ...CARD, display: 'flex', flexDirection: 'column', gap: 8 }}>
          <b style={{ fontSize: 15 }}>آخر ما حدث</b>
          {d.timeline.slice(0, 6).map((e, i) => (
            <div key={i} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5 }}>
              <span>{EV_AR[e.type] ?? e.type}</span>
              <span style={{ color: '#6A747C' }}>{new Date(e.at).toLocaleDateString('ar')}</span>
            </div>
          ))}
        </section>
      ) : null}

      {error ? <span style={{ color: '#912018', fontSize: 13 }}>{error}</span> : null}
    </div>
  );
}
