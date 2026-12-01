import { Topbar } from '@caraj/ui';
import { apiGet } from '@/lib/api';
import { hrefFor } from '@/lib/routes';
import { ErrorBox } from '@/components/admin/AdminShell';
import { OrderDetailView, type OrderDetail } from '@/components/orders/OrderDetailView';
import { ProviderOrderActions } from '@/components/orders/ProviderOrderActions';

interface Driver { user_id: string; name: string; status: string; online: boolean; busy?: number | null }

export default async function ProviderOrderDetailPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  let o: (OrderDetail & { offer?: { expires_at?: string } | null }) | null = null;
  let drivers: Driver[] = [];
  let error: string | null = null;
  try {
    o = await apiGet<OrderDetail & { offer?: { expires_at?: string } | null }>(`/orders/${code}`);
    drivers = await apiGet<Driver[]>('/orders/fleet/drivers');
  } catch (e) {
    error = (e as Error).message;
  }
  return (
    <>
      <Topbar section="النقل" page="تفاصيل الطلب" resolveHref={hrefFor} />
      <main style={{ padding: '28px 32px', display: 'flex', flexDirection: 'column', gap: 20 }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <a href="/p/transport" style={{ color: '#5A6670', textDecoration: 'none', fontSize: 14 }}>‹ طلبات النقل</a>
          <h1 style={{ margin: 0, fontFamily: "'Readex Pro', sans-serif", fontSize: 26, fontWeight: 600 }} dir="ltr">{code}</h1>
        </div>
        {error || !o ? (
          <ErrorBox message={error ?? 'تعذّر العثور على الطلب.'} />
        ) : (
          <OrderDetailView o={o} actions={<ProviderOrderActions code={o.code} status={o.status} offerExpiresAt={o.offer?.expires_at ?? null} drivers={drivers} />} />
        )}
      </main>
    </>
  );
}
