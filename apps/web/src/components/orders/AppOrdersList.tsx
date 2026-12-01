'use client';
import { useState } from 'react';
import { ORDER_STATUS, SERVICE_AR, money, routeLabel, vehicleLabel, type Order } from '@/lib/orders';

const SERVICE_ICON: Record<string, { path: string; bg: string; fg: string }> = {
  transport: { path: 'M3 16V7h11v9M14 10h4l3 3v3h-7M7 19a2 2 0 100-4 2 2 0 000 4zM17 19a2 2 0 100-4 2 2 0 000 4z', bg: '#E7EEFA', fg: '#1D4A8C' },
  assessment: { path: 'M3 16V7h11v9M14 10h4l3 3v3h-7M7 19a2 2 0 100-4 2 2 0 000 4zM17 19a2 2 0 100-4 2 2 0 000 4z', bg: '#E7EEFA', fg: '#1D4A8C' },
  storage: { path: 'M3 10l9-6 9 6v10H3zM8 20v-6h8v6', bg: '#E3EFEA', fg: '#0F5C4D' },
  auction: { path: 'M14 5l5 5M11 8l5 5M4 20l7-7M9 6l9 9', bg: '#F3E8F7', fg: '#6B2C85' },
  ownership: { path: 'M7 16l-4-4 4-4M3 12h12M17 8l4 4-4 4', bg: '#E3EFEA', fg: '#0B4539' },
};
const ACTIVE = new Set(['pending_provider', 'awaiting_customer', 'awaiting_approval', 'accepted', 'assigned', 'in_progress', 'delivered']);
const TAB = (on: boolean) => ({ flex: 1, height: 40, borderRadius: 12, border: 0, background: on ? '#0B1620' : '#FFFFFF', color: on ? '#FFFFFF' : '#34424C', fontFamily: 'inherit', fontWeight: 700, fontSize: 14, cursor: 'pointer' });

export function AppOrdersList({ rows }: { rows: Order[] }) {
  const [f, setF] = useState<'active' | 'done'>('active');
  const filtered = rows.filter((o) => (f === 'active' ? ACTIVE.has(o.status) : !ACTIVE.has(o.status)));

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div style={{ display: 'flex', gap: 8, background: '#ECE9E1', padding: 4, borderRadius: 14 }}>
        <button onClick={() => setF('active')} style={TAB(f === 'active')}>النشطة</button>
        <button onClick={() => setF('done')} style={TAB(f === 'done')}>المكتملة</button>
      </div>
      {filtered.length === 0 ? (
        <div style={{ background: '#FFFFFF', borderRadius: 20, border: '1px solid #E6E4DE', padding: 28, textAlign: 'center', color: '#6A747C' }}>لا طلبات.</div>
      ) : (
        filtered.map((o) => {
          const ic = SERVICE_ICON[o.service] ?? SERVICE_ICON.transport;
          const st = ORDER_STATUS[o.status] ?? ORDER_STATUS.draft;
          const tone = { success: ['#E3EFEA', '#0B4539'], warning: ['#FDF1D6', '#6B4700'], danger: ['#FBE4DD', '#912018'], info: ['#E7EEFA', '#1D4A8C'], purple: ['#F3E8F7', '#6B2C85'], neutral: ['#F0EEE8', '#34424C'] }[st.tone] ?? ['#F0EEE8', '#34424C'];
          return (
            <a key={o.code} href={o.service === 'storage' ? `/storage/${o.code}` : `/orders/${o.code}`} style={{ textDecoration: 'none', color: '#0E1B24' }}>
              <div style={{ background: '#FFFFFF', borderRadius: 20, border: '1px solid #E6E4DE', boxShadow: '0 10px 24px -18px rgba(11,22,32,0.35)', padding: 16, display: 'flex', gap: 14, alignItems: 'center' }}>
                <span style={{ width: 44, height: 44, flex: '0 0 44px', borderRadius: 14, background: ic.bg, color: ic.fg, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.9} aria-hidden="true"><path d={ic.path} /></svg>
                </span>
                <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 3, minWidth: 0 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                    <b style={{ fontSize: 14.5 }}>{SERVICE_AR[o.service]} {vehicleLabel(o)}</b>
                    <span style={{ fontSize: 11.5, fontWeight: 700, borderRadius: 999, padding: '3px 9px', whiteSpace: 'nowrap', background: tone[0], color: tone[1] }}>{st.label}</span>
                  </div>
                  <span style={{ fontSize: 12.5, color: '#6A747C', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{o.provider_name} · {routeLabel(o)}</span>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 2 }}>
                    <span dir="ltr" style={{ fontFamily: "'Readex Pro', sans-serif", letterSpacing: 1, fontSize: 12, color: '#5A6670' }}>{o.code}</span>
                    <span style={{ fontSize: 13, fontFamily: "'Readex Pro', sans-serif", fontWeight: 600 }}>{money(o.total_minor)}</span>
                  </div>
                </div>
              </div>
            </a>
          );
        })
      )}
    </div>
  );
}
