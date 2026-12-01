import { apiGet } from '@/lib/api';
import { AdminShell, ErrorBox } from '@/components/admin/AdminShell';
import { KeyedTable, type KeyedColumn } from '@/components/admin/KeyedTable';

const COLUMNS: KeyedColumn[] = [
  { key: 'seq', header: '#', mono: true },
  { key: 'at', header: 'الوقت', mono: true },
  { key: 'actor_type', header: 'الفاعل', map: { user: 'مستخدم', admin: 'مشرف', system: 'نظام', api_key: 'مفتاح API', anonymous: 'مجهول' } },
  { key: 'category', header: 'الفئة' },
  { key: 'action', header: 'الإجراء', mono: true },
  { key: 'result', header: 'النتيجة', pill: { ok: 'success', denied: 'danger', info: 'info', error: 'danger' }, map: { ok: 'تم', denied: 'رُفض', info: 'معلومة', error: 'خطأ' } },
  { key: 'reason', header: 'السبب' },
];

export default async function AdminAuditPage() {
  let rows: Record<string, unknown>[] = [];
  let error: string | null = null;
  try {
    rows = await apiGet<Record<string, unknown>[]>('/admin/audit?limit=50');
  } catch (e) {
    error = (e as Error).message;
  }
  return (
    <AdminShell section="الدعم والرقابة" page="سجل التدقيق" title="سجل التدقيق" right={!error ? <span style={{ color: '#5A6670', fontSize: 14 }}>سلسلة غير قابلة للتعديل</span> : undefined}>
      {error ? <ErrorBox message={error} /> : <KeyedTable columns={COLUMNS} rows={rows} rowKey="seq" />}
    </AdminShell>
  );
}
