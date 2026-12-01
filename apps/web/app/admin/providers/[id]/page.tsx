import { Topbar } from '@caraj/ui';
import { apiGet } from '@/lib/api';
import { hrefFor } from '@/lib/routes';
import { ErrorBox } from '@/components/admin/AdminShell';
import { ProviderReview, type Application } from '@/components/admin/ProviderReview';

export default async function AdminApplicationDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  let app: Application | null = null;
  let error: string | null = null;
  try {
    app = await apiGet<Application>(`/admin/providers/${id}`);
  } catch (e) {
    error = (e as Error).message;
  }
  return (
    <>
      <Topbar section="المزوّدون" page="مراجعة طلب التأهيل" resolveHref={hrefFor} />
      <main style={{ padding: '28px 32px', display: 'flex', flexDirection: 'column', gap: 20 }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <a href="/admin/providers" style={{ color: '#5A6670', textDecoration: 'none', fontSize: 14 }}>‹ طلبات التأهيل</a>
          <h1 style={{ margin: 0, fontFamily: "'Readex Pro', sans-serif", fontSize: 26, fontWeight: 600 }}>مراجعة طلب التأهيل</h1>
        </div>
        {error || !app ? <ErrorBox message={error ?? 'تعذّر العثور على الطلب.'} /> : <ProviderReview app={app} />}
      </main>
    </>
  );
}
