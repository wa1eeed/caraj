'use client';
import { useState } from 'react';

export interface Task {
  code: string;
  status: string;
  customer_kind?: string;
  customer_name_snapshot?: string | null;
  make?: string;
  model?: string;
  year?: number;
  from_label?: string | null;
  to_label?: string | null;
}
const STATUS: Record<string, { t: string; bg: string; fg: string }> = {
  assigned: { t: 'التالية', bg: '#F0EEE8', fg: '#34424C' },
  in_progress: { t: 'الآن', bg: '#F2B33D', fg: '#0B1620' },
  delivered: { t: 'بانتظار التأكيد', bg: '#E7EEFA', fg: '#1D4A8C' },
};

export function DriverTasksList({ tasks }: { tasks: Task[] }) {
  const [online, setOnline] = useState(true);
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h1 style={{ margin: 0, fontFamily: "'Readex Pro', sans-serif", fontSize: 24, fontWeight: 600, color: '#FFFFFF' }}>مهامي</h1>
        <button onClick={() => setOnline(!online)} style={{ height: 38, padding: '0 12px', borderRadius: 999, border: 0, fontFamily: 'inherit', fontWeight: 700, fontSize: 13, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6, background: online ? '#173B33' : '#2A3B47', color: online ? '#BFE3D5' : '#A9B6BF' }}>
          <span style={{ width: 8, height: 8, borderRadius: '50%', background: online ? '#3FB68B' : '#8FA1AD' }} />
          {online ? 'متصل' : 'غير متصل'}
        </button>
      </div>
      {tasks.length === 0 ? (
        <div style={{ background: '#13222B', borderRadius: 18, padding: 28, textAlign: 'center', color: '#8FA1AD' }}>لا مهام حالياً.</div>
      ) : (
        tasks.map((t) => {
          const st = STATUS[t.status] ?? STATUS.assigned;
          return (
            <a key={t.code} href={`/driver/${t.code}`} style={{ textDecoration: 'none' }}>
              <div style={{ background: '#13222B', border: '1px solid #223742', borderRadius: 18, padding: 16, display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <b style={{ fontSize: 14, color: '#FFFFFF' }} dir="ltr">{t.code}</b>
                    {t.customer_kind === 'individual' ? <span style={{ fontSize: 10.5, fontWeight: 700, color: '#E3C9F0', background: '#3A2748', borderRadius: 999, padding: '2px 7px' }}>عميل فرد</span> : null}
                  </div>
                  <span style={{ fontSize: 11.5, fontWeight: 700, borderRadius: 999, padding: '3px 9px', background: st.bg, color: st.fg }}>{st.t}</span>
                </div>
                <span style={{ fontSize: 13.5, color: '#C3CDD4' }}>{[t.make, t.model, t.year].filter(Boolean).join(' ')}</span>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12.5, color: '#8FA1AD' }}>
                  <span>{t.from_label}</span>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#F2B33D" strokeWidth={2} aria-hidden="true"><path d="M15 6l-6 6 6 6" /></svg>
                  <span>{t.to_label}</span>
                </div>
              </div>
            </a>
          );
        })
      )}
    </div>
  );
}
