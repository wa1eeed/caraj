'use client';
import { useState } from 'react';
import { DataTable, Plate, StatusPill, type Column, type PlateType } from '@caraj/ui';
import { ORDER_STATUS, SERVICE_AR, money, routeLabel, vehicleLabel, type Order } from '@/lib/orders';

const plateType = (t?: string): PlateType => (t === 'transport' ? 'transport' : t === 'truck' ? 'truck' : 'private');
const fmtDate = (iso?: string | null) => {
  if (!iso) return '—';
  const d = new Date(iso);
  const M = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
  return `${d.getDate()} ${M[d.getMonth()]}`;
};

const FILTERS: { k: string; t: string; match: (s: string) => boolean }[] = [
  { k: 'all', t: 'الكل', match: () => true },
  { k: 'run', t: 'قيد التنفيذ', match: (s) => ['pending_provider', 'awaiting_customer', 'awaiting_approval', 'accepted', 'assigned', 'in_progress', 'delivered'].includes(s) },
  { k: 'done', t: 'مكتمل', match: (s) => s === 'completed' },
  { k: 'cancelled', t: 'ملغى', match: (s) => ['cancelled', 'rejected', 'expired'].includes(s) },
];
const TAB = (on: boolean) => ({ height: 38, padding: '0 16px', borderRadius: 999, border: `1px solid ${on ? '#0E1B24' : '#E6E4DE'}`, background: on ? '#0E1B24' : '#FFFFFF', color: on ? '#FFFFFF' : '#34424C', fontFamily: 'inherit', fontWeight: 600, fontSize: 13.5, cursor: 'pointer' });

export function OrdersTable({ rows, hrefBase = '/c/orders' }: { rows: Order[]; hrefBase?: string }) {
  const [f, setF] = useState('all');
  const active = FILTERS.find((x) => x.k === f)!;
  const filtered = rows.filter((r) => active.match(r.status));

  const columns: Column<Order>[] = [
    { key: 'service', header: 'الخدمة', render: (r) => <span style={{ fontSize: 12.5, fontWeight: 700, padding: '4px 10px', borderRadius: 999, background: '#F0EEE8', color: '#34424C' }}>{SERVICE_AR[r.service] ?? r.service}</span> },
    { key: 'code', header: 'المعرّف', render: (r) => <a href={`${hrefBase}/${r.code}`} dir="ltr" style={{ fontFamily: "'Readex Pro', sans-serif", letterSpacing: 1, color: '#0F5C4D', textDecoration: 'none' }}>{r.code}</a> },
    { key: 'plate', header: 'اللوحة', render: (r) => (r.plate_letters ? <Plate letters={r.plate_letters} digits={r.plate_digits ?? ''} type={plateType(r.plate_type)} width={92} /> : '—') },
    { key: 'vehicle', header: 'المركبة', render: (r) => vehicleLabel(r) || '—' },
    { key: 'route', header: 'المسار', render: (r) => <span style={{ color: '#34424C' }}>{routeLabel(r)}</span> },
    { key: 'provider', header: 'المزوّد', render: (r) => r.provider_name ?? '—' },
    { key: 'date', header: 'التاريخ', render: (r) => fmtDate(r.scheduled_at ?? r.created_at) },
    { key: 'total', header: 'الإجمالي', render: (r) => <span style={{ fontFamily: "'Readex Pro', sans-serif" }}>{money(r.total_minor)}</span> },
    { key: 'status', header: 'الحالة', render: (r) => <StatusPill toneName={ORDER_STATUS[r.status]?.tone ?? 'neutral'}>{ORDER_STATUS[r.status]?.label ?? r.status}</StatusPill> },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        {FILTERS.map((x) => (
          <button key={x.k} onClick={() => setF(x.k)} style={TAB(x.k === f)}>{x.t}</button>
        ))}
      </div>
      {filtered.length === 0 ? (
        <div style={{ background: '#FFFFFF', border: '1px solid #E6E4DE', borderRadius: 16, padding: 28, textAlign: 'center', color: '#6A747C' }}>لا طلبات في هذا التصنيف.</div>
      ) : (
        <DataTable columns={columns} rows={filtered} getRowKey={(r) => r.code} />
      )}
    </div>
  );
}
