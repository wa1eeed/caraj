import { Topbar } from '@caraj/ui';
import { apiGet } from '@/lib/api';
import { hrefFor } from '@/lib/routes';
import { ErrorBox } from '@/components/admin/AdminShell';
import { TransportOrdersList } from '@/components/orders/TransportOrdersList';
import type { Order } from '@/lib/orders';

export default async function ProviderTransportOrdersPage() {
  let rows: Order[] = [];
  let error: string | null = null;
  try {
    rows = await apiGet<Order[]>('/orders?service=transport');
  } catch (e) {
    error = (e as Error).message;
  }
  return (
    <>
      <Topbar section="النقل" page="طلبات النقل" action="طلب يدوي" actionHref="/p/transport/new" resolveHref={hrefFor} />
      <main style={{ padding: '28px 32px', display: 'flex', flexDirection: 'column', gap: 20 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
          <h1 style={{ margin: 0, fontFamily: "'Readex Pro', sans-serif", fontSize: 28, fontWeight: 600 }}>طلبات النقل</h1>
          {!error ? <span style={{ color: '#5A6670', fontSize: 14 }}>{rows.length} طلب</span> : null}
        </div>
        {error ? <ErrorBox message={error} /> : <TransportOrdersList rows={rows} />}
      </main>
    </>
  );
}
