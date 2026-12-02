'use client';
import { useState } from 'react';

interface Item { id: string; event: string; title: string; body: string; link?: string | null; ref_code?: string | null; read_at?: string | null; created_at: string }
const ICON: Record<string, { path: string; bg: string; fg: string }> = {
  'order.en_route': { path: 'M3 16V7h11v9M14 10h4l3 3v3h-7M7 19a2 2 0 100-4 2 2 0 000 4zM17 19a2 2 0 100-4 2 2 0 000 4z', bg: '#E7EEFA', fg: '#1D4A8C' },
  'handover.done': { path: 'M5 12l4 4L19 7', bg: '#E3EFEA', fg: '#0B4539' },
  'auction.outbid': { path: 'M14 9l-7 7-3-3M20 6l-9 9', bg: '#F3E8F7', fg: '#6B2C85' },
  'auction.won': { path: 'M12 2l3 7h7l-5.5 4 2 7-6.5-4-6.5 4 2-7L2 9h7z', bg: '#F3E8F7', fg: '#6B2C85' },
  'storage.expiring': { path: 'M12 8v4l3 3M12 2a10 10 0 100 20 10 10 0 000-20z', bg: '#FDF1D6', fg: '#6B4700' },
  'payment.captured': { path: 'M3 7h18v10H3zM3 11h18', bg: '#E3EFEA', fg: '#0B4539' },
};
const ago = (iso: string) => {
  const s = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 3600) return `قبل ${Math.max(1, Math.floor(s / 60))} د`;
  if (s < 86400) return `قبل ${Math.floor(s / 3600)} س`;
  return `قبل ${Math.floor(s / 86400)} ي`;
};

export function NotificationsInbox({ items: initial, unread: initialUnread }: { items: Item[]; unread: number }) {
  const [items, setItems] = useState(initial);
  const [unread, setUnread] = useState(initialUnread);

  async function readAll() {
    await fetch('/api/v1/notifications/read-all', { method: 'POST', credentials: 'include' }).catch(() => undefined);
    setItems((xs) => xs.map((x) => ({ ...x, read_at: x.read_at ?? new Date().toISOString() })));
    setUnread(0);
  }
  async function open(it: Item) {
    if (!it.read_at) { fetch(`/api/v1/notifications/read/${it.id}`, { method: 'POST', credentials: 'include' }).catch(() => undefined); setUnread((u) => Math.max(0, u - 1)); }
    if (it.link) window.location.href = it.link;
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h1 style={{ margin: 0, fontFamily: "'Readex Pro', sans-serif", fontSize: 26, fontWeight: 600 }}>التنبيهات{unread ? <span style={{ fontSize: 14, color: '#F2B33D', marginInlineStart: 8 }}>{unread} جديد</span> : null}</h1>
        <a href="/notifications/prefs" aria-label="الإعدادات" style={{ color: '#5A6670' }}>
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} aria-hidden="true"><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 11-2.83 2.83l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-4 0v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 11-2.83-2.83l.06-.06a1.65 1.65 0 00.33-1.82 1.65 1.65 0 00-1.51-1H3a2 2 0 010-4h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 112.83-2.83l.06.06a1.65 1.65 0 001.82.33H9a1.65 1.65 0 001-1.51V3a2 2 0 014 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 112.83 2.83l-.06.06a1.65 1.65 0 00-.33 1.82V9c.14.31.43.54.76.66" /></svg>
        </a>
      </div>
      {unread ? <button onClick={readAll} style={{ alignSelf: 'flex-start', fontSize: 13, color: '#0F5C4D', background: 'none', border: 0, cursor: 'pointer', fontFamily: 'inherit', fontWeight: 600 }}>تعليم الكل كمقروء</button> : null}
      {items.length === 0 ? (
        <div style={{ background: '#FFFFFF', borderRadius: 20, border: '1px solid #E6E4DE', padding: 28, textAlign: 'center', color: '#6A747C' }}>لا تنبيهات.</div>
      ) : (
        items.map((it) => {
          const ic = ICON[it.event] ?? { path: 'M12 8v4l3 3', bg: '#F0EEE8', fg: '#34424C' };
          return (
            <button key={it.id} onClick={() => open(it)} style={{ textAlign: 'right', cursor: 'pointer', fontFamily: 'inherit', background: it.read_at ? '#FFFFFF' : '#F5FBF8', border: `1px solid ${it.read_at ? '#E6E4DE' : '#CBE6DA'}`, borderRadius: 18, padding: 16, display: 'flex', gap: 12, alignItems: 'flex-start' }}>
              <span style={{ width: 40, height: 40, flex: '0 0 40px', borderRadius: 12, background: ic.bg, color: ic.fg, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.9} aria-hidden="true"><path d={ic.path} /></svg>
              </span>
              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 3, minWidth: 0 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                  <b style={{ fontSize: 14 }}>{it.title}</b>
                  <span style={{ fontSize: 11, color: '#8696A1', whiteSpace: 'nowrap' }}>{ago(it.created_at)}</span>
                </div>
                <span style={{ fontSize: 12.5, color: '#5A6670' }}>{it.body}</span>
              </div>
            </button>
          );
        })
      )}
    </div>
  );
}
