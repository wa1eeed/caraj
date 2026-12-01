'use client';
import { DataTable, Plate, StatusPill, type Column, type PillTone, type PlateType } from '@caraj/ui';

export interface Vehicle {
  code: string;
  make?: string;
  model?: string;
  trim?: string;
  year?: number;
  color?: string;
  vin?: string;
  plate_letters?: string;
  plate_digits?: string;
  plate_type?: string;
  status: string;
}

const STATUS: Record<string, { label: string; tone: PillTone }> = {
  with_owner: { label: 'لدى المالك', tone: 'neutral' },
  in_transit: { label: 'قيد النقل', tone: 'info' },
  in_warehouse: { label: 'في المستودع', tone: 'info' },
  at_assessment: { label: 'عند التقدير', tone: 'purple' },
  in_auction: { label: 'في مزاد', tone: 'purple' },
  sold: { label: 'مُباع', tone: 'success' },
};
const plateType = (t?: string): PlateType => (t === 'transport' ? 'transport' : t === 'truck' ? 'truck' : 'private');

export function VehiclesTable({ rows }: { rows: Vehicle[] }) {
  const columns: Column<Vehicle>[] = [
    {
      key: 'plate',
      header: 'اللوحة',
      render: (r) => (r.plate_letters ? <Plate letters={r.plate_letters} digits={r.plate_digits ?? ''} type={plateType(r.plate_type)} width={100} /> : '—'),
    },
    { key: 'code', header: 'المعرّف', render: (r) => <span dir="ltr" style={{ fontFamily: "'Readex Pro', sans-serif", letterSpacing: 1 }}>{r.code}</span> },
    { key: 'vehicle', header: 'المركبة', render: (r) => [r.make, r.model, r.trim, r.year].filter(Boolean).join(' ') },
    { key: 'vin', header: 'رقم الهيكل', render: (r) => <span dir="ltr">{r.vin ?? '—'}</span> },
    { key: 'status', header: 'الحالة', render: (r) => <StatusPill toneName={STATUS[r.status]?.tone ?? 'neutral'}>{STATUS[r.status]?.label ?? r.status}</StatusPill> },
  ];
  return <DataTable columns={columns} rows={rows} getRowKey={(r) => r.code} />;
}
