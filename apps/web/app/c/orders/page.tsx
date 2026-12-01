import { Topbar } from '@caraj/ui';
import { apiGet } from '@/lib/api';
import { hrefFor } from '@/lib/routes';
import { ErrorBox } from '@/components/admin/AdminShell';
import { OrdersTable } from '@/components/orders/OrdersTable';
import type { Order } from '@/lib/orders';

export default async function ClientOrdersPage() {
  let rows: Order[] = [];
  let error: string | null = null;
  try {
    rows = await apiGet<Order[]>('/orders');
  } catch (e) {
    error = (e as Error).message;
  }
  return (
    <>
      <Topbar section="الطلبات" page="كل الطلبات" action="طلب جديد" actionHref="/c/orders/new" resolveHref={hrefFor} />
      <main style={{ padding: '28px 32px', display: 'flex', flexDirection: 'column', gap: 20 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
          <h1 style={{ margin: 0, fontFamily: "'Readex Pro', sans-serif", fontSize: 28, fontWeight: 600 }}>الطلبات</h1>
          {!error ? <span style={{ color: '#5A6670', fontSize: 14 }}>{rows.length} طلب</span> : null}
        </div>
        {error ? <ErrorBox message={error} /> : <OrdersTable rows={rows} hrefBase="/c/orders" />}
      </main>
    </>
  );
}
