'use client';

import { useEffect, useState } from 'react';

interface Lot { code: string; lot_no: number; current_bid_minor?: string | number; reserve_minor?: string | number; start_minor?: string | number; bid_count?: number; closes_at?: string; make_text?: string; year?: number; reserve_met?: boolean }
interface Kpis { live: number; overReserve: number; closed: number; salesMinor: number }
interface Bid { id: string; amount_minor: string | number; at: string; counted: boolean; needs_approval: boolean; retracted_at?: string | null; bidder_name?: string; bidder_kind: string }

const sar = (m?: string | number) => (m && Number(m) > 0 ? `${(Number(m) / 100).toLocaleString('en-US')} ر.س` : '—');
const clock = (iso?: string) => {
  if (!iso) return '—';
  const s = Math.floor((new Date(iso).getTime() - Date.now()) / 1000);
  if (s <= 0) return 'انتهى';
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

export function AuctionLiveConsole({ initialLots, kpis: initialKpis }: { initialLots: Lot[]; kpis: Kpis }) {
  const [lots, setLots] = useState(initialLots);
  const [kpis, setKpis] = useState(initialKpis);
  const [sel, setSel] = useState<string | null>(initialLots[0]?.code ?? null);
  const [bids, setBids] = useState<Bid[]>([]);
  const [now, setNow] = useState(Date.now());
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const cur = lots.find((l) => l.code === sel);

  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);
  const refreshBoard = async () => {
    const r = await fetch('/api/provider/auctions/live');
    if (r.ok) { const d = await r.json(); setLots(d.lots); setKpis(d.kpis); }
  };
  const loadBids = async (code: string) => {
    const r = await fetch(`/api/provider/auctions/live/lots/${code}/bids`);
    if (r.ok) setBids(await r.json());
  };
  useEffect(() => { if (sel) void loadBids(sel); }, [sel]);
  void now; // re-render each tick for the countdown

  const act = async (path: string, body?: unknown, after?: () => void) => {
    setBusy(true); setMsg(null);
    try {
      const r = await fetch(`/api/provider/auctions/live/${path}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
      const d = await r.json();
      if (r.ok) { setMsg('تم'); after?.(); await refreshBoard(); if (sel) await loadBids(sel); }
      else setMsg(d.error === 'reason_required' ? 'اكتب سبب السحب' : d.error ?? 'تعذّر');
    } finally { setBusy(false); }
  };

  const K: [string, string][] = [['لوتات مباشرة', String(kpis.live)], ['فوق الحد الأدنى', String(kpis.overReserve)], ['لوتات أُغلقت', String(kpis.closed)], ['قيمة المبيعات', sar(kpis.salesMinor)]];

  return (
    <div style={{ padding: '28px 32px', display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <div><h1 style={{ margin: 0, fontFamily: "'Readex Pro', sans-serif", fontSize: 28, fontWeight: 600 }}>التشغيل المباشر</h1><p style={{ margin: '6px 0 0', color: '#5A6670' }}>تابع اللوتات المباشرة، أغلق لوتاً، مدّد وقته، أو اسحب مزايدة مشبوهة.</p></div>
        <button onClick={refreshBoard} style={{ height: 40, padding: '0 16px', borderRadius: 10, border: '1px solid #CFCBC0', background: '#FFFFFF', fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit' }}>تحديث</button>
      </div>
      {msg ? <div style={{ fontSize: 13.5, color: '#0B4539', fontWeight: 600 }}>{msg}</div> : null}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(150px,1fr))', gap: 12 }}>
        {K.map(([t, v]) => <div key={t} style={{ background: '#FFFFFF', border: '1px solid #E6E4DE', borderRadius: 14, padding: 16 }}><span style={{ color: '#5A6670', fontSize: 13 }}>{t}</span><div style={{ fontFamily: "'Readex Pro', sans-serif", fontSize: 24, fontWeight: 700 }}>{v}</div></div>)}
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 20, alignItems: 'flex-start' }}>
        <section style={{ flex: '1 1 320px', minWidth: 0, background: '#FFFFFF', border: '1px solid #E6E4DE', borderRadius: 16, overflow: 'hidden' }}>
          <div style={{ padding: '14px 18px', fontWeight: 700, fontSize: 15, borderBottom: '1px solid #F0EEE8' }}>اللوتات المباشرة</div>
          {lots.map((l) => (
            <button key={l.code} onClick={() => setSel(l.code)} style={{ width: '100%', display: 'flex', gap: 10, alignItems: 'center', padding: '12px 16px', border: 0, borderTop: '1px solid #F0EEE8', fontFamily: 'inherit', color: '#0E1B24', cursor: 'pointer', background: l.code === sel ? '#F1F7F4' : '#FFFFFF', textAlign: 'right' }}>
              <span style={{ flex: 1, minWidth: 0 }}><b style={{ fontSize: 13.5 }}>{l.lot_no}. {[l.make_text, l.year].filter(Boolean).join(' ')}</b><br /><span dir="ltr" style={{ fontSize: 12, color: '#5A6670' }}>{l.code} · {sar(l.current_bid_minor)}</span></span>
              <span style={{ fontSize: 12, fontWeight: 700, borderRadius: 999, padding: '3px 9px', background: l.reserve_met ? '#E3EFEA' : '#F0EEE8', color: l.reserve_met ? '#0B4539' : '#34424C' }}>{clock(l.closes_at)}</span>
            </button>
          ))}
          {!lots.length ? <div style={{ padding: 24, textAlign: 'center', color: '#6A747C' }}>لا لوتات مباشرة الآن.</div> : null}
        </section>

        {cur ? (
          <aside style={{ flex: '999 1 440px', minWidth: 0, display: 'flex', flexDirection: 'column', gap: 16 }}>
            <section style={{ background: '#0B1620', color: '#FFFFFF', borderRadius: 16, padding: 22, display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
                <div><b style={{ fontSize: 18 }}>{cur.lot_no}. {[cur.make_text, cur.year].filter(Boolean).join(' ')}</b><br /><span dir="ltr" style={{ color: '#C3CDD4', fontFamily: "'Readex Pro', sans-serif" }}>{cur.code}</span></div>
                <span style={{ fontSize: 13, fontWeight: 700, color: cur.closes_at && new Date(cur.closes_at).getTime() <= now ? '#C9D3DA' : '#FFFFFF' }}>يُغلق بعد {clock(cur.closes_at)}</span>
              </div>
              <div><span style={{ fontSize: 12.5, color: '#C3CDD4' }}>أعلى مزايدة</span><br /><b style={{ fontFamily: "'Readex Pro', sans-serif", fontSize: 30, fontWeight: 700 }}>{sar(cur.current_bid_minor)}</b></div>
              <span style={{ fontSize: 13, fontWeight: 700, color: cur.reserve_met ? '#7FD1B2' : '#F2B33D' }}>{cur.reserve_met ? '✓ تجاوز الحد الأدنى · يُباع عند الإغلاق' : `تحت الحد الأدنى · يُعرض على البائع`}</span>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 4 }}>
                <button onClick={() => act(`lots/${cur.code}/close`)} disabled={busy} style={{ height: 42, padding: '0 16px', borderRadius: 10, border: 0, background: '#F2B33D', color: '#0B1620', fontWeight: 700, fontSize: 13.5, cursor: 'pointer', fontFamily: 'inherit' }}>إغلاق اللوت الآن</button>
                <button onClick={() => act(`lots/${cur.code}/extend`, { seconds: 120 })} disabled={busy} style={{ height: 42, padding: '0 16px', borderRadius: 10, border: '1px solid #35505F', background: 'transparent', color: '#FFFFFF', fontWeight: 600, fontSize: 13.5, cursor: 'pointer', fontFamily: 'inherit' }}>+ دقيقتان</button>
              </div>
            </section>

            <section style={{ background: '#FFFFFF', border: '1px solid #E6E4DE', borderRadius: 16, overflow: 'hidden' }}>
              <div style={{ padding: '14px 18px', fontWeight: 700, fontSize: 15, borderBottom: '1px solid #F0EEE8' }}>سجل المزايدات</div>
              {bids.length ? bids.map((b, i) => (
                <div key={b.id} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '12px 16px', borderTop: '1px solid #F0EEE8', background: i === 0 && b.counted && !b.retracted_at ? '#F1F7F4' : '#FFFFFF' }}>
                  <span style={{ flex: 1, minWidth: 0 }}><b style={{ fontSize: 13.5 }}>{b.bidder_name}</b> <span style={{ fontSize: 11.5, color: '#5A6670' }}>· {b.bidder_kind === 'company' ? 'شركة' : 'فرد'}{b.needs_approval ? ' · بانتظار اعتماد' : ''}{b.retracted_at ? ' · مسحوبة' : ''}</span></span>
                  <span style={{ fontFamily: "'Readex Pro', sans-serif", fontWeight: 700, fontSize: 14 }}>{sar(b.amount_minor)}</span>
                  {!b.retracted_at && b.counted ? <button onClick={() => { const reason = prompt('سبب سحب المزايدة؟') ?? ''; if (reason.trim()) void act(`bids/${b.id}/retract`, { reason }); }} disabled={busy} style={{ height: 30, padding: '0 10px', borderRadius: 8, border: '1px solid #E8B4A8', background: '#FFFFFF', color: '#912018', fontWeight: 600, fontSize: 12, cursor: 'pointer', fontFamily: 'inherit' }}>سحب</button> : null}
                </div>
              )) : <div style={{ padding: 20, textAlign: 'center', color: '#6A747C', fontSize: 13.5 }}>لا مزايدات على هذا اللوت بعد.</div>}
            </section>
          </aside>
        ) : null}
      </div>
    </div>
  );
}
