import { Topbar } from '@caraj/ui';
import { apiGet } from '@/lib/api';
import { hrefFor } from '@/lib/routes';
import { ErrorBox } from '@/components/admin/AdminShell';
import { AdminClaimsBoard, type Claim } from '@/components/admin/AdminClaimsBoard';

export default async function AdminClaimsPage() {
  let rows: Claim[] = [];
  let error: string | null = null;
  try { rows = await apiGet<Claim[]>('/admin/money/claims'); } catch (e) { error = (e as Error).message; }
  return (
    <>
      <Topbar section="العمليات" page="المطالبات والنزاعات" resolveHref={hrefFor} />
      {error ? <main style={{ padding: '28px 32px' }}><ErrorBox message={error} /></main> : <AdminClaimsBoard claims={rows} />}
    </>
  );
}
