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
      <div style={{ maxWidth: 420, margin: '0 auto', padding: '24px 18px 120px', display: 'flex', flexDirection: 'column', gap: 16 }}>
        <h1 style={{ margin: 0, fontFamily: "'Readex Pro', sans-serif", fontSize: 26, fontWeight: 600 }}>المحفظة</h1>
        <WalletView balanceMinor={w.balanceMinor} movements={w.movements} />
      </div>
      <div style={{ position: 'fixed', bottom: 16, left: '50%', transform: 'translateX(-50%)' }}>
        <AppNav active="home" resolveHref={hrefFor} />
      </div>
    </div>
  );
}
