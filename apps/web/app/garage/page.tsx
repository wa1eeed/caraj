import { AppNav, Plate, type PlateType } from '@caraj/ui';
import { apiGet } from '@/lib/api';
import { hrefFor } from '@/lib/routes';

interface Vehicle {
  code: string;
  make?: string;
  model?: string;
  trim?: string;
  year?: number;
  plate_letters?: string;
  plate_digits?: string;
  plate_type?: string;
  status: string;
}
const STATUS: Record<string, { label: string; bg: string; fg: string }> = {
  with_owner: { label: 'لدى المالك', bg: '#F0EEE8', fg: '#34424C' },
  in_transit: { label: 'قيد النقل', bg: '#E7EEFA', fg: '#1D4A8C' },
  in_warehouse: { label: 'في المستودع', bg: '#E7EEFA', fg: '#1D4A8C' },
  in_auction: { label: 'في مزاد', bg: '#F3E8F7', fg: '#6B2C85' },
  sold: { label: 'مُباع', bg: '#E3EFEA', fg: '#0B4539' },
};
const pt = (t?: string): PlateType => (t === 'transport' ? 'transport' : t === 'truck' ? 'truck' : 'private');

export default async function AppGaragePage() {
  let rows: Vehicle[] = [];
  try {
    rows = await apiGet<Vehicle[]>('/vehicles');
  } catch {
    rows = [];
  }
  return (
    <div dir="rtl" style={{ fontFamily: "'IBM Plex Sans Arabic', sans-serif", background: '#F6F4EF', minHeight: '100vh', color: '#0E1B24' }}>
      <div style={{ maxWidth: 420, margin: '0 auto', padding: '24px 18px 110px', display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h1 style={{ margin: 0, fontFamily: "'Readex Pro', sans-serif", fontSize: 26, fontWeight: 600 }}>سياراتي</h1>
          <a href="/c/vehicles/new" style={{ width: 44, height: 44, borderRadius: 14, background: '#0B1620', color: '#FFFFFF', display: 'flex', alignItems: 'center', justifyContent: 'center', textDecoration: 'none' }}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} aria-hidden="true">
              <path d="M12 5v14M5 12h14" />
            </svg>
          </a>
        </div>
        {rows.length === 0 ? (
          <div style={{ background: '#FFFFFF', borderRadius: 20, border: '1px solid #E6E4DE', padding: 28, textAlign: 'center', color: '#6A747C' }}>لا سيارات بعد — أضف سيارتك الأولى.</div>
        ) : (
          rows.map((v) => {
            const st = STATUS[v.status] ?? STATUS.with_owner;
            return (
              <a key={v.code} href={`/garage/${v.code}`} style={{ textDecoration: 'none', color: '#0E1B24' }}>
                <div style={{ background: '#FFFFFF', borderRadius: 20, border: '1px solid #E6E4DE', boxShadow: '0 10px 24px -18px rgba(11,22,32,0.35)', padding: 18, display: 'flex', flexDirection: 'column', gap: 14 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                      <b style={{ fontSize: 17 }}>{[v.make, v.model].filter(Boolean).join(' ')}</b>
                      <span style={{ fontSize: 13.5, color: '#6A747C' }}>{[v.trim, v.year].filter(Boolean).join(' · ')}</span>
                    </div>
                    <span style={{ background: st.bg, color: st.fg, fontSize: 12.5, fontWeight: 700, padding: '4px 10px', borderRadius: 999 }}>{st.label}</span>
                  </div>
                  {v.plate_letters ? <Plate letters={v.plate_letters} digits={v.plate_digits ?? ''} type={pt(v.plate_type)} width={160} /> : null}
                </div>
              </a>
            );
          })
        )}
      </div>
      <div style={{ position: 'fixed', bottom: 16, left: '50%', transform: 'translateX(-50%)' }}>
        <AppNav active="garage" resolveHref={hrefFor} />
      </div>
    </div>
  );
}
