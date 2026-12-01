import { apiGet } from '@/lib/api';
import { CancelOrder } from '@/components/orders/CancelOrder';

interface CancelQuote { cancellable: boolean; feeMinor: number; refundMinor: number; status: string }

export default async function CancelOrderPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  let q: CancelQuote | null = null;
  let err = false;
  try {
    q = await apiGet<CancelQuote>(`/orders/${code}/cancel-quote`);
  } catch {
    err = true;
  }
  return (
    <div dir="rtl" style={{ fontFamily: "'IBM Plex Sans Arabic', sans-serif", background: '#F6F4EF', minHeight: '100vh', color: '#0E1B24' }}>
      <div style={{ maxWidth: 420, margin: '0 auto', padding: '24px 18px 60px', display: 'flex', flexDirection: 'column', gap: 16 }}>
        <a href={`/orders/${code}`} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: '#5A6670', textDecoration: 'none', fontSize: 14 }}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden="true"><path d="M9 6l6 6-6 6" /></svg>
          الطلب
        </a>
        <h1 style={{ margin: 0, fontFamily: "'Readex Pro', sans-serif", fontSize: 24, fontWeight: 600 }}>إلغاء الطلب</h1>
        <CancelOrder code={code} feeMinor={q?.feeMinor ?? 0} refundMinor={q?.refundMinor ?? 0} cancellable={!err && !!q?.cancellable} />
      </div>
    </div>
  );
}
