import { Topbar } from '@caraj/ui';
import { apiGet } from '@/lib/api';
import { hrefFor } from '@/lib/routes';
import { ErrorBox } from '@/components/admin/AdminShell';
import { AdminBillingBoard, type Fee, type Seq } from '@/components/admin/AdminBillingBoard';

export default async function AdminBillingPage() {
  let fees: Fee[] = [];
  let seqs: Seq[] = [];
  let error: string | null = null;
  try {
    [fees, seqs] = await Promise.all([
      apiGet<Fee[]>('/pricing/platform-fees'),
      apiGet<Seq[]>('/admin/money/code-sequences'),
    ]);
  } catch (e) {
    error = (e as Error).message;
  }

  return (
    <>
      <Topbar section="إعدادات المنصة" page="رسوم المزوّدين وترقيم المعرّفات" resolveHref={hrefFor} />
      {error ? <main style={{ padding: '28px 32px' }}><ErrorBox message={error} /></main> : <AdminBillingBoard fees={fees} seqs={seqs} />}
    </>
  );
}
