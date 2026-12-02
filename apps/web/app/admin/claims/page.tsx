import { Topbar } from '@caraj/ui';
import { apiGet } from '@/lib/api';
import { hrefFor } from '@/lib/routes';
import { ErrorBox } from '@/components/admin/AdminShell';
import { ClaimsTable, type Claim } from '@/components/money/ClaimsTable';

export default async function AdminClaimsPage() {
  let rows: Claim[] = [];
  let error: string | null = null;
  try { rows = await apiGet<Claim[]>('/admin/money/claims'); } catch (e) { error = (e as Error).message; }
  return (
    <>
      <Topbar section="العمليات" page="المطالبات" resolveHref={hrefFor} />
      <main style={{ padding: '28px 32px', display: 'flex', flexDirection: 'column', gap: 20 }}>
        <h1 style={{ margin: 0, fontFamily: "'Readex Pro', sans-serif", fontSize: 28, fontWeight: 600 }}>المطالبات</h1>
        {error ? <ErrorBox message={error} /> : <ClaimsTable rows={rows} hrefBase="/admin/claims" />}
      </main>
    </>
  );
}
