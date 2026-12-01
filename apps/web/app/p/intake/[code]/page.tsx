import { Topbar } from '@caraj/ui';
import { apiGet } from '@/lib/api';
import { hrefFor } from '@/lib/routes';
import { ErrorBox } from '@/components/admin/AdminShell';
import { IntakeWizard } from '@/components/storage/IntakeWizard';
import type { OrderDetail } from '@/components/orders/OrderDetailView';

interface Bay { id: string; code: string; zone: string; status: string }

export default async function WarehouseIntakeWizardPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  let order: (OrderDetail & { vin?: string }) | null = null;
  let bays: Bay[] = [];
  let error: string | null = null;
  try {
    [order, bays] = await Promise.all([apiGet<OrderDetail & { vin?: string }>(`/orders/${code}`), apiGet<Bay[]>('/storage/bays')]);
  } catch (e) {
    error = (e as Error).message;
  }
  return (
    <>
      <Topbar section="التخزين" page="إدخال مركبة" resolveHref={hrefFor} />
      <main style={{ padding: '28px 32px', display: 'flex', flexDirection: 'column', gap: 20 }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <a href="/p/intake" style={{ color: '#5A6670', textDecoration: 'none', fontSize: 14 }}>‹ بانتظار الاستلام</a>
          <h1 style={{ margin: 0, fontFamily: "'Readex Pro', sans-serif", fontSize: 26, fontWeight: 600 }} dir="ltr">{code}</h1>
        </div>
        {error || !order ? <ErrorBox message={error ?? 'تعذّر العثور على الطلب.'} /> : <IntakeWizard order={order} bays={bays} />}
      </main>
    </>
  );
}
