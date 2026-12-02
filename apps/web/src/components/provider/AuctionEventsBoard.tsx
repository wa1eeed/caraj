'use client';

import { useState } from 'react';

interface Event { id: string; title: string; format: string; visibility: string; status: string; starts_at?: string; ends_at?: string; lots: string | number; live_lots: string | number; sold_lots: string | number }
interface ReadyLot { code: string; start_minor?: string | number; reserve_minor?: string | number; event_id?: string | null; make_text?: string; year?: number }
interface Result { code: string; lot_no: number; status: string; start_minor?: string | number; reserve_minor?: string | number; current_bid_minor?: string | number; bid_count?: number; make_text?: string; year?: number; hammer_minor?: string | number }

const STATUS: Record<string, [string, string, string]> = {
  draft: ['مسودة', '#F0EEE8', '#34424C'], scheduled: ['مجدول', '#E7EEFA', '#1D4A8C'], live: ['جارٍ', '#E3EFEA', '#0B4539'],
  paused: ['متوقف مؤقتاً', '#FDF1D6', '#6B4700'], closed: ['منتهٍ', '#F0EEE8', '#34424C'], suspended: ['موقوف', '#FBE4DD', '#912018'], cancelled: ['ملغى', '#FBE4DD', '#912018'],
};
const LOT_STATUS: Record<string, string> = { sold: 'بيع', below_reserve: 'دون الاحتياطي', withdrawn: 'سُحب', live: 'جارٍ', ready: 'جاهز', relisted: 'أُعيد', seller_accepted: 'قبله البائع' };
const sar = (m?: string | number) => (m ? `${(Number(m) / 100).toLocaleString('en-US')} ر.س` : '—');

export function AuctionEventsBoard({ initialEvents, readyLots }: { initialEvents: Event[]; readyLots: ReadyLot[] }) {
  const [events, setEvents] = useState(initialEvents);
  const [title, setTitle] = useState('');
  const [startsAt, setStartsAt] = useState('');
  const [endsAt, setEndsAt] = useState('');
  const [picked, setPicked] = useState<Record<string, boolean>>({});
  const [results, setResults] = useState<Record<string, Result[]>>({});
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const create = async () => {
    setBusy(true); setMsg(null);
    try {
      const listingCodes = Object.entries(picked).filter(([, v]) => v).map(([k]) => k);
      const r = await fetch('/api/provider/auctions/events', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ title, startsAt, endsAt, listingCodes }) });
      const d = await r.json();
      if (r.ok) { setEvents((e) => [{ id: d.id, title, format: 'timed_staggered', visibility: 'both', status: 'scheduled', starts_at: startsAt, ends_at: endsAt, lots: d.attachedLots, live_lots: 0, sold_lots: 0 }, ...e]); setTitle(''); setStartsAt(''); setEndsAt(''); setPicked({}); setMsg(`أُنشئ المزاد (${d.attachedLots} لوت)`); }
      else setMsg(d.error === 'invalid_dates' ? 'تواريخ غير صحيحة' : d.error ?? 'تعذّر الإنشاء');
    } finally { setBusy(false); }
  };
  const op = async (id: string, path: 'open' | 'close') => {
    setBusy(true); setMsg(null);
    try {
      const r = await fetch(`/api/provider/auctions/events/${id}/${path}`, { method: 'POST' });
      const d = await r.json();
      if (r.ok) { setEvents((e) => e.map((x) => (x.id === id ? { ...x, status: d.status, live_lots: path === 'open' ? d.liveLots : 0, sold_lots: path === 'close' ? d.sold : x.sold_lots } : x))); setMsg(path === 'open' ? `فُتح المزاد · ${d.liveLots} لوت مباشر` : `أُغلق · بيع ${d.sold} من ${d.lots}`); if (path === 'close') void loadResults(id); }
      else setMsg(d.error ?? 'تعذّر');
    } finally { setBusy(false); }
  };
  const loadResults = async (id: string) => {
    const r = await fetch(`/api/provider/auctions/events/${id}/results`);
    if (r.ok) {
      const data: Result[] = await r.json();
      setResults((p) => ({ ...p, [id]: data }));
    }
  };

  const freeLots = readyLots.filter((l) => !l.event_id);

  return (
    <div style={{ padding: '28px 32px', display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div><h1 style={{ margin: 0, fontFamily: "'Readex Pro', sans-serif", fontSize: 28, fontWeight: 600 }}>إنشاء المزادات ونتائجها</h1><p style={{ margin: '6px 0 0', color: '#5A6670' }}>أنشئ فعالية، أضف اللوتات الجاهزة، افتحها لتبدأ المزايدة بإغلاق متدرّج، ثم أغلقها لتسوية النتائج.</p></div>
      {msg ? <div style={{ fontSize: 13.5, color: '#0B4539', fontWeight: 600 }}>{msg}</div> : null}

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 20, alignItems: 'flex-start' }}>
        <section style={{ flex: '1 1 320px', minWidth: 0, background: '#FFFFFF', border: '1px solid #E6E4DE', borderRadius: 16, padding: 22, display: 'flex', flexDirection: 'column', gap: 12 }}>
          <h2 style={{ margin: 0, fontSize: 18 }}>مزاد جديد</h2>
          <label style={{ fontSize: 13, fontWeight: 600, color: '#34424C', display: 'flex', flexDirection: 'column', gap: 6 }}>العنوان<input value={title} onChange={(e) => setTitle(e.target.value)} style={inp} /></label>
          <label style={{ fontSize: 13, fontWeight: 600, color: '#34424C', display: 'flex', flexDirection: 'column', gap: 6 }}>يبدأ<input type="datetime-local" value={startsAt} onChange={(e) => setStartsAt(e.target.value)} style={inp} /></label>
          <label style={{ fontSize: 13, fontWeight: 600, color: '#34424C', display: 'flex', flexDirection: 'column', gap: 6 }}>ينتهي<input type="datetime-local" value={endsAt} onChange={(e) => setEndsAt(e.target.value)} style={inp} /></label>
          <span style={{ fontSize: 13, fontWeight: 600, color: '#34424C' }}>لوتات جاهزة ({freeLots.length})</span>
          {freeLots.length ? freeLots.map((l) => {
            const on = !!picked[l.code];
            return (
              <button key={l.code} onClick={() => setPicked((p) => ({ ...p, [l.code]: !on }))} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: 10, borderRadius: 12, cursor: 'pointer', fontFamily: 'inherit', color: '#0E1B24', background: on ? '#F1F7F4' : '#FFFFFF', border: on ? '1px solid #0F5C4D' : '1px solid #E6E4DE', textAlign: 'right' }}>
                <span style={{ width: 24, height: 24, borderRadius: 7, display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, flexShrink: 0, background: on ? '#0F5C4D' : '#FFFFFF', color: '#FFFFFF', border: on ? 0 : '2px solid #A7A399' }}>{on ? '✓' : ''}</span>
                <span style={{ flex: 1, minWidth: 0 }}><b style={{ fontSize: 13.5 }}>{[l.make_text, l.year].filter(Boolean).join(' ') || l.code}</b><br /><span dir="ltr" style={{ fontSize: 12, color: '#5A6670' }}>{l.code} · بداية {sar(l.start_minor)}</span></span>
              </button>
            );
          }) : <span style={{ fontSize: 13, color: '#6A747C' }}>لا لوتات جاهزة — اقبل طلبات الإدراج وأدرجها أولاً.</span>}
          <button onClick={create} disabled={busy || !title || !startsAt || !endsAt} style={{ height: 46, borderRadius: 12, border: 0, background: '#0F5C4D', color: '#FFFFFF', fontWeight: 700, fontSize: 14, cursor: 'pointer', fontFamily: 'inherit', opacity: !title || !startsAt || !endsAt ? 0.6 : 1 }}>إنشاء المزاد</button>
        </section>

        <section style={{ flex: '999 1 480px', minWidth: 0, display: 'flex', flexDirection: 'column', gap: 12 }}>
          {events.map((ev) => {
            const s = STATUS[ev.status] ?? STATUS.draft;
            const res = results[ev.id];
            return (
              <div key={ev.id} style={{ background: '#FFFFFF', border: '1px solid #E6E4DE', borderRadius: 16, padding: 18, display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                  <div><b style={{ fontSize: 15 }}>{ev.title}</b><br /><span style={{ fontSize: 12.5, color: '#5A6670' }} dir="ltr">{ev.starts_at?.slice(0, 16)?.replace('T', ' ')} → {ev.ends_at?.slice(0, 16)?.replace('T', ' ')}</span></div>
                  <span style={{ fontSize: 12, fontWeight: 700, borderRadius: 999, padding: '3px 10px', background: s[1], color: s[2] }}>{s[0]}</span>
                </div>
                <div style={{ display: 'flex', gap: 14, fontSize: 13, color: '#5A6670' }}><span>اللوتات: <b style={{ color: '#0E1B24' }}>{String(ev.lots)}</b></span><span>مباشر: <b style={{ color: '#0E1B24' }}>{String(ev.live_lots)}</b></span><span>مبيع: <b style={{ color: '#0E1B24' }}>{String(ev.sold_lots)}</b></span></div>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  {ev.status === 'scheduled' ? <button onClick={() => op(ev.id, 'open')} disabled={busy} style={btnGreen}>فتح المزاد</button> : null}
                  {ev.status === 'live' ? <button onClick={() => op(ev.id, 'close')} disabled={busy} style={btnDark}>إغلاق وتسوية</button> : null}
                  {ev.status === 'closed' || res ? <button onClick={() => loadResults(ev.id)} disabled={busy} style={btnGhost}>عرض النتائج</button> : null}
                </div>
                {res ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6, borderTop: '1px solid #F0EEE8', paddingTop: 10 }}>
                    {res.map((r) => (
                      <div key={r.code} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
                        <span>{r.lot_no}. {[r.make_text, r.year].filter(Boolean).join(' ')}</span>
                        <span style={{ fontWeight: 600 }}>{LOT_STATUS[r.status] ?? r.status}{r.hammer_minor ? ` · ${sar(r.hammer_minor)}` : ''}</span>
                      </div>
                    ))}
                  </div>
                ) : null}
              </div>
            );
          })}
          {!events.length ? <div style={{ background: '#FFFFFF', border: '1px solid #E6E4DE', borderRadius: 16, padding: 28, textAlign: 'center', color: '#6A747C' }}>لا مزادات بعد.</div> : null}
        </section>
      </div>
    </div>
  );
}

const inp: React.CSSProperties = { height: 42, border: '1px solid #CFCBC0', borderRadius: 10, padding: '0 10px', fontFamily: 'inherit', fontSize: 14 };
const btnGreen: React.CSSProperties = { height: 40, padding: '0 16px', borderRadius: 10, border: 0, background: '#0F5C4D', color: '#FFFFFF', fontWeight: 700, fontSize: 13.5, cursor: 'pointer', fontFamily: 'inherit' };
const btnDark: React.CSSProperties = { ...btnGreen, background: '#0B1620' };
const btnGhost: React.CSSProperties = { height: 40, padding: '0 14px', borderRadius: 10, border: '1px solid #CFCBC0', background: '#FFFFFF', color: '#34424C', fontWeight: 600, fontSize: 13.5, cursor: 'pointer', fontFamily: 'inherit' };
