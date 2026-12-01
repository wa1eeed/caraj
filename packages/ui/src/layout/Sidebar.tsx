/** Sidebar — faithful port of design-source/Sidebar.dc.html. 264px dark rail;
 *  provider portals build their menu from active modules (entitlement-driven). */
import type { CSSProperties } from 'react';
import { NAV_ICONS } from './icons';
import { PORTALS, buildProviderGroups, type NavGroup, type PortalKey } from './sidebar-config';

export interface SidebarProps {
  portal: PortalKey;
  active?: string;
  /** Provider portals only: comma list of active modules, e.g. "t,s,a,o". */
  modules?: string;
  /** Map a screen key to an href (default: identity). */
  resolveHref?: (screen: string) => string;
  brand?: string;
}

const UI = "'IBM Plex Sans Arabic', system-ui, sans-serif";
const ITEM_BASE: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 10,
  minHeight: 42,
  padding: '0 12px',
  borderRadius: 10,
  textDecoration: 'none',
  fontSize: 14,
  fontWeight: 500,
};

function CarajMark() {
  return (
    <svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="#F2B33D" strokeWidth={2.2} aria-hidden="true">
      <circle cx={12} cy={12} r={8} />
      <circle cx={12} cy={12} r={2.5} fill="#F2B33D" />
    </svg>
  );
}

export function Sidebar({ portal, active = '', modules, resolveHref = (s) => s, brand = 'كراج' }: SidebarProps) {
  const cfg = PORTALS[portal];
  let groups: NavGroup[];
  let mods: string[];
  if (cfg.kind === 'provider') {
    const built = buildProviderGroups(cfg, modules);
    groups = built.groups;
    mods = built.mods;
  } else {
    groups = cfg.groups;
    mods = [];
  }

  return (
    <nav
      dir="rtl"
      aria-label="القائمة الرئيسية"
      style={{ width: '100%', minHeight: 900, height: '100%', boxSizing: 'border-box', background: '#0B1620', color: '#C9D3DA', fontFamily: UI, padding: '20px 14px', display: 'flex', flexDirection: 'column', gap: 16 }}
    >
      {/* header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '0 8px' }}>
        <span style={{ width: 36, height: 36, borderRadius: 10, background: '#0F5C4D', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
          <CarajMark />
        </span>
        <span style={{ fontFamily: "'Readex Pro', sans-serif", fontWeight: 700, fontSize: 21, color: '#FFFFFF' }}>{brand}</span>
        <span style={{ marginRight: 'auto', fontSize: 11, fontWeight: 700, color: '#0B1620', background: '#F2B33D', borderRadius: 6, padding: '3px 8px' }}>{cfg.label}</span>
      </div>

      {/* org card */}
      <div style={{ background: '#132330', border: '1px solid #1E3341', borderRadius: 12, padding: 12, display: 'flex', flexDirection: 'column', gap: 8 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span style={{ width: 32, height: 32, borderRadius: 8, background: '#1F5E50', color: '#FFFFFF', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: 14, flexShrink: 0 }}>{cfg.initial}</span>
          <span style={{ display: 'flex', flexDirection: 'column', minWidth: 0 }}>
            <span style={{ color: '#FFFFFF', fontWeight: 600, fontSize: 14, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{cfg.org}</span>
            <span style={{ fontSize: 12, color: '#8FA1AD' }}>{cfg.sub}</span>
          </span>
        </div>
        {mods.length > 0 && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
            {mods.map((m) => (
              <span key={m} style={{ fontSize: 11, fontWeight: 600, color: '#BFE3D5', background: '#173B33', borderRadius: 999, padding: '2px 8px' }}>{m}</span>
            ))}
          </div>
        )}
      </div>

      {/* groups */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 2, flex: 1 }}>
        {groups.map((group, gi) => (
          <div key={gi} style={{ display: 'contents' }}>
            {group.title ? (
              <span style={{ fontSize: 11, letterSpacing: '0.3px', color: '#6F8492', padding: '14px 12px 6px', fontWeight: 600 }}>{group.title}</span>
            ) : null}
            {group.items.map((it) => {
              const isActive = it.key === active;
              return (
                <a
                  key={it.key}
                  href={resolveHref(it.screen)}
                  style={{ ...ITEM_BASE, ...(isActive ? { background: '#173B33', color: '#FFFFFF', boxShadow: 'inset -3px 0 0 #3FB68B' } : { color: '#C9D3DA' }) }}
                >
                  <svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d={NAV_ICONS[it.icon]} />
                  </svg>
                  <span style={{ flex: 1 }}>{it.label}</span>
                  {it.badge != null ? (
                    <span style={{ background: '#F2B33D', color: '#0B1620', borderRadius: 999, fontSize: 11, fontWeight: 700, padding: '1px 8px' }}>{it.badge}</span>
                  ) : null}
                </a>
              );
            })}
          </div>
        ))}
      </div>

      {/* footer */}
      <div style={{ borderTop: '1px solid #1E3341', paddingTop: 14, display: 'flex', alignItems: 'center', gap: 10, paddingInline: 8 }}>
        <span style={{ width: 34, height: 34, borderRadius: '50%', background: '#2A4250', color: '#FFFFFF', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: 13 }}>{cfg.userInitial}</span>
        <a href={resolveHref('AccountSettings')} aria-label="إعدادات الحساب" style={{ display: 'flex', flexDirection: 'column', flex: 1, minWidth: 0, textDecoration: 'none' }}>
          <span style={{ color: '#FFFFFF', fontSize: 14, fontWeight: 600 }}>{cfg.user}</span>
          <span style={{ fontSize: 12, color: '#8FA1AD' }}>{cfg.role}</span>
        </a>
        <a href={resolveHref('Login')} aria-label="تسجيل الخروج وتبديل الحساب" style={{ color: '#8FA1AD', display: 'flex', width: 36, height: 36, alignItems: 'center', justifyContent: 'center', borderRadius: 8 }}>
          <svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M15 4h4v16h-4M10 8l-4 4 4 4M6 12h10" />
          </svg>
        </a>
      </div>
    </nav>
  );
}
