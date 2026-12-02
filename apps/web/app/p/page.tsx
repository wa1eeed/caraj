import { Topbar } from '@caraj/ui';
import { apiGet } from '@/lib/api';
import { hrefFor } from '@/lib/routes';
import { TransportOrdersList } from '@/components/orders/TransportOrdersList';
import type { Order } from '@/lib/orders';

interface Settlement { net_minor: string | number; status: string }
const sar = (m: string | number) => (Number(m) / 100).toLocaleString('en-US');

const Kpi = ({ label, value, sub, tone }: { label: string; value: string; sub?: string; tone?: string }) => (
  <div style={{ flex: '1 1 180px', background: tone ?? '#FFFFFF', border: '1px solid #E6E4DE', borderRadius: 16, padding: 20, display: 'flex', flexDirection: 'column', gap: 4, color: tone ? '#FFFFFF' : '#0E1B24' }}>
    <span style={{ fontSize: 13, color: tone ? '#C3CDD4' : '#6A747C' }}>{label}</span>
    <b style={{ fontFamily: "'Readex Pro', sans-serif", fontSize: 26, fontWeight: 700 }}>{value}</b>
    {sub ? <span style={{ fontSize: 12, color: tone ? '#8FA1AD' : '#8696A1' }}>{sub}</span> : null}
  </div>
);

export default async function ProviderHomePage() {
  let orders: Order[] = [];
  let settlements: Settlement[] = [];
  try {
    [orders, settlements] = await Promise.all([apiGet<Order[]>('/orders?service=transport'), apiGet<Settlement[]>('/money/settlements')]);
  } catch {
    /* empty */
  }
  const incoming = orders.filter((o) => ['pending_provider', 'accepted'].includes(o.status)).length;
  const running = orders.filter((o) => ['assigned', 'in_progress', 'delivered'].includes(o.status)).length;
  const pendingNet = settlements.filter((s) => s.status !== 'paid').reduce((a, s) => a + Number(s.net_minor), 0);

  return (
    <>
      <Topbar section="الرئيسية" page="لوحة المزوّد" action="طلب يدوي" actionHref="/p/transport/new" resolveHref={hrefFor} />
      <main style={{ padding: '28px 32px', display: 'flex', flexDirection: 'column', gap: 20 }}>
        <h1 style={{ margin: 0, fontFamily: "'Readex Pro', sans-serif", fontSize: 28, fontWeight: 600 }}>لوحة المزوّد</h1>
        <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
          <Kpi label="طلبات واردة" value={String(incoming)} sub={incoming ? 'بحاجة لإجراء' : 'لا جديد'} />
          <Kpi label="قيد التنفيذ" value={String(running)} />
          <Kpi label="صافي بانتظار الدفع" value={`${sar(pendingNet)} ر.س`} tone="#0B1620" />
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h2 style={{ margin: 0, fontSize: 18, fontWeight: 700 }}>طلبات النقل</h2>
          <a href="/p/transport" style={{ fontSize: 14, color: '#0F5C4D', textDecoration: 'none', fontWeight: 600 }}>الكل ›</a>
        </div>
        <TransportOrdersList rows={orders.slice(0, 6)} />
      </main>
    </>
  );
}
