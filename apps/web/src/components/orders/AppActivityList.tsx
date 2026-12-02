'use client';

import { useState } from 'react';

export type ActKind = 'tr' | 'st' | 'au' | 'cl';
export type ActTone = 'ok' | 'warn' | 'bad' | 'info' | 'pur' | 'neu';
export interface ActItem { kind: ActKind; title: string; detail: string; code: string; status: string; tone: ActTone; href: string; group: 'active' | 'done' }

const TONE: Record<ActTone, [string, string]> = { ok: ['#E3EFEA', '#0B4539'], warn: ['#FDF1D6', '#6B4700'], bad: ['#FBE4DD', '#912018'], info: ['#E7EEFA', '#1D4A8C'], pur: ['#F3E8F7', '#6B2C85'], neu: ['#F0EEE8', '#34424C'] };
const ICON: Record<ActKind, [string, string, string]> = {
  tr: ['M3 16V7h11v9M14 10h4l3 3v3h-7M7 19a2 2 0 100-4 2 2 0 000 4zM17 19a2 2 0 100-4 2 2 0 000 4z', '#E7EEFA', '#1D4A8C'],
  st: ['M3 10l9-6 9 6v10H3zM8 20v-6h8v6', '#E3EFEA', '#0F5C4D'],
  au: ['M14 5l5 5M11 8l5 5M4 20l7-7M9 6l9 9', '#F3E8F7', '#6B2C85'],
  cl: ['M12 3l9 16H3zM12 10v4M12 17h.01', '#FBE4DD', '#912018'],
};

export function AppActivityList({ items }: { items: ActItem[] }) {
  const [f, setF] = useState<'active' | 'done' | 'all'>('active');
  const TABS: [typeof f, string][] = [['active', 'الجارية'], ['done', 'المكتملة'], ['all', 'الكل']];
  const list = items.filter((i) => f === 'all' || i.group === f);

  const tabBtn = (on: boolean): React.CSSProperties => ({ height: 36, padding: '0 14px', borderRadius: 999, border: 0, fontFamily: 'inherit', fontSize: 13.5, fontWeight: 600, cursor: 'pointer', ...(on ? { background: '#0B1620', color: '#FFFFFF' } : { background: '#FFFFFF', color: '#34424C' }) });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div style={{ display: 'flex', gap: 6 }}>
        {TABS.map(([k, t]) => <button key={k} onClick={() => setF(k)} style={tabBtn(f === k)}>{t}</button>)}
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {list.map((i, idx) => {
          const [path, bg, fg] = ICON[i.kind];
          const [pbg, pfg] = TONE[i.tone];
          return (
            <a key={`${i.code}-${idx}`} href={i.href} style={{ background: '#FFFFFF', borderRadius: 20, padding: 12, display: 'flex', gap: 12, alignItems: 'center', textDecoration: 'none', color: '#0B1620' }}>
              <span style={{ width: 48, height: 48, borderRadius: 14, flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', background: bg, color: fg }}>
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden="true"><path d={path} /></svg>
              </span>
              <span style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 3 }}>
                <span style={{ display: 'flex', justifyContent: 'space-between', gap: 6 }}>
                  <b style={{ fontSize: 14.5, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{i.title}</b>
                  <span style={{ fontSize: 11.5, fontWeight: 700, borderRadius: 999, padding: '3px 9px', whiteSpace: 'nowrap', background: pbg, color: pfg }}>{i.status}</span>
                </span>
                <span style={{ fontSize: 12, color: '#6A747C', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{i.detail}</span>
                <span style={{ fontSize: 11.5, color: '#6A747C' }} dir="ltr">{i.code}</span>
              </span>
            </a>
          );
        })}
        {!list.length ? <div style={{ background: '#FFFFFF', borderRadius: 20, padding: 28, textAlign: 'center', color: '#6A747C' }}>لا طلبات في هذه الفئة.</div> : null}
      </div>
    </div>
  );
}
