'use client';
import { useState } from 'react';
import { Plate, type PlateType } from '@caraj/ui';
import { ORDER_STATUS, money, routeLabel, vehicleLabel, sar, type Order } from '@/lib/orders';

const plateType = (t?: string): PlateType => (t === 'transport' ? 'transport' : t === 'truck' ? 'truck' : 'private');
const netMinor = (o: Order) => Number(o.price_minor ?? 0) - Number(o.platform_fee_minor ?? 0) - Number(o.platform_fee_vat_minor ?? 0);
const net = (o: Order) => `${sar(netMinor(o)).toLocaleString('en-US', { minimumFractionDigits: sar(netMinor(o)) % 1 ? 2 : 0 })} ر.س`;

const FILTERS: { k: string; t: string; match: (s: string) => boolean }[] = [
  { k: 'all', t: 'الكل', match: () => true },
  { k: 'new', t: 'بانتظار الإسناد', match: (s) => ['pending_provider', 'accepted'].includes(s) },
  { k: 'run', t: 'جارٍ', match: (s) => ['assigned', 'in_progress', 'delivered'].includes(s) },
  { k: 'done', t: 'مُسلّم', match: (s) => s === 'completed' },
  { k: 'can', t: 'ملغى', match: (s) => ['cancelled', 'rejected', 'expired'].includes(s) },
];
const TAB = (on: boolean) => ({ height: 38, padding: '0 16px', borderRadius: 999, border: `1px solid ${on ? '#0E1B24' : '#E6E4DE'}`, background: on ? '#0E1B24' : '#FFFFFF', color: on ? '#FFFFFF' : '#34424C', fontFamily: 'inherit', fontWeight: 600, fontSize: 13.5, cursor: 'pointer' });

export function TransportOrdersList({ rows }: { rows: Order[] }) {
  const [f, setF] = useState('all');
  const active = FILTERS.find((x) => x.k === f)!;
  const filtered = rows.filter((r) => active.match(r.status));

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        {FILTERS.map((x) => <button key={x.k} onClick={() => setF(x.k)} style={TAB(x.k === f)}>{x.t}</button>)}
      </div>
      {filtered.length === 0 ? (
        <div style={{ background: '#FFFFFF', border: '1px solid #E6E4DE', borderRadius: 16, padding: 28, textAlign: 'center', color: '#6A747C' }}>لا طلبات.</div>
      ) : (
        filtered.map((o) => {
          const st = ORDER_STATUS[o.status] ?? ORDER_STATUS.draft;
          const tone = { success: ['#E3EFEA', '#0B4539'], warning: ['#FDF1D6', '#6B4700'], danger: ['#FBE4E2', '#912018'], info: ['#E7EEFA', '#1D4A8C'], purple: ['#F3E8F7', '#6B2C85'], neutral: ['#F0EEE8', '#5A6670'] }[st.tone] ?? ['#F0EEE8', '#5A6670'];
          return (
            <a key={o.code} href={`/p/transport/${o.code}`} style={{ textDecoration: 'none', color: '#0E1B24' }}>
              <div style={{ background: '#FFFFFF', border: '1px solid #E6E4DE', borderRadius: 16, padding: 18, display: 'flex', gap: 16, alignItems: 'center', flexWrap: 'wrap' }}>
                {o.plate_letters ? <Plate letters={o.plate_letters} digits={o.plate_digits ?? ''} type={plateType(o.plate_type)} width={96} /> : null}
                <div style={{ flex: '999 1 220px', display: 'flex', flexDirection: 'column', gap: 3, minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <b style={{ fontSize: 15 }}>{vehicleLabel(o)}</b>
                    {o.customer_kind === 'individual' ? <span style={{ fontSize: 11, fontWeight: 700, color: '#6B2C85', background: '#F3E8F7', borderRadius: 999, padding: '2px 8px' }}>عميل فرد</span> : null}
                  </div>
                  <span style={{ fontSize: 12.5, color: '#6A747C' }}>{o.customer_name_snapshot ?? '—'} · {routeLabel(o)}</span>
                  <span style={{ fontSize: 12, color: '#8696A1' }}>السائق: {o.driver_name ?? '—'}</span>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 6 }}>
                  <span style={{ fontSize: 12, fontWeight: 700, borderRadius: 999, padding: '4px 10px', background: tone[0], color: tone[1] }}>{st.label}</span>
                  <span style={{ fontSize: 13.5, fontFamily: "'Readex Pro', sans-serif", fontWeight: 600 }}>{money(o.total_minor)}</span>
                  <span style={{ fontSize: 11.5, color: '#0B4539' }}>صافيك {net(o)}</span>
                </div>
              </div>
            </a>
          );
        })
      )}
    </div>
  );
}
