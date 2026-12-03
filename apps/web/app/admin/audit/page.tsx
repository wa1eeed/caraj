import { Topbar } from '@caraj/ui';
import { apiGet } from '@/lib/api';
import { hrefFor } from '@/lib/routes';
import { ErrorBox } from '@/components/admin/AdminShell';
import { AdminAuditLogBoard, type AuditRow } from '@/components/admin/AdminAuditLogBoard';

export default async function AdminAuditPage() {
  let rows: AuditRow[] = [];
  let error: string | null = null;
  try {
    rows = await apiGet<AuditRow[]>('/admin/audit?limit=60');
  } catch (e) {
    error = (e as Error).message;
  }
  return (
    <>
      <Topbar section="المشرف العام" page="سجل التدقيق" resolveHref={hrefFor} />
      {error ? <main style={{ padding: '28px 32px' }}><ErrorBox message={error} /></main> : <AdminAuditLogBoard rows={rows} />}
    </>
  );
}
