import { AppNav } from '@caraj/ui';
import { apiGet } from '@/lib/api';
import { hrefFor } from '@/lib/routes';
import { MyAuctionsView } from '@/components/auctions/MyAuctionsView';
import type { Mine } from '@/components/auctions/MyAuctionsView';

export default async function MyAuctionsPage() {
  let mine: Mine = { bids: [], won: [], watch: [], sell: [], depositMinor: 0, depositHouse: null };
  try {
    mine = await apiGet<Mine>('/auctions/mine');
  } catch {
    /* empty — show empty tabs */
  }
  return (
    <div dir="rtl" style={{ fontFamily: "'IBM Plex Sans Arabic', sans-serif", background: '#F6F4EF', minHeight: '100vh', color: '#0B1620' }}>
      <div style={{ maxWidth: 420, margin: '0 auto', padding: '20px 18px 110px', display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <a href="/auctions" aria-label="رجوع" style={{ width: 44, height: 44, borderRadius: 14, background: '#FFFFFF', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, textDecoration: 'none' }}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#0B1620" strokeWidth={2.2} aria-hidden="true"><path d="M9 6l6 6-6 6" /></svg>
          </a>
          <b style={{ fontFamily: "'Readex Pro', sans-serif", fontSize: 20, fontWeight: 600, flex: 1 }}>مزاداتي</b>
        </div>
        <MyAuctionsView mine={mine} />
      </div>
      <div style={{ position: 'fixed', bottom: 16, left: 0, right: 0, display: 'flex', justifyContent: 'center' }}>
        <AppNav active="auctions" resolveHref={hrefFor} />
      </div>
    </div>
  );
}
