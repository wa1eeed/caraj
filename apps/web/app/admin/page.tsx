import { Topbar } from '@caraj/ui';
import { apiGet } from '@/lib/api';
import { hrefFor } from '@/lib/routes';
import { ErrorBox } from '@/components/admin/AdminShell';
import { AdminOverviewBoard, type Overview } from '@/components/admin/AdminOverviewBoard';

export default async function AdminOverviewPage() {
  let data: Overview | null = null;
  let error: string | null = null;
  try {
    data = await apiGet<Overview>('/admin/overview');
  } catch (e) {
    error = (e as Error).message;
  }
  return (
    <>
      <Topbar section="لوحة المشرف" page="نظرة عامة" resolveHref={hrefFor} />
      {error || !data ? <main style={{ padding: '28px 32px' }}><ErrorBox message={error ?? 'تعذّر تحميل النظرة العامة'} /></main> : <AdminOverviewBoard data={data} />}
    </>
  );
}
