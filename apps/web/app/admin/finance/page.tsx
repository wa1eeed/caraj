import { Topbar } from '@caraj/ui';
import { apiGet } from '@/lib/api';
import { hrefFor } from '@/lib/routes';
import { ErrorBox } from '@/components/admin/AdminShell';
import { AdminFinanceBoard, type Transfer, type Settlement } from '@/components/admin/AdminFinanceBoard';

export default async function AdminFinancePage() {
  let transfers: Transfer[] = [];
  let settlements: Settlement[] = [];
  let error: string | null = null;
  try {
    [transfers, settlements] = await Promise.all([
      apiGet<Transfer[]>('/admin/money/pending-transfers'),
      apiGet<Settlement[]>('/admin/money/settlements'),
    ]);
  } catch (e) {
    error = (e as Error).message;
  }

  return (
    <>
      <Topbar section="المالية" page="المالية والتسويات" resolveHref={hrefFor} />
      {error ? <main style={{ padding: '28px 32px' }}><ErrorBox message={error} /></main> : <AdminFinanceBoard transfers={transfers} settlements={settlements} />}
    </>
  );
}
