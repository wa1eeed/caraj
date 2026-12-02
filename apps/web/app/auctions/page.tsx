import { AppNav, Plate, type PlateType } from '@caraj/ui';
import { apiGet } from '@/lib/api';
import { hrefFor } from '@/lib/routes';

interface Lot {
  code: string;
  make?: string; model?: string; year?: number;
  plate_letters?: string; plate_digits?: string; plate_type?: string; odometer_km?: number;
  current_bid_minor?: string | number; start_minor: string | number; bid_count: number; status: string; closes_at?: string | null; event_title?: string;
}
const plateType = (t?: string): PlateType => (t === 'transport' ? 'transport' : t === 'truck' ? 'truck' : 'private');
const sar = (m: string | number) => (Number(m) / 100).toLocaleString('en-US');

export default async function AppAuctionsPage() {
  let lots: Lot[] = [];
  try { lots = await apiGet<Lot[]>('/auctions/lots'); } catch { lots = []; }
  return (
    <div dir="rtl" style={{ fontFamily: "'IBM Plex Sans Arabic', sans-serif", background: '#F6F4EF', minHeight: '100vh', color: '#0E1B24' }}>
      <div style={{ maxWidth: 420, margin: '0 auto', padding: '24px 18px 110px', display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
          <h1 style={{ margin: 0, fontFamily: "'Readex Pro', sans-serif", fontSize: 26, fontWeight: 600 }}>المزادات</h1>
          <a href="/my-auctions" style={{ height: 38, padding: '0 14px', borderRadius: 999, background: '#FFFFFF', border: '1px solid #E6E4DE', color: '#0B1620', fontSize: 13, fontWeight: 600, display: 'flex', alignItems: 'center', textDecoration: 'none' }}>مزاداتي</a>
        </div>
        {lots.length === 0 ? (
          <div style={{ background: '#FFFFFF', borderRadius: 20, border: '1px solid #E6E4DE', padding: 28, textAlign: 'center', color: '#6A747C' }}>لا لوتات مفتوحة حالياً.</div>
        ) : (
          lots.map((l) => (
            <a key={l.code} href={`/auctions/${l.code}`} style={{ textDecoration: 'none', color: '#0E1B24' }}>
              <div style={{ background: '#FFFFFF', borderRadius: 20, border: '1px solid #E6E4DE', boxShadow: '0 10px 24px -18px rgba(11,22,32,0.35)', padding: 18, display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                    <b style={{ fontSize: 17 }}>{[l.make, l.model, l.year].filter(Boolean).join(' ')}</b>
                    <span style={{ fontSize: 12.5, color: '#6A747C' }}>{l.odometer_km ? `${l.odometer_km.toLocaleString('en-US')} كم · ` : ''}{l.event_title}</span>
                  </div>
                  <span style={{ fontSize: 11, fontWeight: 700, color: '#6B2C85', background: '#F3E8F7', borderRadius: 999, padding: '3px 9px' }}>{l.bid_count} مزايدة</span>
                </div>
                {l.plate_letters ? <Plate letters={l.plate_letters} digits={l.plate_digits ?? ''} type={plateType(l.plate_type)} width={150} /> : null}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid #F0EEE8', paddingTop: 10 }}>
                  <span style={{ fontSize: 12.5, color: '#6A747C' }}>أعلى مزايدة</span>
                  <b style={{ fontFamily: "'Readex Pro', sans-serif", fontSize: 18, color: '#6B2C85' }}>{sar(l.current_bid_minor ?? l.start_minor)} ر.س</b>
                </div>
              </div>
            </a>
          ))
        )}
      </div>
      <div style={{ position: 'fixed', bottom: 16, left: '50%', transform: 'translateX(-50%)' }}>
        <AppNav active="auctions" resolveHref={hrefFor} />
      </div>
    </div>
  );
}
