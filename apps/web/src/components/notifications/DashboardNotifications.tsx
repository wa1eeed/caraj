'use client';

import { useState } from 'react';

export interface NItem { id: string; event: string; title: string; body: string; link?: string | null; ref_code?: string | null; read_at?: string | null; created_at: string }

type Cat = 'order' | 'money' | 'alert' | 'sys';
const CAT: Record<Cat, { path: string; bg: string; fg: string; cta: string }> = {
  order: { path: 'M4 6h16M4 12h16M4 18h10', bg: '#E7EEFA', fg: '#1D4A8C', cta: 'عرض' },
  money: { path: 'M12 3v18M17 7H9.5a2.5 2.5 0 000 5h5a2.5 2.5 0 010 5H7', bg: '#E3EFEA', fg: '#0B4539', cta: 'الكشف' },
  alert: { path: 'M12 3l9 16H3zM12 10v4M12 17h.01', bg: '#FBE4DD', fg: '#912018', cta: 'الرد' },
  sys: { path: 'M12 15a3 3 0 100-6 3 3 0 000 6zM4 12a8 8 0 0116 0', bg: '#F0EEE8', fg: '#34424C', cta: 'مراجعة' },
};
function catOf(event: string): Cat {
  const p = event.split('.')[0]!;
  if (['settlement', 'invoice', 'payment'].includes(p)) return 'money';
  if (p === 'claim') return 'alert';
  if (['entitlement', 'auth', 'driver', 'sys'].includes(p)) return 'sys';
  return 'order';
}
const ago = (iso: string) => {
  const s = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 3600) return `قبل ${Math.max(1, Math.floor(s / 60))} د`;
  if (s < 86400) return `قبل ${Math.floor(s / 3600)} س`;
  if (s < 2 * 86400) return 'أمس';
  return `قبل ${Math.floor(s / 86400)} ي`;
};

const RULES: [string, [boolean, boolean, boolean]][] = [
  ['طلبات جديدة', [true, true, false]], ['المطالبات والنزاعات', [true, true, true]], ['التسويات والفواتير', [true, false, true]],
  ['حالة السائقين', [true, false, false]], ['الأمان وتسجيل الدخول', [true, true, true]],
];

export function DashboardNotifications({ items: initial }: { items: NItem[] }) {
  const [items, setItems] = useState(initial);
  const [f, setF] = useState<'all' | 'unread' | Cat>('all');

  const readAll = async () => {
    await fetch('/api/notifications/read-all', { method: 'POST', credentials: 'include' }).catch(() => undefined);
    setItems((xs) => xs.map((x) => ({ ...x, read_at: x.read_at ?? new Date().toISOString() })));
  };
  const open = (it: NItem) => {
    if (!it.read_at) {
      fetch(`/api/notifications/read/${it.id}`, { method: 'POST', credentials: 'include' }).catch(() => undefined);
      setItems((xs) => xs.map((x) => (x.id === it.id ? { ...x, read_at: new Date().toISOString() } : x)));
    }
    if (it.link) window.location.href = it.link;
  };

  const unreadCount = items.filter((x) => !x.read_at).length;
  const visible = items.filter((it) => f === 'all' ? true : f === 'unread' ? !it.read_at : catOf(it.event) === f);
  const FILTERS: [typeof f, string][] = [['all', 'الكل'], ['unread', `غير المقروءة ${unreadCount}`], ['order', 'الطلبات'], ['money', 'المالية'], ['alert', 'التنبيهات'], ['sys', 'النظام']];
  const pill = (on: boolean): React.CSSProperties => ({ height: 34, padding: '0 12px', borderRadius: 999, fontFamily: 'inherit', fontSize: 13, fontWeight: 600, cursor: 'pointer', ...(on ? { background: '#0E1B24', color: '#FFFFFF', border: '1px solid #0E1B24' } : { background: '#FFFFFF', color: '#34424C', border: '1px solid #CFCBC0' }) });
  const chip = (on: boolean): React.CSSProperties => ({ fontSize: 11.5, fontWeight: 700, borderRadius: 6, padding: '2px 7px', ...(on ? { background: '#E3EFEA', color: '#0B4539' } : { background: '#F4F3EF', color: '#A7A399', textDecoration: 'line-through' }) });

  return (
    <main style={{ padding: '28px 32px', display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div>
        <h1 style={{ margin: 0, fontFamily: "'Readex Pro', sans-serif", fontSize: 28, fontWeight: 600 }}>الإشعارات</h1>
        <p style={{ margin: '6px 0 0', color: '#5A6670' }}>كل ما يحتاج انتباهك، مع رابط مباشر للإجراء. نفس المركز في كل البوابات.</p>
      </div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 20, alignItems: 'flex-start' }}>
        <section style={{ flex: '999 1 560px', minWidth: 0, background: '#FFFFFF', border: '1px solid #E6E4DE', borderRadius: 16, overflow: 'hidden' }}>
          <div style={{ padding: '14px 18px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap', borderBottom: '1px solid #F0EEE8' }}>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>{FILTERS.map(([k, t]) => <button key={k} onClick={() => setF(k)} style={pill(f === k)}>{t}</button>)}</div>
            <button onClick={readAll} style={{ height: 36, padding: '0 16px', borderRadius: 10, border: '1px solid #CFCBC0', background: '#FFFFFF', color: '#0E1B24', fontFamily: 'inherit', fontWeight: 600, fontSize: 14, cursor: 'pointer' }}>تعليم الكل كمقروء</button>
          </div>
          {visible.length ? visible.map((it) => {
            const c = CAT[catOf(it.event)];
            const un = !it.read_at;
            return (
              <div key={it.id} style={{ display: 'flex', gap: 12, alignItems: 'flex-start', padding: '14px 18px', borderBottom: '1px solid #F0EEE8', background: un ? '#FBFAF6' : undefined }}>
                <span style={{ width: 38, height: 38, borderRadius: 10, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, background: c.bg, color: c.fg }}>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden="true"><path d={c.path} /></svg>
                </span>
                <span style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 3 }}>
                  <b style={{ fontSize: 14.5 }}>{it.title}</b>
                  <span style={{ fontSize: 13.5, color: '#34424C' }}>{it.body}</span>
                  <span style={{ color: '#5A6670', fontSize: 13 }}>{ago(it.created_at)} · داخل المنصة</span>
                </span>
                <button onClick={() => open(it)} style={{ fontSize: 13.5, fontWeight: 700, whiteSpace: 'nowrap', color: '#0F5C4D', background: 'none', border: 0, cursor: 'pointer', fontFamily: 'inherit', padding: 0 }}>{c.cta} ←</button>
                {un ? <span aria-label="غير مقروء" style={{ width: 9, height: 9, borderRadius: '50%', background: '#D4502F', flexShrink: 0, marginTop: 6 }} /> : null}
              </div>
            );
          }) : (
            <div style={{ padding: '60px 20px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8, textAlign: 'center' }}>
              <span style={{ width: 56, height: 56, borderRadius: '50%', background: '#F0EEE8', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#5A6670" strokeWidth={2} aria-hidden="true"><path d="M6 16V11a6 6 0 0112 0v5l2 2H4zM10 20a2 2 0 004 0" /></svg>
              </span>
              <b>لا توجد إشعارات هنا</b>
              <span style={{ color: '#5A6670', fontSize: 13 }}>ستظهر هنا عند حدوث شيء يخص هذا القسم.</span>
            </div>
          )}
        </section>
        <aside style={{ flex: '1 1 300px', minWidth: 0, background: '#FFFFFF', border: '1px solid #E6E4DE', borderRadius: 16, padding: 18, display: 'flex', flexDirection: 'column', gap: 10 }}>
          <h2 style={{ margin: 0, fontSize: 17 }}>كيف تصلك الإشعارات</h2>
          <span style={{ color: '#5A6670', fontSize: 13 }}>داخل المنصة دائماً، والرسائل النصية عبر Authentica، والبريد عبر Resend.</span>
          {RULES.map(([t, ch]) => (
            <div key={t} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, borderBottom: '1px solid #F0EEE8', paddingBottom: 8 }}>
              <span style={{ fontSize: 13.5, fontWeight: 600 }}>{t}</span>
              <span style={{ display: 'flex', gap: 4 }}>{['المنصة', 'SMS', 'بريد'].map((x, i) => <span key={x} style={chip(ch[i]!)}>{x}</span>)}</span>
            </div>
          ))}
          <a href="/notifications/prefs" style={{ height: 44, display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: 10, border: '1px solid #CFCBC0', background: '#FFFFFF', color: '#0E1B24', fontFamily: 'inherit', fontWeight: 600, fontSize: 14, textDecoration: 'none' }}>تعديل التفضيلات</a>
        </aside>
      </div>
    </main>
  );
}
