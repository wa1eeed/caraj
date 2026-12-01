import { apiGet } from '@/lib/api';
import { AdminShell, ErrorBox } from '@/components/admin/AdminShell';
import { KeyedTable, type KeyedColumn } from '@/components/admin/KeyedTable';

const CONNECTOR_COLS: KeyedColumn[] = [
  { key: 'key', header: 'الموصّل', mono: true },
  { key: 'name', header: 'الاسم' },
  { key: 'capability', header: 'القدرة', mono: true },
  { key: 'adapter', header: 'المحوّل', mono: true },
  { key: 'environment', header: 'البيئة', map: { mock: 'وهمي', sandbox: 'اختبار', production: 'إنتاج' } },
  { key: 'status', header: 'الحالة', pill: { connected: 'success', degraded: 'warning', disconnected: 'danger' }, map: { connected: 'متصل', degraded: 'متدهور', disconnected: 'غير متصل' } },
];
const LOG_COLS: KeyedColumn[] = [
  { key: 'id', header: 'المعرّف', mono: true },
  { key: 'route', header: 'المسار', mono: true },
  { key: 'connector_key', header: 'الموصّل', mono: true },
  { key: 'ok', header: 'النتيجة', pill: { true: 'success', false: 'danger' }, map: { true: 'ناجح', false: 'فشل' } },
  { key: 'status_code', header: 'الرمز', mono: true },
  { key: 'duration_ms', header: 'المدة (مل.ث)', mono: true },
  { key: 'created_at', header: 'الوقت', mono: true },
];

export default async function AdminIntegrationsPage() {
  let connectors: Record<string, unknown>[] = [];
  let logs: Record<string, unknown>[] = [];
  let error: string | null = null;
  try {
    [connectors, logs] = await Promise.all([
      apiGet<Record<string, unknown>[]>('/admin/integrations/connectors'),
      apiGet<Record<string, unknown>[]>('/admin/integrations/call-logs?limit=20'),
    ]);
  } catch (e) {
    error = (e as Error).message;
  }
  return (
    <AdminShell section="إعدادات المنصة" page="بوابة التكاملات" title="بوابة التكاملات">
      {error ? (
        <ErrorBox message={error} />
      ) : (
        <>
          <h2 style={{ margin: 0, fontSize: 17 }}>الموصّلات</h2>
          <KeyedTable columns={CONNECTOR_COLS} rows={connectors} rowKey="key" />
          <h2 style={{ margin: '12px 0 0', fontSize: 17 }}>سجل الاستدعاءات</h2>
          {logs.length ? <KeyedTable columns={LOG_COLS} rows={logs} rowKey="id" /> : <span style={{ color: '#5A6670', fontSize: 14 }}>لا استدعاءات بعد.</span>}
        </>
      )}
    </AdminShell>
  );
}
