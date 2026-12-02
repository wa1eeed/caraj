import { Topbar } from '@caraj/ui';
import { apiGet } from '@/lib/api';
import { hrefFor } from '@/lib/routes';
import { ErrorBox } from '@/components/admin/AdminShell';
import { ActivationReview } from '@/components/admin/ActivationReview';

interface Req { id: string; module: string; items: Record<string, boolean>; status: string; submitted_at?: string; provider_name?: string; provider_code?: string }

export default async function AdminAuctionsPage() {
  let requests: Req[] = [];
  let error: string | null = null;
  try {
    requests = await apiGet<Req[]>('/admin/activation/requests');
  } catch (e) {
    error = (e as Error).message;
  }
  return (
    <>
      <Topbar section="المزادات" page="طلبات التفعيل" resolveHref={hrefFor} />
      <main style={{ padding: '28px 32px', display: 'flex', flexDirection: 'column', gap: 20 }}>
        <div>
          <h1 style={{ margin: 0, fontFamily: "'Readex Pro', sans-serif", fontSize: 28, fontWeight: 600 }}>طلبات تفعيل الوحدات المرخّصة</h1>
          <p style={{ margin: '6px 0 0', color: '#5A6670' }}>راجع متطلبات كل مزوّد (الترخيص، الساحة، حساب التسويات…) ثم اعتمد التفعيل أو اطلب تعديلاً أو ارفض بسبب مكتوب.</p>
        </div>
        {error ? <ErrorBox message={error} /> : <ActivationReview initial={requests} />}
      </main>
    </>
  );
}
