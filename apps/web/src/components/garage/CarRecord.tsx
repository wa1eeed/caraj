'use client';

import { useState } from 'react';

interface Step { label: string; to_status: string; at: string }
export interface CarOrder { code: string; service: string; status: string; total_minor: string | number; created_at: string; from_label?: string; to_label?: string; steps: Step[] }

const sar = (m: string | number) => `${(Number(m) / 100).toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 2 })} ر.س`;
const M = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
const fmtDate = (iso: string) => { const d = new Date(iso); return `${d.getDate()} ${M[d.getMonth()]}`; };
const fmtTime = (iso: string) => { const d = new Date(iso); return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };

// service → tab key + icon path + tint
const SVC: Record<string, { key: string; path: string; bg: string; fg: string; label: string }> = {
  transport: { key: 'tr', path: 'M3 7h11v9H3zM14 10h4l3 3v3h-7z', bg: '#E3EFEA', fg: '#0B4539', label: 'نقل' },
  storage: { key: 'st', path: 'M3 10l9-6 9 6v10H3zM7 20v-6h10v6', bg: '#E7EEFA', fg: '#1D4A8C', label: 'تخزين' },
  auction: { key: 'au', path: 'M14 4l6 6M11 7l6 6M14 10l-9 9M13 21h8', bg: '#FDF1D6', fg: '#6B4700', label: 'مزاد' },
  ownership: { key: 'au', path: 'M7 16l-4-4 4-4M3 12h12M17 8l4 4-4 4', bg: '#FDF1D6', fg: '#6B4700', label: 'نقل ملكية' },
};
const STATUS: Record<string, [string, string, string]> = {
  pending_provider: ['بانتظار المزوّد', '#F3E8F7', '#6B2C85'], accepted: ['جارٍ', '#FDF1D6', '#6B4700'], assigned: ['جارٍ', '#FDF1D6', '#6B4700'],
  in_progress: ['جارٍ', '#FDF1D6', '#6B4700'], delivered: ['جارٍ', '#FDF1D6', '#6B4700'], completed: ['مكتمل', '#E3EFEA', '#0B4539'],
  cancelled: ['ملغى', '#F0EEE8', '#34424C'], rejected: ['ملغى', '#F0EEE8', '#34424C'], expired: ['منتهٍ', '#F0EEE8', '#34424C'],
};

const title = (o: CarOrder): string => {
  if (o.service === 'transport') return `نقل · ${[o.from_label, o.to_label].filter(Boolean).join(' ← ')}`;
  if (o.service === 'storage') return 'تخزين';
  if (o.service === 'auction') return 'طلب إدراج في مزاد';
  return SVC[o.service]?.label ?? o.service;
};

export function CarRecord({ orders }: { orders: CarOrder[] }) {
  const [tab, setTab] = useState('all');
  const [open, setOpen] = useState<string | null>(orders[0]?.code ?? null);

  const total = orders.reduce((a, o) => a + Number(o.total_minor), 0);
  const TABS: [string, string][] = [['all', 'الكل'], ['tr', 'نقل'], ['st', 'تخزين'], ['au', 'مزاد']];
  const list = orders.filter((o) => tab === 'all' || SVC[o.service]?.key === tab);

  const tabBtn = (on: boolean): React.CSSProperties => ({ flex: 1, height: 38, borderRadius: 12, fontFamily: 'inherit', fontWeight: 600, fontSize: 13, cursor: 'pointer', ...(on ? { background: '#0B1620', color: '#FFFFFF', border: 0 } : { background: '#FFFFFF', color: '#34424C', border: '1px solid #E6E2D8' }) });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <b style={{ fontFamily: "'Readex Pro', sans-serif", fontSize: 17, fontWeight: 600 }}>سجل السيارة</b>
        <span style={{ fontSize: 12.5, color: '#6A747C' }}>{orders.length} طلبات · {sar(total)}</span>
      </div>
      <div style={{ display: 'flex', gap: 6 }}>
        {TABS.map(([k, t]) => <button key={k} onClick={() => setTab(k)} style={tabBtn(tab === k)}>{t}</button>)}
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {list.map((o) => {
          const svc = SVC[o.service] ?? SVC.transport;
          const [stLabel, stBg, stFg] = STATUS[o.status] ?? [o.status, '#F0EEE8', '#34424C'];
          const isOpen = open === o.code;
          return (
            <div key={o.code} style={{ background: '#FFFFFF', borderRadius: 20, overflow: 'hidden', border: '1px solid #EEEAE0' }}>
              <button onClick={() => setOpen(isOpen ? null : o.code)} aria-expanded={isOpen} style={{ width: '100%', border: 0, background: 'transparent', fontFamily: 'inherit', color: '#0B1620', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 12, padding: '12px 14px', textAlign: 'right' }}>
                <span style={{ width: 40, height: 40, borderRadius: 12, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, background: svc.bg, color: svc.fg }}>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden="true"><path d={svc.path} /></svg>
                </span>
                <span style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 2, minWidth: 0 }}>
                  <span style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                    <b style={{ fontSize: 14, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{title(o)}</b>
                    <span style={{ fontSize: 11, fontWeight: 700, borderRadius: 999, padding: '3px 8px', background: stBg, color: stFg, flexShrink: 0 }}>{stLabel}</span>
                  </span>
                  <span style={{ fontSize: 12, color: '#6A747C' }}><span dir="ltr" style={{ fontFamily: "'Readex Pro', sans-serif", letterSpacing: 1 }}>{o.code}</span> · {fmtDate(o.created_at)} · {Number(o.total_minor) > 0 ? sar(o.total_minor) : '—'}</span>
                </span>
              </button>
              {isOpen && o.steps.length ? (
                <div style={{ padding: '0 14px 12px', display: 'flex', flexDirection: 'column' }}>
                  {o.steps.map((s, i) => (
                    <div key={i} style={{ display: 'flex', gap: 10 }}>
                      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', width: 12, paddingTop: 4 }}>
                        <span style={{ width: 10, height: 10, borderRadius: '50%', flexShrink: 0, background: i < o.steps.length - 1 || o.status === 'completed' ? '#0F5C4D' : '#F2B33D' }} />
                        {i < o.steps.length - 1 ? <span style={{ width: 2, flex: 1, background: '#EEEAE0', minHeight: 12 }} /> : null}
                      </div>
                      <div style={{ flex: 1, paddingBottom: 10, display: 'flex', justifyContent: 'space-between', gap: 8, fontSize: 12.5 }}>
                        <span>{s.label}</span>
                        <span style={{ color: '#6A747C', whiteSpace: 'nowrap' }}>{fmtTime(s.at)}</span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : null}
            </div>
          );
        })}
        {!list.length ? <div style={{ background: '#FFFFFF', borderRadius: 20, border: '1px solid #EEEAE0', padding: 24, textAlign: 'center', color: '#6A747C', fontSize: 13.5 }}>لا طلبات في هذه الفئة.</div> : null}
      </div>
    </div>
  );
}
