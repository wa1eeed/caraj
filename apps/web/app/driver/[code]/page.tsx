import { apiGet } from '@/lib/api';
import { DriverPickup } from '@/components/driver/DriverPickup';
import type { OrderDetail } from '@/components/orders/OrderDetailView';

export default async function DriverTaskPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  let o: OrderDetail | null = null;
  try {
    o = await apiGet<OrderDetail>(`/orders/${code}`);
  } catch {
    o = null;
  }
  const vehicle = o ? [o.make, o.model, o.year].filter(Boolean).join(' ') : '';
  return (
    <div dir="rtl" style={{ fontFamily: "'IBM Plex Sans Arabic', sans-serif", background: '#0B1620', minHeight: '100vh', color: '#FFFFFF' }}>
      <div style={{ maxWidth: 420, margin: '0 auto', padding: '24px 18px 40px', display: 'flex', flexDirection: 'column', gap: 16 }}>
        {!o ? (
          <div style={{ background: '#13222B', borderRadius: 18, padding: 28, textAlign: 'center', color: '#8FA1AD' }}>تعذّر العثور على المهمة.</div>
        ) : (
          <DriverPickup code={o.code} status={o.status} stops={o.stops} vehicle={vehicle} />
        )}
      </div>
    </div>
  );
}
