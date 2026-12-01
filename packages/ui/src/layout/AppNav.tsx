/** AppNav — faithful port of design-source/AppNav.dc.html. Floating bottom nav,
 *  5 tabs; active tab is an amber pill. */
export type AppTab = 'home' | 'services' | 'auctions' | 'orders' | 'garage';

export interface AppNavProps {
  active?: AppTab;
  resolveHref?: (screen: string) => string;
}

const TABS: [AppTab, string, string, string][] = [
  ['home', 'الرئيسية', 'AppHome', 'M4 11l8-7 8 7v9h-5v-6H9v6H4z'],
  ['services', 'الخدمات', 'AppServices', 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM16.5 13v7M13 16.5h7'],
  ['auctions', 'المزادات', 'AppAuctions', 'M14 4l6 6M11 7l6 6M14 10l-9 9M13 21h8'],
  ['orders', 'طلباتي', 'AppOrders', 'M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6'],
  ['garage', 'سياراتي', 'AppGarage', 'M4 15l1.5-5A2 2 0 017.4 8.5h9.2a2 2 0 011.9 1.5L20 15v4H4zM7 19v2M17 19v2M7.5 15h.01M16.5 15h.01'],
];

export function AppNav({ active = 'home', resolveHref = (s) => s }: AppNavProps) {
  return (
    <nav
      dir="rtl"
      aria-label="التنقّل الرئيسي"
      style={{ width: 358, height: 68, boxSizing: 'border-box', borderRadius: 24, background: '#0B1620', boxShadow: '0 18px 36px -14px rgba(11,22,32,0.55)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 10px', fontFamily: "'IBM Plex Sans Arabic', system-ui, sans-serif" }}
    >
      {TABS.map(([key, label, screen, d]) => {
        const on = key === active;
        return (
          <a
            key={key}
            href={resolveHref(screen)}
            aria-label={label}
            style={{ height: 48, borderRadius: 16, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, textDecoration: 'none', ...(on ? { background: '#F2B33D', color: '#0B1620', padding: '0 16px' } : { color: '#A9B6BF', width: 48 }) }}
          >
            <svg width={22} height={22} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d={d} />
            </svg>
            {on ? <span style={{ fontSize: 12.5, fontWeight: 700 }}>{label}</span> : null}
          </a>
        );
      })}
    </nav>
  );
}
