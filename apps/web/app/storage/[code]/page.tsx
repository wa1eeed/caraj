import { AppNav } from '@caraj/ui';
import { apiGet } from '@/lib/api';
import { hrefFor } from '@/lib/routes';
import { AppStorageManage } from '@/components/storage/AppStorageManage';
import { ArrearsBanner } from '@/components/storage/ArrearsBanner';

interface Arrears { orderCode: string; inArrears: boolean; status: string | null; amountDueMinor: number; graceUntil?: string | null; dailyRateMinor: number }

type Detail = Parameters<typeof AppStorageManage>[0]['d'];

export default async function AppStorageOrderPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  let d: Detail | null = null;
  let arrears: Arrears | null = null;
  try {
    d = await apiGet<Detail>(`/storage/orders/${code}`);
    arrears = await apiGet<Arrears>(`/storage/orders/${code}/arrears`);
  } catch {
    d = null;
  }
  return (
    <div dir="rtl" style={{ fontFamily: "'IBM Plex Sans Arabic', sans-serif", background: '#F6F4EF', minHeight: '100vh', color: '#0E1B24' }}>
      <div style={{ maxWidth: 420, margin: '0 auto', padding: '20px 18px 120px', display: 'flex', flexDirection: 'column', gap: 16 }}>
        <a href="/orders" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: '#5A6670', textDecoration: 'none', fontSize: 14 }}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden="true"><path d="M9 6l6 6-6 6" /></svg>
          طلباتي
        </a>
        {!d ? (
          <div style={{ background: '#FFFFFF', borderRadius: 20, border: '1px solid #E6E4DE', padding: 28, textAlign: 'center', color: '#6A747C' }}>تعذّر العثور على طلب التخزين.</div>
        ) : (
          <>
            {arrears?.inArrears ? <ArrearsBanner initial={arrears} /> : null}
            <AppStorageManage d={d} />
          </>
        )}
      </div>
      <div style={{ position: 'fixed', bottom: 16, left: '50%', transform: 'translateX(-50%)' }}>
        <AppNav active="orders" resolveHref={hrefFor} />
      </div>
    </div>
  );
}
