import { Topbar } from '@caraj/ui';
import { apiGet } from '@/lib/api';
import { hrefFor } from '@/lib/routes';
import { ErrorBox } from '@/components/admin/AdminShell';
import { OrderDetailView, type OrderDetail } from '@/components/orders/OrderDetailView';

export default async function AdminOrderDetailPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  let o: OrderDetail | null = null;
  let error: string | null = null;
  try {
    o = await apiGet<OrderDetail>(`/admin/orders/${code}`);
  } catch (e) {
    error = (e as Error).message;
  }
  return (
    <>
      <Topbar section="العمليات" page="تفاصيل الطلب" resolveHref={hrefFor} />
      <main style={{ padding: '28px 32px', display: 'flex', flexDirection: 'column', gap: 20 }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <a href="/admin/orders" style={{ color: '#5A6670', textDecoration: 'none', fontSize: 14 }}>‹ كل الطلبات</a>
          <h1 style={{ margin: 0, fontFamily: "'Readex Pro', sans-serif", fontSize: 26, fontWeight: 600 }} dir="ltr">{code}</h1>
        </div>
        {error || !o ? <ErrorBox message={error ?? 'تعذّر العثور على الطلب.'} /> : <OrderDetailView o={o} />}
      </main>
    </>
  );
}
