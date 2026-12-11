import { redirect } from 'next/navigation';
import { AppNav } from '@caraj/ui';
import { apiGet } from '@/lib/api';
import { hrefFor } from '@/lib/routes';

// AppTrack entry (/track): jump to the customer's active transport trip. The live
// tracking screen itself is /track/[code]. If nothing is in transit, show an empty state.
export default async function AppTrackIndexPage() {
  let code: string | null = null;
  try {
    const orders = await apiGet<{ code: string; service: string; status: string }[]>('/orders');
    const active =
      orders.find((o) => o.service === 'transport' && (o.status === 'in_progress' || o.status === 'assigned')) ??
      orders.find((o) => o.service === 'transport' && o.status === 'accepted');
    code = active?.code ?? null;
  } catch {
    /* fall through to empty state */
  }
  if (code) redirect(`/track/${code}`);

  return (
    <div dir="rtl" style={{ fontFamily: "'IBM Plex Sans Arabic', sans-serif", background: '#F6F4EF', minHeight: '100vh', color: '#0E1B24' }}>
      <div style={{ maxWidth: 420, margin: '0 auto', padding: '24px 18px 120px', display: 'flex', flexDirection: 'column', gap: 16 }}>
        <h1 style={{ margin: 0, fontFamily: "'Readex Pro', sans-serif", fontSize: 24, fontWeight: 600 }}>التتبّع المباشر</h1>
        <div style={{ background: '#FFFFFF', borderRadius: 20, border: '1px solid #E6E4DE', padding: '40px 24px', textAlign: 'center', display: 'flex', flexDirection: 'column', gap: 12, alignItems: 'center' }}>
          <span style={{ width: 56, height: 56, borderRadius: 18, background: '#F0ECE3', color: '#6A747C', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} aria-hidden="true"><path d="M3 16V7h11v9M14 10h4l3 3v3h-7M7 19a2 2 0 100-4 2 2 0 000 4zM17 19a2 2 0 100-4 2 2 0 000 4z" /></svg>
          </span>
          <b style={{ fontSize: 16 }}>لا توجد رحلة جارية الآن</b>
          <span style={{ fontSize: 13.5, color: '#6A747C', lineHeight: 1.7 }}>عند إسناد طلب نقل وبدء الرحلة، ستتابع موقع الشاحنة هنا مباشرةً.</span>
          <a href={hrefFor('AppOrders')} style={{ marginTop: 6, height: 44, padding: '0 20px', borderRadius: 12, background: '#0F5C4D', color: '#FFFFFF', fontWeight: 700, display: 'inline-flex', alignItems: 'center', textDecoration: 'none' }}>طلباتي</a>
        </div>
      </div>
      <div style={{ position: 'fixed', bottom: 16, left: '50%', transform: 'translateX(-50%)' }}>
        <AppNav active="orders" resolveHref={hrefFor} />
      </div>
    </div>
  );
}
