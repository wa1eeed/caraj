'use client';
import { DataTable, StatusPill, type PillTone, type Column } from '@caraj/ui';

interface TenantRow {
  code: string;
  name: string;
  type?: string;
  status: string;
  phone?: string;
}

const STATUS_TONE: Record<string, PillTone> = {
  active: 'success',
  pending: 'warning',
  suspended: 'danger',
  locked: 'danger',
};
const STATUS_AR: Record<string, string> = {
  active: 'نشط',
  pending: 'بانتظار المراجعة',
  suspended: 'موقوف',
  locked: 'مقفل',
};
const code = (v: string) => (
  <span dir="ltr" style={{ fontFamily: "'Readex Pro', sans-serif", letterSpacing: 1 }}>
    {v}
  </span>
);

export function TenantsTable({ rows, type, error }: { rows: TenantRow[]; type: string; error?: string | null }) {
  if (error) {
    return (
      <div style={{ padding: 24, border: '1px solid #FBE4DD', background: '#FBE4DD', color: '#912018', borderRadius: 16 }}>
        تعذّر تحميل المستأجرين — تأكّد من تشغيل الـAPI. ({error})
      </div>
    );
  }
  const columns: Column<TenantRow>[] = [
    { key: 'code', header: 'المعرّف', render: (r) => code(r.code) },
    { key: 'name', header: type === 'ind' ? 'الاسم' : 'المنشأة', render: (r) => r.name },
    ...(type === 'ind'
      ? [{ key: 'phone', header: 'الجوال', render: (r: TenantRow) => <span dir="ltr">{r.phone}</span> }]
      : [{ key: 'type', header: 'النوع', render: (r: TenantRow) => (r.type === 'provider' ? 'مزوّد' : 'شركة') }]),
    {
      key: 'status',
      header: 'الحالة',
      render: (r) => <StatusPill toneName={STATUS_TONE[r.status] ?? 'neutral'}>{STATUS_AR[r.status] ?? r.status}</StatusPill>,
    },
  ];
  return <DataTable columns={columns} rows={rows} getRowKey={(r) => r.code} />;
}
