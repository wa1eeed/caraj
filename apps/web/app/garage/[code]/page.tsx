import { AppNav, Plate, type PlateType } from '@caraj/ui';
import { apiGet } from '@/lib/api';
import { hrefFor } from '@/lib/routes';
import { CarRecord, type CarOrder } from '@/components/garage/CarRecord';

interface Event {
  type: string;
  at: string;
  ref_code?: string;
  actor_label?: string;
  data?: Record<string, unknown>;
}
interface CarFile {
  code: string;
  make?: string;
  model?: string;
  trim?: string;
  year?: number;
  color?: string;
  vin?: string;
  odometer_km?: number;
  plate_letters?: string;
  plate_digits?: string;
  plate_type?: string;
  status: string;
  estimated_value_minor?: string | number | null;
  registration_expires_on?: string | null;
  insurance_expires_on?: string | null;
  timeline: Event[];
  orders: CarOrder[];
}
const AR_MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
const daysUntil = (iso?: string | null): number | null => (iso ? Math.ceil((new Date(iso).getTime() - Date.now()) / 86400000) : null);
const monthYear = (iso?: string | null): string => { if (!iso) return ''; const d = new Date(iso); return `${AR_MONTHS[d.getMonth()]} ${d.getFullYear()}`; };
const valueRange = (minor?: string | number | null): string => {
  if (!minor) return '—';
  const sar = Number(minor) / 100;
  const k = (n: number) => Math.round(n / 1000);
  return `${k(sar * 0.95)}–${k(sar * 1.05)} ألف`;
};
const ins: React.CSSProperties = { flex: '0 0 150px', borderRadius: 20, padding: 12, display: 'flex', flexDirection: 'column', gap: 6, boxSizing: 'border-box' };
const pt = (t?: string): PlateType => (t === 'transport' ? 'transport' : t === 'truck' ? 'truck' : 'private');

export default async function AppCarFilePage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  let v: CarFile | null = null;
  try {
    v = await apiGet<CarFile>(`/vehicles/${code}`);
  } catch {
    v = null;
  }
  const specs = v ? [v.color, v.odometer_km ? `${v.odometer_km.toLocaleString('en-US')} كم` : null].filter(Boolean).join(' · ') : '';
  const reg = v ? daysUntil(v.registration_expires_on) : null;
  return (
    <div dir="rtl" style={{ fontFamily: "'IBM Plex Sans Arabic', sans-serif", background: '#F6F4EF', minHeight: '100vh', color: '#0E1B24' }}>
      <div style={{ maxWidth: 420, margin: '0 auto', padding: '20px 18px 120px', display: 'flex', flexDirection: 'column', gap: 16 }}>
        <a href="/garage" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: '#5A6670', textDecoration: 'none', fontSize: 14 }}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden="true"><path d="M9 6l6 6-6 6" /></svg>
          سياراتي
        </a>
        {!v ? (
          <div style={{ background: '#FFFFFF', borderRadius: 20, border: '1px solid #E6E4DE', padding: 28, textAlign: 'center', color: '#6A747C' }}>تعذّر العثور على المركبة.</div>
        ) : (
          <>
            <div style={{ background: '#FFFFFF', borderRadius: 20, border: '1px solid #E6E4DE', padding: 20, display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                  <b className="t" style={{ fontFamily: "'Readex Pro', sans-serif", fontSize: 20, fontWeight: 600 }}>{[v.make, v.model, v.year].filter(Boolean).join(' ')}</b>
                  {specs ? <span style={{ fontSize: 13, color: '#6A747C' }}>{specs}</span> : null}
                </div>
                <span dir="ltr" style={{ fontFamily: "'Readex Pro', sans-serif", letterSpacing: 1, fontSize: 13, color: '#5A6670' }}>{v.code}</span>
              </div>
              {v.plate_letters ? <Plate letters={v.plate_letters} digits={v.plate_digits ?? ''} type={pt(v.plate_type)} width={180} /> : null}
              {v.vin ? (
                <div style={{ borderTop: '1px solid #F0EEE8', paddingTop: 12, display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
                  <span style={{ color: '#6A747C' }}>رقم الهيكل</span>
                  <span dir="ltr" style={{ fontFamily: "'Readex Pro', sans-serif" }}>{v.vin}</span>
                </div>
              ) : null}
            </div>

            <div style={{ display: 'flex', gap: 8, overflowX: 'auto', paddingBottom: 2 }}>
              <div style={{ ...ins, background: '#0B1620', color: '#FFFFFF' }}>
                <span style={{ fontSize: 11.5, color: '#8FA1AD' }}>القيمة التقديرية اليوم</span>
                <b className="t" style={{ fontFamily: "'Readex Pro', sans-serif", fontSize: 17, color: '#F2B33D' }}>{valueRange(v.estimated_value_minor)}</b>
                <svg aria-hidden="true" width="120" height="24" viewBox="0 0 120 24"><polyline points="0,20 20,18 40,19 60,14 80,12 100,8 120,6" fill="none" stroke="#3FB68B" strokeWidth={2.4} strokeLinecap="round" /></svg>
                <span style={{ fontSize: 11, color: '#BFE3D5' }}>مزادات مشابهة على المنصة</span>
              </div>
              {reg != null ? (
                <div style={{ ...ins, background: '#FDF1D6' }}>
                  <span style={{ fontSize: 11.5, color: '#6B4700' }}>الاستمارة</span>
                  <b className="t" style={{ fontFamily: "'Readex Pro', sans-serif", fontSize: 17 }}>{reg > 0 ? `تنتهي بعد ${reg} يوماً` : 'منتهية'}</b>
                  <span style={{ fontSize: 11.5, color: '#6B4700' }}>{monthYear(v.registration_expires_on)} · سنذكّرك قبلها بأسبوع</span>
                </div>
              ) : null}
              {v.insurance_expires_on ? (
                <div style={{ ...ins, background: '#E3EFEA' }}>
                  <span style={{ fontSize: 11.5, color: '#0B4539' }}>التأمين</span>
                  <b className="t" style={{ fontFamily: "'Readex Pro', sans-serif", fontSize: 17 }}>{(daysUntil(v.insurance_expires_on) ?? 0) > 0 ? 'ساري' : 'منتهٍ'}</b>
                  <span style={{ fontSize: 11.5, color: '#0B4539' }}>حتى {monthYear(v.insurance_expires_on)}</span>
                </div>
              ) : null}
            </div>

            {v.orders.length ? <CarRecord orders={v.orders} /> : (
              <div style={{ background: '#FFFFFF', borderRadius: 20, border: '1px solid #EEEAE0', padding: 24, textAlign: 'center', color: '#6A747C', fontSize: 13.5 }}>لا طلبات على هذه السيارة بعد.</div>
            )}
          </>
        )}
      </div>
      <div style={{ position: 'fixed', bottom: 16, left: '50%', transform: 'translateX(-50%)' }}>
        <AppNav active="garage" resolveHref={hrefFor} />
      </div>
    </div>
  );
}
