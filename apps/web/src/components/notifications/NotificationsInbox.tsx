'use client';
import { useState } from 'react';

interface Item { id: string; event: string; title: string; body: string; link?: string | null; ref_code?: string | null; read_at?: string | null; created_at: string }

// event prefix → icon + tint; auction → المزادات filter, everything else → طلباتي
const PREFIX: Record<string, { path: string; bg: string; fg: string }> = {
  auction: { path: 'M14 4l6 6M11 7l6 6M14 10l-9 9M13 21h8', bg: '#F3E8F7', fg: '#6B2C85' },
  order: { path: 'M3 16V7h11v9M14 10h4l3 3v3h-7M7 19a2 2 0 100-4 2 2 0 000 4zM17 19a2 2 0 100-4 2 2 0 000 4z', bg: '#E7EEFA', fg: '#1D4A8C' },
  handover: { path: 'M5 12l4 4L19 7', bg: '#E3EFEA', fg: '#0B4539' },
  payment: { path: 'M3 7h18v10H3zM3 11h18', bg: '#E3EFEA', fg: '#0B4539' },
  storage: { path: 'M3 10l9-6 9 6v10H3zM7 20v-6h10v6', bg: '#FDF1D6', fg: '#6B4700' },
  claim: { path: 'M12 3l9 16H3zM12 10v4M12 17h.01', bg: '#FBE4DD', fg: '#912018' },
  entitlement: { path: 'M12 8v5l3 2M12 2a10 10 0 100 20 10 10 0 000-20z', bg: '#F0EEE8', fg: '#34424C' },
};
const iconFor = (event: string) => PREFIX[event.split('.')[0]!] ?? { path: 'M12 8v4l3 3M12 2a10 10 0 100 20 10 10 0 000-20z', bg: '#F0EEE8', fg: '#34424C' };
const isAuction = (event: string) => event.startsWith('auction');

const ago = (iso: string) => {
  const s = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 3600) return `قبل ${Math.max(1, Math.floor(s / 60))} د`;
  if (s < 86400) return `قبل ${Math.floor(s / 3600)} س`;
  return `قبل ${Math.floor(s / 86400)} ي`;
};
const bucket = (iso: string): 'today' | 'week' | 'earlier' => {
  const d = new Date(iso); const now = new Date();
  if (d.toDateString() === now.toDateString()) return 'today';
  if (now.getTime() - d.getTime() < 7 * 86400000) return 'week';
  return 'earlier';
};
const GROUPS: [string, string][] = [['today', 'اليوم'], ['week', 'هذا الأسبوع'], ['earlier', 'أقدم']];

export function NotificationsInbox({ items: initial, unread: initialUnread }: { items: Item[]; unread: number }) {
  const [items, setItems] = useState(initial);
  const [unread, setUnread] = useState(initialUnread);
  const [f, setF] = useState<'all' | 'order' | 'auction'>('all');

  async function readAll() {
    await fetch('/api/v1/notifications/read-all', { method: 'POST', credentials: 'include' }).catch(() => undefined);
    setItems((xs) => xs.map((x) => ({ ...x, read_at: x.read_at ?? new Date().toISOString() })));
    setUnread(0);
  }
  async function open(it: Item) {
    if (!it.read_at) {
      fetch(`/api/v1/notifications/read/${it.id}`, { method: 'POST', credentials: 'include' }).catch(() => undefined);
      setItems((xs) => xs.map((x) => (x.id === it.id ? { ...x, read_at: new Date().toISOString() } : x)));
      setUnread((u) => Math.max(0, u - 1));
    }
    if (it.link) window.location.href = it.link;
  }

  const FILTERS: [typeof f, string][] = [['all', 'الكل'], ['order', 'طلباتي'], ['auction', 'المزادات']];
  const visible = items.filter((it) => f === 'all' || (f === 'auction' ? isAuction(it.event) : !isAuction(it.event)));
  const tabBtn = (on: boolean): React.CSSProperties => ({ height: 36, padding: '0 14px', borderRadius: 999, border: 0, fontFamily: 'inherit', fontSize: 13.5, fontWeight: 600, cursor: 'pointer', ...(on ? { background: '#0B1620', color: '#FFFFFF' } : { background: '#FFFFFF', color: '#34424C' }) });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
        <h1 style={{ margin: 0, fontFamily: "'Readex Pro', sans-serif", fontSize: 26, fontWeight: 600 }}>الإشعارات{unread ? <span style={{ fontSize: 14, color: '#F2B33D', marginInlineStart: 8 }}>{unread} جديد</span> : null}</h1>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          {unread ? <button onClick={readAll} style={{ fontSize: 13.5, color: '#0F5C4D', background: 'none', border: 0, cursor: 'pointer', fontFamily: 'inherit', fontWeight: 700 }}>قراءة الكل</button> : null}
          <a href="/notifications/prefs" aria-label="الإعدادات" style={{ color: '#5A6670', display: 'flex' }}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} aria-hidden="true"><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 11-2.83 2.83l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-4 0v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 11-2.83-2.83l.06-.06a1.65 1.65 0 00.33-1.82 1.65 1.65 0 00-1.51-1H3a2 2 0 010-4h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 112.83-2.83l.06.06a1.65 1.65 0 001.82.33H9a1.65 1.65 0 001-1.51V3a2 2 0 014 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 112.83 2.83l-.06.06a1.65 1.65 0 00-.33 1.82V9c.14.31.43.54.76.66" /></svg>
          </a>
        </div>
      </div>

      <div style={{ display: 'flex', gap: 6 }}>
        {FILTERS.map(([k, t]) => <button key={k} onClick={() => setF(k)} style={tabBtn(f === k)}>{t}</button>)}
      </div>

      {visible.length === 0 ? (
        <div style={{ background: '#FFFFFF', borderRadius: 20, border: '1px solid #E6E4DE', padding: 28, textAlign: 'center', color: '#6A747C' }}>لا إشعارات.</div>
      ) : (
        GROUPS.map(([gk, gt]) => {
          const g = visible.filter((it) => bucket(it.created_at) === gk);
          if (!g.length) return null;
          return (
            <div key={gk} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <span style={{ fontSize: 12.5, fontWeight: 700, color: '#6A747C', paddingTop: 6 }}>{gt}</span>
              {g.map((it) => {
                const ic = iconFor(it.event);
                const un = !it.read_at;
                return (
                  <button key={it.id} onClick={() => open(it)} style={{ textAlign: 'right', cursor: 'pointer', fontFamily: 'inherit', background: un ? '#FFFFFF' : 'rgba(255,255,255,0.55)', border: 0, boxShadow: un ? '0 10px 24px -18px rgba(11,22,32,0.35)' : 'none', borderRadius: 20, padding: 12, display: 'flex', gap: 12, alignItems: 'center' }}>
                    <span style={{ width: 48, height: 48, flex: '0 0 48px', borderRadius: 14, background: ic.bg, color: ic.fg, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden="true"><path d={ic.path} /></svg>
                    </span>
                    <span style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 2 }}>
                      <b style={{ fontSize: 14 }}>{it.title}</b>
                      <span style={{ fontSize: 12.5, color: '#4A5761', lineHeight: 1.5 }}>{it.body}</span>
                      <span style={{ fontSize: 11.5, color: '#6A747C' }}>{ago(it.created_at)}</span>
                    </span>
                    {un ? <span aria-label="غير مقروء" style={{ width: 9, height: 9, borderRadius: '50%', background: '#D4502F', flexShrink: 0 }} /> : null}
                  </button>
                );
              })}
            </div>
          );
        })
      )}
    </div>
  );
}
