import { AppNav, Plate, type PlateType } from '@caraj/ui';
import { apiGet } from '@/lib/api';
import { hrefFor } from '@/lib/routes';
import { BidPanel } from '@/components/auctions/BidPanel';
import { InspectionCard, type Inspection } from '@/components/auctions/InspectionCard';
import { WatchButton } from '@/components/auctions/WatchButton';

interface Lot {
  code: string; make?: string; model?: string; year?: number;
  plate_letters?: string; plate_digits?: string; plate_type?: string; odometer_km?: number; color?: string;
  current_bid_minor?: string | number; start_minor: string | number; increment_minor: string | number; bid_count: number; status: string; viewing_hours?: string | null; event_title?: string;
  inspection?: Inspection | null;
  bids: { amount_minor: string | number; at: string }[];
}
const plateType = (t?: string): PlateType => (t === 'transport' ? 'transport' : t === 'truck' ? 'truck' : 'private');
const sar = (m: string | number) => (Number(m) / 100).toLocaleString('en-US');
const chip: React.CSSProperties = { fontSize: 12, fontWeight: 600, background: '#FFFFFF', borderRadius: 999, padding: '6px 10px', display: 'inline-flex', alignItems: 'center', gap: 5 };

export default async function AuctionLotPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  let l: Lot | null = null;
  let watching = false;
  try { l = await apiGet<Lot>(`/auctions/lots/${code}`); } catch { l = null; }
  try { watching = (await apiGet<{ watching: boolean }>(`/auctions/mine/watching/${code}`)).watching; } catch { /* not signed in */ }
  return (
    <div dir="rtl" style={{ fontFamily: "'IBM Plex Sans Arabic', sans-serif", background: '#F6F4EF', minHeight: '100vh', color: '#0E1B24' }}>
      <div style={{ maxWidth: 420, margin: '0 auto', padding: '20px 18px 120px', display: 'flex', flexDirection: 'column', gap: 16 }}>
        <a href="/auctions" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: '#5A6670', textDecoration: 'none', fontSize: 14 }}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden="true"><path d="M9 6l6 6-6 6" /></svg>
          المزادات
        </a>
        {!l ? (
          <div style={{ background: '#FFFFFF', borderRadius: 20, border: '1px solid #E6E4DE', padding: 28, textAlign: 'center', color: '#6A747C' }}>تعذّر العثور على اللوت.</div>
        ) : (
          <>
            <div style={{ background: '#FFFFFF', borderRadius: 20, border: '1px solid #E6E4DE', padding: 20, display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
                <div style={{ minWidth: 0 }}>
                  <b className="t" style={{ fontFamily: "'Readex Pro', sans-serif", fontSize: 20 }}>{[l.make, l.model, l.year].filter(Boolean).join(' ')}</b>
                  <div dir="ltr" style={{ fontFamily: "'Readex Pro', sans-serif", fontSize: 12.5, color: '#5A6670', letterSpacing: 1 }}>{l.code}{l.event_title ? ` · ${l.event_title}` : ''}</div>
                </div>
                <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexShrink: 0 }}>
                  <span style={{ fontSize: 11.5, fontWeight: 700, color: '#6B2C85', background: '#F3E8F7', borderRadius: 999, padding: '4px 10px' }}>{l.bid_count} مزايدة</span>
                  <WatchButton code={l.code} initialWatching={watching} />
                </div>
              </div>
              {l.plate_letters ? <Plate letters={l.plate_letters} digits={l.plate_digits ?? ''} type={plateType(l.plate_type)} width={170} /> : null}
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                {l.odometer_km ? <span style={chip}>{l.odometer_km.toLocaleString('en-US')} كم</span> : null}
                {l.color ? <span style={chip}>{l.color}</span> : null}
                {l.viewing_hours ? <span style={chip}>معاينة {l.viewing_hours}</span> : null}
                {l.inspection ? <span style={{ ...chip, color: '#0B4539' }}>✓ تقرير فحص</span> : null}
              </div>
            </div>

            {l.inspection ? <InspectionCard inspection={l.inspection} /> : null}

            <BidPanel code={l.code} currentMinor={Number(l.current_bid_minor ?? 0)} startMinor={Number(l.start_minor)} incrementMinor={Number(l.increment_minor)} live={l.status === 'live'} />

            {l.bids.length ? (
              <div style={{ background: '#FFFFFF', borderRadius: 20, border: '1px solid #E6E4DE', padding: 18, display: 'flex', flexDirection: 'column', gap: 8 }}>
                <b style={{ fontSize: 15 }}>آخر المزايدات</b>
                {l.bids.slice(0, 6).map((b, i) => (
                  <div key={i} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
                    <span style={{ color: '#6A747C' }}>{new Date(b.at).toLocaleTimeString('ar', { hour: '2-digit', minute: '2-digit' })}</span>
                    <b style={{ fontFamily: "'Readex Pro', sans-serif" }}>{sar(b.amount_minor)} ر.س</b>
                  </div>
                ))}
              </div>
            ) : null}
          </>
        )}
      </div>
      <div style={{ position: 'fixed', bottom: 16, left: '50%', transform: 'translateX(-50%)' }}>
        <AppNav active="auctions" resolveHref={hrefFor} />
      </div>
    </div>
  );
}
