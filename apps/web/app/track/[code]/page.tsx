import { AppNav } from '@caraj/ui';
import { apiGet } from '@/lib/api';
import { hrefFor } from '@/lib/routes';
import { SERVICE_AR, vehicleLabel } from '@/lib/orders';
import type { OrderDetail } from '@/components/orders/OrderDetailView';

const ROLE_AR: Record<string, string> = { pickup: 'الاستلام', stop: 'محطة', final: 'التسليم' };

export default async function AppTrackPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  let o: (OrderDetail & { assignment?: { driver_name?: string } | null }) | null = null;
  try {
    o = await apiGet<OrderDetail>(`/orders/${code}`);
  } catch {
    o = null;
  }
  return (
    <div dir="rtl" style={{ fontFamily: "'IBM Plex Sans Arabic', sans-serif", background: '#F6F4EF', minHeight: '100vh', color: '#0E1B24' }}>
      <div style={{ maxWidth: 420, margin: '0 auto', padding: '20px 18px 120px', display: 'flex', flexDirection: 'column', gap: 16 }}>
        <a href={`/orders/${code}`} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: '#5A6670', textDecoration: 'none', fontSize: 14 }}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden="true"><path d="M9 6l6 6-6 6" /></svg>
          تفاصيل الطلب
        </a>
        {!o ? (
          <div style={{ background: '#FFFFFF', borderRadius: 20, border: '1px solid #E6E4DE', padding: 28, textAlign: 'center', color: '#6A747C' }}>تعذّر العثور على الطلب.</div>
        ) : (
          <>
            {/* Live map placeholder — MapLibre + self-hosted PMTiles land in the maps pass. */}
            <div style={{ height: 220, borderRadius: 20, background: 'linear-gradient(135deg,#DDE7E3,#E9E4D8)', border: '1px solid #E6E4DE', position: 'relative', overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <span style={{ position: 'absolute', top: 14, insetInlineStart: 14, fontSize: 11.5, fontWeight: 700, background: '#0B1620', color: '#FFFFFF', borderRadius: 999, padding: '4px 10px' }}>مباشر</span>
              <div style={{ width: 44, height: 44, borderRadius: 14, background: '#0F5C4D', color: '#FFFFFF', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.9} aria-hidden="true"><path d="M3 16V7h11v9M14 10h4l3 3v3h-7M7 19a2 2 0 100-4 2 2 0 000 4zM17 19a2 2 0 100-4 2 2 0 000 4z" /></svg>
              </div>
            </div>
            <div style={{ background: '#FFFFFF', borderRadius: 20, border: '1px solid #E6E4DE', padding: 18, display: 'flex', flexDirection: 'column', gap: 6 }}>
              <b style={{ fontFamily: "'Readex Pro', sans-serif", fontSize: 17 }}>{SERVICE_AR[o.service]} {vehicleLabel(o)}</b>
              <span style={{ fontSize: 13, color: '#5A6670' }}>{o.provider_name}{o.assignment?.driver_name ? ` · السائق ${o.assignment.driver_name}` : ''}</span>
            </div>
            <div style={{ background: '#FFFFFF', borderRadius: 20, border: '1px solid #E6E4DE', padding: 20 }}>
              {o.stops.map((s, i) => (
                <div key={s.seq} style={{ display: 'flex', gap: 12 }}>
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                    <span style={{ width: 12, height: 12, borderRadius: 999, background: s.departed_at ? '#0F5C4D' : s.arrived_at ? '#F2B33D' : '#CFCBC0', marginTop: 4 }} />
                    {i < o.stops.length - 1 ? <span style={{ width: 2, flex: 1, background: '#E6E4DE', minHeight: 26 }} /> : null}
                  </div>
                  <div style={{ paddingBottom: 16, display: 'flex', flexDirection: 'column', gap: 2 }}>
                    <b style={{ fontSize: 13.5 }}>{ROLE_AR[s.role] ?? s.role} · {s.label}</b>
                    <span style={{ fontSize: 12, color: '#6A747C' }}>{s.departed_at ? 'تمّت' : s.arrived_at ? 'السائق هنا' : 'قادم'}</span>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
      <div style={{ position: 'fixed', bottom: 16, left: '50%', transform: 'translateX(-50%)' }}>
        <AppNav active="orders" resolveHref={hrefFor} />
      </div>
    </div>
  );
}
