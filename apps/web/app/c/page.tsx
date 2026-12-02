import { Topbar } from '@caraj/ui';
import { apiGet } from '@/lib/api';
import { hrefFor } from '@/lib/routes';
import { OrdersTable } from '@/components/orders/OrdersTable';
import type { Order } from '@/lib/orders';

interface Reports { byService: { service: string; total_minor: string | number }[] }
interface CC { name: string; budget_minor?: string | number | null; spent_minor: string | number }
interface Appr { id: string }
const sar = (m: string | number) => (Number(m) / 100).toLocaleString('en-US');
const ACTIVE = new Set(['pending_provider', 'awaiting_customer', 'awaiting_approval', 'accepted', 'assigned', 'in_progress', 'delivered']);

const Kpi = ({ label, value, sub }: { label: string; value: string; sub?: string }) => (
  <div style={{ flex: '1 1 180px', background: '#FFFFFF', border: '1px solid #E6E4DE', borderRadius: 16, padding: 20, display: 'flex', flexDirection: 'column', gap: 4 }}>
    <span style={{ fontSize: 13, color: '#6A747C' }}>{label}</span>
    <b style={{ fontFamily: "'Readex Pro', sans-serif", fontSize: 26, fontWeight: 700 }}>{value}</b>
    {sub ? <span style={{ fontSize: 12, color: '#8696A1' }}>{sub}</span> : null}
  </div>
);

export default async function ClientHomePage() {
  let orders: Order[] = [];
  let reports: Reports = { byService: [] };
  let approvals: Appr[] = [];
  let cc: CC[] = [];
  try {
    [orders, reports, approvals, cc] = await Promise.all([
      apiGet<Order[]>('/orders'),
      apiGet<Reports>('/company/reports'),
      apiGet<Appr[]>('/company/approvals'),
      apiGet<CC[]>('/company/cost-centres'),
    ]);
  } catch {
    /* empty */
  }
  const active = orders.filter((o) => ACTIVE.has(o.status)).length;
  const totalSpend = reports.byService.reduce((a, s) => a + Number(s.total_minor), 0);
  const budget = cc.reduce((a, c) => a + Number(c.budget_minor ?? 0), 0);
  const spent = cc.reduce((a, c) => a + Number(c.spent_minor), 0);

  return (
    <>
      <Topbar section="الرئيسية" page="لوحة الشركة" action="طلب جديد" actionHref="/c/orders/new" resolveHref={hrefFor} />
      <main style={{ padding: '28px 32px', display: 'flex', flexDirection: 'column', gap: 20 }}>
        <h1 style={{ margin: 0, fontFamily: "'Readex Pro', sans-serif", fontSize: 28, fontWeight: 600 }}>مرحباً بك</h1>
        <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
          <Kpi label="طلبات نشطة" value={String(active)} sub={`من ${orders.length} إجمالاً`} />
          <Kpi label="إنفاق الربع" value={`${sar(totalSpend)} ر.س`} />
          <Kpi label="بانتظار اعتمادك" value={String(approvals.length)} sub={approvals.length ? 'راجعها الآن' : 'لا شيء'} />
          <Kpi label="الميزانية المستخدمة" value={budget ? `${Math.round((spent / budget) * 100)}%` : '—'} sub={`${sar(spent)} / ${sar(budget)} ر.س`} />
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h2 style={{ margin: 0, fontSize: 18, fontWeight: 700 }}>أحدث الطلبات</h2>
          <a href="/c/orders" style={{ fontSize: 14, color: '#0F5C4D', textDecoration: 'none', fontWeight: 600 }}>كل الطلبات ›</a>
        </div>
        <OrdersTable rows={orders.slice(0, 6)} hrefBase="/c/orders" />
      </main>
    </>
  );
}
