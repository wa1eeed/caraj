import { apiGet } from '@/lib/api';
import { SERVICE_AR, routeLabel, vehicleLabel, type Order } from '@/lib/orders';
import { CheckoutView } from '@/components/money/CheckoutView';

interface Detail extends Order { price_minor?: string | number; vat_minor?: string | number }

export default async function AppCheckoutPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  let o: Detail | null = null;
  let walletMinor = 0;
  try {
    o = await apiGet<Detail>(`/orders/${code}`);
    const w = await apiGet<{ balanceMinor: number }>('/money/wallet');
    walletMinor = w.balanceMinor;
  } catch {
    /* empty */
  }
  return (
    <div dir="rtl" style={{ fontFamily: "'IBM Plex Sans Arabic', sans-serif", background: '#F6F4EF', minHeight: '100vh', color: '#0E1B24' }}>
      <div style={{ maxWidth: 420, margin: '0 auto', padding: '24px 18px 60px', display: 'flex', flexDirection: 'column', gap: 16 }}>
        <a href={`/orders/${code}`} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: '#5A6670', textDecoration: 'none', fontSize: 14 }}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden="true"><path d="M9 6l6 6-6 6" /></svg>
          الطلب
        </a>
        <h1 style={{ margin: 0, fontFamily: "'Readex Pro', sans-serif", fontSize: 24, fontWeight: 600 }}>الدفع</h1>
        {!o ? (
          <div style={{ background: '#FFFFFF', borderRadius: 20, border: '1px solid #E6E4DE', padding: 28, textAlign: 'center', color: '#6A747C' }}>تعذّر العثور على الطلب.</div>
        ) : (
          <CheckoutView
            code={code}
            title={`${SERVICE_AR[o.service]} ${vehicleLabel(o)}`}
            subtitle={`${o.provider_name ?? ''} · ${routeLabel(o)}`}
            priceMinor={Number(o.price_minor ?? 0)}
            vatMinor={Number(o.vat_minor ?? 0)}
            totalMinor={Number(o.total_minor)}
            walletMinor={walletMinor}
          />
        )}
      </div>
    </div>
  );
}
