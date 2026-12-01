import { AppNav, Plate, type PlateType } from '@caraj/ui';
import { apiGet } from '@/lib/api';
import { hrefFor } from '@/lib/routes';
import { ORDER_STATUS, SERVICE_AR, money, vehicleLabel } from '@/lib/orders';
import type { OrderDetail } from '@/components/orders/OrderDetailView';

const plateType = (t?: string): PlateType => (t === 'transport' ? 'transport' : t === 'truck' ? 'truck' : 'private');
const ROLE_AR: Record<string, string> = { pickup: 'الاستلام', stop: 'محطة', final: 'التسليم' };
const TRUCK_AR: Record<string, string> = { flatbed: 'سطحة', hydraulic_flatbed: 'سطحة هيدروليك', enclosed_flatbed: 'سطحة مغلقة', carrier_8: 'ناقلة 8 سيارات' };
const CANCELLABLE = new Set(['pending_provider', 'awaiting_customer', 'awaiting_approval', 'accepted', 'assigned']);
const TONE: Record<string, [string, string]> = { success: ['#E3EFEA', '#0B4539'], warning: ['#FDF1D6', '#6B4700'], danger: ['#FBE4DD', '#912018'], info: ['#E7EEFA', '#1D4A8C'], purple: ['#F3E8F7', '#6B2C85'], neutral: ['#F0EEE8', '#34424C'] };

export default async function AppOrderDetailPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  let o: OrderDetail | null = null;
  try {
    o = await apiGet<OrderDetail>(`/orders/${code}`);
  } catch {
    o = null;
  }
  const st = o ? ORDER_STATUS[o.status] ?? ORDER_STATUS.draft : null;
  const tone = st ? TONE[st.tone] ?? TONE.neutral : TONE.neutral;
  const live = o?.status === 'in_progress';
  const canCancel = o ? CANCELLABLE.has(o.status) : false;

  return (
    <div dir="rtl" style={{ fontFamily: "'IBM Plex Sans Arabic', sans-serif", background: '#F6F4EF', minHeight: '100vh', color: '#0E1B24' }}>
      <div style={{ maxWidth: 420, margin: '0 auto', padding: '20px 18px 120px', display: 'flex', flexDirection: 'column', gap: 16 }}>
        <a href="/orders" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: '#5A6670', textDecoration: 'none', fontSize: 14 }}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden="true"><path d="M9 6l6 6-6 6" /></svg>
          طلباتي
        </a>
        {!o ? (
          <div style={{ background: '#FFFFFF', borderRadius: 20, border: '1px solid #E6E4DE', padding: 28, textAlign: 'center', color: '#6A747C' }}>تعذّر العثور على الطلب.</div>
        ) : (
          <>
            <div style={{ background: '#FFFFFF', borderRadius: 20, border: '1px solid #E6E4DE', padding: 20, display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                  <b className="t" style={{ fontFamily: "'Readex Pro', sans-serif", fontSize: 19, fontWeight: 600 }}>{SERVICE_AR[o.service]} {vehicleLabel(o)}</b>
                  <span dir="ltr" style={{ fontFamily: "'Readex Pro', sans-serif", letterSpacing: 1, fontSize: 12.5, color: '#5A6670' }}>{o.code}</span>
                </div>
                <span style={{ fontSize: 12, fontWeight: 700, borderRadius: 999, padding: '4px 11px', background: tone[0], color: tone[1] }}>{st?.label}</span>
              </div>
              {o.plate_letters ? <Plate letters={o.plate_letters} digits={o.plate_digits ?? ''} type={plateType(o.plate_type)} width={170} /> : null}
              <span style={{ fontSize: 13, color: '#5A6670' }}>
                {o.provider_name}
                {o.assignment?.truck_kind ? ` · ${TRUCK_AR[o.assignment.truck_kind] ?? ''}` : o.transport?.truck_kind ? ` · ${TRUCK_AR[o.transport.truck_kind] ?? ''}` : ''}
              </span>
            </div>

            {live ? (
              <a href={`/track/${o.code}`} style={{ textDecoration: 'none' }}>
                <div style={{ background: '#0B1620', color: '#FFFFFF', borderRadius: 18, padding: 16, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <span style={{ fontSize: 14.5, fontWeight: 600 }}>تتبّع الشحنة مباشرةً</span>
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#F2B33D" strokeWidth={2} aria-hidden="true"><path d="M15 6l-6 6 6 6" /></svg>
                </div>
              </a>
            ) : null}

            <div style={{ background: '#FFFFFF', borderRadius: 20, border: '1px solid #E6E4DE', padding: 20, display: 'flex', flexDirection: 'column', gap: 0 }}>
              {o.stops.map((s, i) => (
                <div key={s.seq} style={{ display: 'flex', gap: 12 }}>
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                    <span style={{ width: 12, height: 12, borderRadius: 999, background: s.arrived_at ? '#0F5C4D' : '#CFCBC0', marginTop: 4 }} />
                    {i < o.stops.length - 1 ? <span style={{ width: 2, flex: 1, background: '#E6E4DE', minHeight: 26 }} /> : null}
                  </div>
                  <div style={{ paddingBottom: 16, display: 'flex', flexDirection: 'column', gap: 2 }}>
                    <b style={{ fontSize: 13.5 }}>{ROLE_AR[s.role] ?? s.role} · {s.label}</b>
                    {s.contact_name ? <span style={{ fontSize: 12, color: '#6A747C' }}>{s.contact_name}</span> : null}
                  </div>
                </div>
              ))}
            </div>

            <div style={{ background: '#FFFFFF', borderRadius: 20, border: '1px solid #E6E4DE', padding: 20, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                <span style={{ fontSize: 12.5, color: '#6A747C' }}>المدفوع (محجوز لدى كراج)</span>
                <b style={{ fontSize: 18, fontFamily: "'Readex Pro', sans-serif" }}>{money(o.total_minor)}</b>
              </div>
            </div>

            {canCancel ? (
              <div style={{ display: 'flex', gap: 10 }}>
                <a href={`/orders/${o.code}/reschedule`} style={{ flex: 1, height: 52, borderRadius: 14, border: '1px solid #CFCBC0', background: '#FFFFFF', color: '#0E1B24', display: 'flex', alignItems: 'center', justifyContent: 'center', textDecoration: 'none', fontWeight: 700, fontSize: 15 }}>تغيير الموعد</a>
                <a href={`/orders/${o.code}/cancel`} style={{ flex: 1, height: 52, borderRadius: 14, border: '1px solid #E6CFC9', background: '#FFFFFF', color: '#912018', display: 'flex', alignItems: 'center', justifyContent: 'center', textDecoration: 'none', fontWeight: 700, fontSize: 15 }}>إلغاء الطلب</a>
              </div>
            ) : null}

            {o.certificate ? (
              <a href={`/certificates/${o.certificate.code}?t=${o.certificate.verify_token}`} style={{ textDecoration: 'none' }}>
                <div style={{ background: '#E3EFEA', borderRadius: 18, padding: 16, display: 'flex', alignItems: 'center', justifyContent: 'space-between', color: '#0B4539' }}>
                  <span style={{ fontSize: 14, fontWeight: 600 }}>شهادة التسليم {o.certificate.code}</span>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden="true"><path d="M9 6l6 6-6 6" /></svg>
                </div>
              </a>
            ) : null}
          </>
        )}
      </div>
      <div style={{ position: 'fixed', bottom: 16, left: '50%', transform: 'translateX(-50%)' }}>
        <AppNav active="orders" resolveHref={hrefFor} />
      </div>
    </div>
  );
}
