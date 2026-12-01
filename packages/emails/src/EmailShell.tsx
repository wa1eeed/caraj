import type { CSSProperties, ReactNode } from 'react';

/** Shared email layout (EmailTemplates.dc.html): 600px card, dark header with
 *  logo + كراج + tag, body (Readex title + text + optional detail + one CTA),
 *  footer (reason + legal + notification-preferences link). */
const UI = "'IBM Plex Sans Arabic', sans-serif";
const DISPLAY = "'Readex Pro', sans-serif";

export function EmailShell({ tag, title, footerReason, children }: { tag: string; title: string; footerReason: string; children: ReactNode }) {
  return (
    <div dir="rtl" style={{ width: 600, background: '#F4F3EF', borderRadius: 14, padding: 24, boxSizing: 'border-box', fontFamily: UI, color: '#0E1B24' }}>
      <div style={{ background: '#FFFFFF', borderRadius: 12, overflow: 'hidden', border: '1px solid #E6E4DE' }}>
        <div style={{ background: '#0B1620', padding: '18px 24px', display: 'flex', alignItems: 'center', gap: 10 }}>
          <span style={{ width: 30, height: 30, borderRadius: 9, background: '#0F5C4D', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="#F2B33D" strokeWidth={2.2} aria-hidden="true">
              <circle cx="12" cy="12" r="8" />
              <circle cx="12" cy="12" r="2.5" fill="#F2B33D" />
            </svg>
          </span>
          <b style={{ color: '#FFFFFF', fontFamily: DISPLAY, fontSize: 18 }}>كراج</b>
          <span style={{ marginRight: 'auto', color: '#8FA1AD', fontSize: 12 }}>{tag}</span>
        </div>
        <div style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 14 }}>
          <b style={{ fontFamily: DISPLAY, fontSize: 22, fontWeight: 600 }}>{title}</b>
          {children}
        </div>
        <div style={{ padding: '14px 24px', borderTop: '1px solid #F0EEE8', fontSize: 11.5, color: '#5A6670', lineHeight: 1.7 }}>
          {footerReason}
          <br />
          شركة كراج لتقنية المعلومات · الرياض · <a href="#" style={{ color: '#5A6670' }}>تفضيلات الإشعارات</a>
        </div>
      </div>
    </div>
  );
}

export function P({ children }: { children: ReactNode }) {
  return <p style={{ margin: 0, fontSize: 14.5, lineHeight: 1.8, color: '#34424C' }}>{children}</p>;
}

export function Detail({ rows }: { rows: [string, ReactNode][] }) {
  return (
    <div style={{ background: '#FAFAF8', borderRadius: 10, padding: '12px 14px', display: 'flex', flexDirection: 'column', gap: 6 }}>
      {rows.map(([k, v], i) => (
        <div key={i} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13.5 }}>
          <span style={{ color: '#5A6670' }}>{k}</span>
          <b>{v}</b>
        </div>
      ))}
    </div>
  );
}

export function Cta({ children, href = '#' }: { children: ReactNode; href?: string }) {
  const style: CSSProperties = { alignSelf: 'flex-start', background: '#0F5C4D', color: '#FFFFFF', textDecoration: 'none', fontWeight: 700, padding: '12px 22px', borderRadius: 10, fontSize: 15 };
  return (
    <a href={href} style={style}>
      {children}
    </a>
  );
}
