import { AppNav, Plate, type PlateType } from '@caraj/ui';
import { apiGet } from '@/lib/api';
import { hrefFor } from '@/lib/routes';
import { SERVICE_AR, ORDER_STATUS, routeLabel, vehicleLabel, money, type Order } from '@/lib/orders';

interface Vehicle { code: string; make?: string; model?: string; year?: number; plate_letters?: string; plate_digits?: string; plate_type?: string }
interface Wallet { balanceMinor: number }
interface Inbox { unread: number }
const plateType = (t?: string): PlateType => (t === 'transport' ? 'transport' : t === 'truck' ? 'truck' : 'private');
const sar = (m: number) => (m / 100).toLocaleString('en-US', { minimumFractionDigits: 2 });
const ACTIVE = new Set(['pending_provider', 'awaiting_customer', 'accepted', 'assigned', 'in_progress', 'delivered']);
const TONE: Record<string, [string, string]> = { success: ['#E3EFEA', '#0B4539'], warning: ['#FDF1D6', '#6B4700'], danger: ['#FBE4DD', '#912018'], info: ['#E7EEFA', '#1D4A8C'], purple: ['#F3E8F7', '#6B2C85'], neutral: ['#F0EEE8', '#34424C'] };

const Tile = ({ href, label, icon, bg }: { href: string; label: string; icon: string; bg: string }) => (
  <a href={href} style={{ flex: 1, textDecoration: 'none', color: '#0E1B24' }}>
    <div style={{ background: '#FFFFFF', borderRadius: 18, border: '1px solid #E6E4DE', padding: 16, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
      <span style={{ width: 44, height: 44, borderRadius: 14, background: bg, color: '#FFFFFF', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.9} aria-hidden="true"><path d={icon} /></svg>
      </span>
      <span style={{ fontSize: 13, fontWeight: 600 }}>{label}</span>
    </div>
  </a>
);

export default async function AppHomePage() {
  let vehicles: Vehicle[] = [];
  let orders: Order[] = [];
  let wallet: Wallet = { balanceMinor: 0 };
  let inbox: Inbox = { unread: 0 };
  try {
    [vehicles, orders, wallet, inbox] = await Promise.all([
      apiGet<Vehicle[]>('/vehicles'), apiGet<Order[]>('/orders'), apiGet<Wallet>('/money/wallet'), apiGet<Inbox>('/notifications'),
    ]);
  } catch {
    /* empty */
  }
  const active = orders.filter((o) => ACTIVE.has(o.status));

  return (
    <div dir="rtl" style={{ fontFamily: "'IBM Plex Sans Arabic', sans-serif", background: '#F6F4EF', minHeight: '100vh', color: '#0E1B24' }}>
      <div style={{ maxWidth: 420, margin: '0 auto', padding: '24px 18px 110px', display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h1 style={{ margin: 0, fontFamily: "'Readex Pro', sans-serif", fontSize: 24, fontWeight: 600 }}>كراج</h1>
          <a href="/notifications" aria-label="التنبيهات" style={{ position: 'relative', color: '#0E1B24' }}>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} aria-hidden="true"><path d="M18 8a6 6 0 00-12 0c0 7-3 9-3 9h18s-3-2-3-9M13.73 21a2 2 0 01-3.46 0" /></svg>
            {inbox.unread ? <span style={{ position: 'absolute', top: -4, insetInlineEnd: -4, minWidth: 16, height: 16, borderRadius: 999, background: '#F2B33D', color: '#0B1620', fontSize: 10, fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '0 4px' }}>{inbox.unread}</span> : null}
          </a>
        </div>

        <a href="/wallet" style={{ textDecoration: 'none' }}>
          <div style={{ background: '#0B1620', color: '#FFFFFF', borderRadius: 20, padding: 20, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div><div style={{ fontSize: 12.5, color: '#C3CDD4' }}>رصيد المحفظة</div><b style={{ fontFamily: "'Readex Pro', sans-serif", fontSize: 24, fontWeight: 700 }}>{sar(wallet.balanceMinor)} ر.س</b></div>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#F2B33D" strokeWidth={2} aria-hidden="true"><path d="M15 6l-6 6 6 6" /></svg>
          </div>
        </a>

        <div style={{ display: 'flex', gap: 10 }}>
          <Tile href="/transport" label="نقل" icon="M3 16V7h11v9M14 10h4l3 3v3h-7M7 19a2 2 0 100-4 2 2 0 000 4zM17 19a2 2 0 100-4 2 2 0 000 4z" bg="#1D4A8C" />
          <Tile href="/storage" label="تخزين" icon="M3 10l9-6 9 6v10H3zM8 20v-6h8v6" bg="#0F5C4D" />
          <Tile href="/auctions" label="مزادات" icon="M14 9l-7 7-3-3M20 6l-9 9" bg="#6B2C85" />
        </div>

        {active.length ? (
          <>
            <b style={{ fontSize: 15 }}>طلبات نشطة</b>
            {active.slice(0, 3).map((o) => {
              const st = ORDER_STATUS[o.status] ?? ORDER_STATUS.draft;
              const tone = TONE[st.tone] ?? TONE.neutral;
              return (
                <a key={o.code} href={o.service === 'storage' ? `/storage/${o.code}` : `/orders/${o.code}`} style={{ textDecoration: 'none', color: '#0E1B24' }}>
                  <div style={{ background: '#FFFFFF', borderRadius: 18, border: '1px solid #E6E4DE', padding: 16, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 2, minWidth: 0 }}>
                      <b style={{ fontSize: 14 }}>{SERVICE_AR[o.service]} {vehicleLabel(o)}</b>
                      <span style={{ fontSize: 12, color: '#6A747C', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{o.provider_name} · {routeLabel(o)}</span>
                    </div>
                    <span style={{ fontSize: 11.5, fontWeight: 700, borderRadius: 999, padding: '3px 9px', whiteSpace: 'nowrap', background: tone[0], color: tone[1] }}>{st.label}</span>
                  </div>
                </a>
              );
            })}
          </>
        ) : null}

        {vehicles.length ? (
          <>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <b style={{ fontSize: 15 }}>سياراتي</b>
              <a href="/garage" style={{ fontSize: 13, color: '#0F5C4D', textDecoration: 'none', fontWeight: 600 }}>الكل ›</a>
            </div>
            {vehicles.slice(0, 2).map((v) => (
              <a key={v.code} href={`/garage/${v.code}`} style={{ textDecoration: 'none', color: '#0E1B24' }}>
                <div style={{ background: '#FFFFFF', borderRadius: 18, border: '1px solid #E6E4DE', padding: 16, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <b style={{ fontSize: 14 }}>{[v.make, v.model, v.year].filter(Boolean).join(' ')}</b>
                  {v.plate_letters ? <Plate letters={v.plate_letters} digits={v.plate_digits ?? ''} type={plateType(v.plate_type)} width={110} /> : null}
                </div>
              </a>
            ))}
          </>
        ) : null}
      </div>
      <div style={{ position: 'fixed', bottom: 16, left: '50%', transform: 'translateX(-50%)' }}>
        <AppNav active="home" resolveHref={hrefFor} />
      </div>
    </div>
  );
}
