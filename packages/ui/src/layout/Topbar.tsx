/** Topbar — faithful port of design-source/Topbar.dc.html. 68px white bar:
 *  breadcrumb, global search (⌘K), help, bell (red dot), optional primary action. */
export interface TopbarProps {
  section?: string;
  page?: string;
  action?: string;
  actionHref?: string;
  resolveHref?: (screen: string) => string;
  searchPlaceholder?: string;
}

const UI = "'IBM Plex Sans Arabic', system-ui, sans-serif";

export function Topbar({
  section = 'لوحة التحكم',
  page = 'نظرة عامة',
  action,
  actionHref = '#',
  resolveHref = (s) => s,
  searchPlaceholder = 'ابحث برقم الطلب أو اللوحة أو رقم الهيكل',
}: TopbarProps) {
  return (
    <header
      dir="rtl"
      style={{ width: '100%', boxSizing: 'border-box', minHeight: 68, background: '#FFFFFF', borderBottom: '1px solid #E6E4DE', fontFamily: UI, color: '#0E1B24', padding: '12px 32px', display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 16 }}
    >
      <nav aria-label="مسار التنقل" style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 14, color: '#5A6670', flex: '1 1 220px', minWidth: 0 }}>
        <span>{section}</span>
        <svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="#9AA5AD" strokeWidth={2} aria-hidden="true">
          <path d="M15 6l-6 6 6 6" />
        </svg>
        <span style={{ color: '#0E1B24', fontWeight: 600 }}>{page}</span>
      </nav>

      <label style={{ flex: '0 1 380px', minWidth: 200, display: 'flex', alignItems: 'center', gap: 10, height: 42, padding: '0 12px', borderRadius: 10, background: '#F4F3EF', border: '1px solid #E6E4DE' }}>
        <svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="#5A6670" strokeWidth={2} aria-hidden="true">
          <circle cx={11} cy={11} r={7} />
          <path d="M20 20l-3.5-3.5" />
        </svg>
        <input aria-label="بحث شامل" placeholder={searchPlaceholder} style={{ flex: 1, minWidth: 0, border: 0, outline: 0, background: 'transparent', fontFamily: 'inherit', fontSize: 14, color: '#0E1B24' }} />
        <kbd dir="ltr" style={{ fontFamily: "'Readex Pro', sans-serif", fontSize: 11, color: '#5A6670', background: '#FFFFFF', border: '1px solid #DAD7CE', borderRadius: 6, padding: '2px 6px' }}>⌘K</kbd>
      </label>

      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <a href={resolveHref('SupportCenter')} aria-label="المساعدة" style={{ width: 42, height: 42, borderRadius: 10, border: '1px solid #E6E4DE', background: '#FFFFFF', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="#34424C" strokeWidth={1.8} aria-hidden="true">
            <circle cx={12} cy={12} r={9} />
            <path d="M9.5 9a2.5 2.5 0 015 .5c0 1.5-2.5 2-2.5 3.5M12 17h.01" />
          </svg>
        </a>
        <a href={resolveHref('NotificationsCenter')} aria-label="الإشعارات، 3 جديدة" style={{ position: 'relative', width: 42, height: 42, borderRadius: 10, border: '1px solid #E6E4DE', background: '#FFFFFF', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}>
          <svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="#34424C" strokeWidth={1.8} aria-hidden="true">
            <path d="M6 16V11a6 6 0 0112 0v5l2 2H4zM10 20a2 2 0 004 0" />
          </svg>
          <span style={{ position: 'absolute', top: 8, left: 9, width: 8, height: 8, borderRadius: '50%', background: '#D4502F', border: '2px solid #FFFFFF' }} />
        </a>
        {action ? (
          <a href={actionHref} style={{ display: 'inline-flex', alignItems: 'center', gap: 8, height: 42, padding: '0 16px', borderRadius: 10, background: '#0F5C4D', color: '#FFFFFF', textDecoration: 'none', fontWeight: 600, fontSize: 14 }}>
            <svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" strokeWidth={2.4} aria-hidden="true">
              <path d="M12 5v14M5 12h14" />
            </svg>
            {action}
          </a>
        ) : null}
      </div>
    </header>
  );
}
