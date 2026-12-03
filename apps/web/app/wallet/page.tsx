import { AppNav } from '@caraj/ui';
import { apiGet } from '@/lib/api';
import { hrefFor } from '@/lib/routes';
import { WalletView } from '@/components/money/WalletView';

interface Wallet { balanceMinor: number; movements: { kind: string; ref_code?: string | null; memo?: string | null; created_at: string; delta_minor: string | number }[] }

export default async function AppWalletPage() {
  let w: Wallet = { balanceMinor: 0, movements: [] };
  try {
    w = await apiGet<Wallet>('/money/wallet');
  } catch {
    /* empty */
  }
  return (
    <div dir="rtl" style={{ fontFamily: "'IBM Plex Sans Arabic', sans-serif", background: '#F6F4EF', minHeight: '100vh', color: '#0E1B24' }}>
      <div style={{ maxWidth: 420, margin: '0 auto', padding: '18px 18px 120px', display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <a href={hrefFor('AppProfile')} aria-label="رجوع" style={{ width: 44, height: 44, borderRadius: 14, background: '#FFFFFF', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#0B1620" strokeWidth="2.2" aria-hidden="true"><path d="M9 6l6 6-6 6" /></svg>
          </a>
          <b style={{ fontFamily: "'Readex Pro', sans-serif", fontSize: 20, fontWeight: 600, flex: 1 }}>رصيد كراج</b>
        </div>
        <WalletView balanceMinor={w.balanceMinor} movements={w.movements} />
      </div>
      <div style={{ position: 'fixed', bottom: 16, left: '50%', transform: 'translateX(-50%)' }}>
        <AppNav active="home" resolveHref={hrefFor} />
      </div>
    </div>
  );
}
