import { AppNav, Plate, type PlateType } from '@caraj/ui';
import { apiGet } from '@/lib/api';
import { hrefFor } from '@/lib/routes';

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
  timeline: Event[];
}
const pt = (t?: string): PlateType => (t === 'transport' ? 'transport' : t === 'truck' ? 'truck' : 'private');

// event.type → label + tone (icon path). Types per db/migrations/0003 comment.
const EV: Record<string, { label: string; path: string; bg: string; fg: string }> = {
  'vehicle.registered': { label: 'تسجيل المركبة', path: 'M3 12h18M3 6h18M3 18h18', bg: '#F0EEE8', fg: '#34424C' },
  'order.created': { label: 'طلب نقل', path: 'M3 7h13v8H3zM16 10h3l2 3v2h-5', bg: '#E7EEFA', fg: '#1D4A8C' },
  'pickup.done': { label: 'تم الاستلام', path: 'M5 13l4 4L19 7', bg: '#E7EEFA', fg: '#1D4A8C' },
  'delivery.done': { label: 'تم التسليم', path: 'M5 13l4 4L19 7', bg: '#E3EFEA', fg: '#0B4539' },
  'intake.done': { label: 'الإدخال للمستودع', path: 'M3 21V9l9-6 9 6v12M9 21v-6h6v6', bg: '#E7EEFA', fg: '#1D4A8C' },
  'bay.assigned': { label: 'تخصيص موقف', path: 'M4 4h16v16H4zM9 9h6v6H9', bg: '#E7EEFA', fg: '#1D4A8C' },
  'exit.temporary': { label: 'خروج مؤقت', path: 'M10 17l5-5-5-5M15 12H3', bg: '#FDF1D6', fg: '#6B4700' },
  'exit.final': { label: 'خروج نهائي', path: 'M10 17l5-5-5-5M15 12H3', bg: '#F0EEE8', fg: '#34424C' },
  'auction.listed': { label: 'عُرضت في مزاد', path: 'M14 9l-7 7-3-3M20 6l-9 9', bg: '#F3E8F7', fg: '#6B2C85' },
  'sale.closed': { label: 'تم البيع', path: 'M5 13l4 4L19 7', bg: '#E3EFEA', fg: '#0B4539' },
  'ownership.transferred': { label: 'نقل الملكية', path: 'M7 16l-4-4 4-4M3 12h12M17 8l4 4-4 4', bg: '#E3EFEA', fg: '#0B4539' },
  'claim.opened': { label: 'فتح مطالبة', path: 'M12 9v4M12 17h.01M10.3 3.9L2 18h20L13.7 3.9z', bg: '#FBE4DD', fg: '#912018' },
};
const fmtDate = (iso: string) => {
  const d = new Date(iso);
  const M = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${d.getDate()} ${M[d.getMonth()]} · ${hh}:${mm}`;
};

export default async function AppCarFilePage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  let v: CarFile | null = null;
  try {
    v = await apiGet<CarFile>(`/vehicles/${code}`);
  } catch {
    v = null;
  }
  const specs = v ? [v.color, v.odometer_km ? `${v.odometer_km.toLocaleString('en-US')} كم` : null].filter(Boolean).join(' · ') : '';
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

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0 4px' }}>
              <b className="t" style={{ fontFamily: "'Readex Pro', sans-serif", fontSize: 17, fontWeight: 600 }}>سجل السيارة</b>
              <span style={{ fontSize: 12.5, color: '#6A747C' }}>{v.timeline.length} حدثاً</span>
            </div>
            {v.timeline.length === 0 ? (
              <div style={{ background: '#FFFFFF', borderRadius: 20, border: '1px solid #EEEAE0', padding: 24, textAlign: 'center', color: '#6A747C', fontSize: 13.5 }}>لا أحداث في السجل بعد.</div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {v.timeline.map((e, i) => {
                  const m = EV[e.type] ?? { label: e.type, path: 'M12 8v4l3 3', bg: '#F0EEE8', fg: '#34424C' };
                  return (
                    <div key={i} style={{ background: '#FFFFFF', borderRadius: 20, border: '1px solid #EEEAE0', padding: '12px 14px', display: 'flex', alignItems: 'center', gap: 12 }}>
                      <span style={{ width: 34, height: 34, flex: '0 0 34px', borderRadius: 12, background: m.bg, color: m.fg, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden="true"><path d={m.path} /></svg>
                      </span>
                      <span style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 2, minWidth: 0 }}>
                        <span style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                          <b style={{ fontSize: 14 }}>{m.label}</b>
                          {e.ref_code ? <span className="code" dir="ltr" style={{ fontFamily: "'Readex Pro', sans-serif", letterSpacing: 1, fontSize: 12, color: '#5A6670' }}>{e.ref_code}</span> : null}
                        </span>
                        <span style={{ fontSize: 12, color: '#6A747C' }}>{[e.actor_label, fmtDate(e.at)].filter(Boolean).join(' · ')}</span>
                      </span>
                    </div>
                  );
                })}
              </div>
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
