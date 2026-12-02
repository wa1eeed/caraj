'use client';

import { useState } from 'react';

interface Bid { code: string; status: string; current_bid_minor?: string | number; closes_at?: string | null; make?: string; model?: string; year?: number; my_max?: string | number }
interface Won { code: string; stage: string; hammer_minor: string | number; make?: string; model?: string; year?: number }
interface Watch { code: string; status: string; current_bid_minor?: string | number; start_minor?: string | number; closes_at?: string | null; make?: string; model?: string; year?: number; event_title?: string | null }
interface Sell { code: string; status: string; reserve_minor?: string | number; make?: string; model?: string; year?: number; provider_name?: string; net_at_reserve_minor?: string | number | null }
export interface Mine { bids: Bid[]; won: Won[]; watch: Watch[]; sell: Sell[]; depositMinor: number; depositHouse?: string | null }

const sar = (m?: string | number | null): string => (m != null && Number(m) > 0 ? `${Math.round(Number(m) / 100).toLocaleString('en-US')} ر.س` : '—');
const car = (x: { make?: string; model?: string; year?: number }): string => [x.make, x.model, x.year].filter(Boolean).join(' ');
type Tone = 'ok' | 'warn' | 'bad' | 'info' | 'neu';
const TONE: Record<Tone, [string, string]> = { ok: ['#E3EFEA', '#0B4539'], warn: ['#FDF1D6', '#6B4700'], bad: ['#FBE4DD', '#912018'], info: ['#E7EEFA', '#1D4A8C'], neu: ['#F0EEE8', '#34424C'] };
const pill = (t: Tone): React.CSSProperties => ({ fontSize: 11.5, fontWeight: 700, borderRadius: 999, padding: '3px 9px', whiteSpace: 'nowrap', background: TONE[t][0], color: TONE[t][1] });
const closeLabel = (iso?: string | null): string => {
  if (!iso) return '';
  const d = new Date(iso);
  return `يُغلق ${d.toLocaleTimeString('ar', { hour: 'numeric', minute: '2-digit' })}`;
};

const WON_STAGE: Record<string, [string, Tone]> = { payment: ['بانتظار السداد', 'warn'], ownership: ['نقل الملكية', 'info'], delivery: ['التسليم', 'info'], seller_payout: ['مكتملة', 'ok'], done: ['مكتملة', 'ok'], defaulted: ['متعثرة', 'bad'], seller_decision: ['بانتظار البائع', 'warn'] };
const SELL_STEPS = ['طلب الإدراج', 'قبول المزوّد وموعد الفحص', 'الفحص', 'النشر في مزاد', 'البيع', 'استلام المبلغ'];
const sellStep = (status: string): number => ({ new: 1, need_more_photos: 1, inspection_booked: 2, accepted: 3, listed: 4, withdrawn: -1, declined: -1 }[status] ?? 1);

const cardStyle: React.CSSProperties = { background: '#FFFFFF', borderRadius: 20, padding: 12, display: 'flex', gap: 12, alignItems: 'center', textDecoration: 'none', color: '#0B1620' };
const thumb: React.CSSProperties = { width: 76, height: 58, borderRadius: 12, background: '#EEECE6', flexShrink: 0 };

export function MyAuctionsView({ mine }: { mine: Mine }) {
  const [tab, setTab] = useState<'bids' | 'won' | 'watch' | 'sell'>('bids');
  const tabs: [typeof tab, string][] = [['bids', 'مزايداتي'], ['won', 'فزت بها'], ['watch', 'أتابعها'], ['sell', 'أبيعها']];

  const tabBtn = (on: boolean): React.CSSProperties => ({ height: 36, padding: '0 13px', borderRadius: 999, border: 0, fontFamily: 'inherit', fontSize: 13, fontWeight: 600, cursor: 'pointer', whiteSpace: 'nowrap', ...(on ? { background: '#0B1620', color: '#FFFFFF' } : { background: '#FFFFFF', color: '#34424C' }) });

  const empty = (t: string) => <div style={{ background: '#FFFFFF', borderRadius: 20, padding: 28, textAlign: 'center', color: '#6A747C' }}>{t}</div>;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div style={{ display: 'flex', gap: 6, overflowX: 'auto', paddingBottom: 2 }}>
        {tabs.map(([k, t]) => <button key={k} onClick={() => setTab(k)} style={tabBtn(tab === k)}>{t}</button>)}
      </div>

      {tab === 'bids' ? (
        <>
          {mine.bids.length ? mine.bids.map((b) => {
            const leading = b.status === 'live' && Number(b.my_max) >= Number(b.current_bid_minor);
            const [st, tone]: [string, Tone] = b.status === 'sold' ? (Number(b.my_max) >= Number(b.current_bid_minor) ? ['فزت بها', 'info'] : ['بيعت لغيرك', 'neu'])
              : b.status === 'below_reserve' ? ['تحت الحد', 'warn'] : leading ? ['أنت الأعلى', 'ok'] : ['تجاوزك مزايد', 'bad'];
            return (
              <a key={b.code} href={`/auctions/${b.code}`} style={cardStyle}>
                <span aria-hidden style={thumb} />
                <span style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 3 }}>
                  <b style={{ fontSize: 14.5 }}>{car(b)}</b>
                  <span style={{ fontSize: 12, color: '#6A747C' }}><span dir="ltr">{b.code}</span>{b.closes_at && b.status === 'live' ? ` · ${closeLabel(b.closes_at)}` : ''}</span>
                  <span style={{ display: 'flex', gap: 6, alignItems: 'center' }}><span style={pill(tone)}>{st}</span><b style={{ fontFamily: "'Readex Pro', sans-serif", fontSize: 13.5 }}>{sar(b.current_bid_minor)}</b></span>
                </span>
                <span style={{ fontSize: 12, fontWeight: 700, color: leading ? '#0F5C4D' : '#912018', whiteSpace: 'nowrap' }}>{b.status === 'live' ? (leading ? 'زيادة' : 'زايد') : 'فتح'}</span>
              </a>
            );
          }) : empty('لا مزايدات بعد.')}
          {mine.depositMinor > 0 ? <div style={{ background: '#FFFFFF', borderRadius: 20, padding: '12px 14px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 13 }}><span>عربون محجوز · {mine.depositHouse ?? '—'} · سقفك {Math.round((mine.depositMinor / 100) * 50).toLocaleString('en-US')}</span><b style={{ fontFamily: "'Readex Pro', sans-serif" }}>{sar(mine.depositMinor)}</b></div> : null}
        </>
      ) : null}

      {tab === 'won' ? (
        mine.won.length ? mine.won.map((w) => {
          const [st, tone] = WON_STAGE[w.stage] ?? [w.stage, 'neu' as Tone];
          return (
            <a key={w.code} href="/orders" style={cardStyle}>
              <span aria-hidden style={thumb} />
              <span style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 3 }}>
                <b style={{ fontSize: 14.5 }}>{car(w)}</b>
                <span style={{ fontSize: 12, color: '#6A747C' }} dir="ltr">{w.code}</span>
                <span style={{ display: 'flex', gap: 6, alignItems: 'center' }}><span style={pill(tone)}>{st}</span><b style={{ fontFamily: "'Readex Pro', sans-serif", fontSize: 13.5 }}>{sar(w.hammer_minor)}</b></span>
              </span>
              <span style={{ fontSize: 12, fontWeight: 700, color: '#0F5C4D', whiteSpace: 'nowrap' }}>التفاصيل</span>
            </a>
          );
        }) : empty('لم تفز بأي سيارة بعد.')
      ) : null}

      {tab === 'watch' ? (
        mine.watch.length ? mine.watch.map((w) => {
          const live = w.status === 'live';
          const [st, tone]: [string, Tone] = live ? ['تتابعها', 'neu'] : ['مجدول', 'info'];
          return (
            <a key={w.code} href={`/auctions/${w.code}`} style={cardStyle}>
              <span aria-hidden style={thumb} />
              <span style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 3 }}>
                <b style={{ fontSize: 14.5 }}>{car(w)}</b>
                <span style={{ fontSize: 12, color: '#6A747C' }}>{live ? closeLabel(w.closes_at) : (w.event_title ?? '')}</span>
                <span style={{ display: 'flex', gap: 6, alignItems: 'center' }}><span style={pill(tone)}>{st}</span><b style={{ fontFamily: "'Readex Pro', sans-serif", fontSize: 13.5 }}>{sar(w.current_bid_minor ?? w.start_minor)}</b></span>
              </span>
              <span style={{ fontSize: 12, fontWeight: 700, color: '#0F5C4D', whiteSpace: 'nowrap' }}>{live ? 'فتح' : 'تذكير'}</span>
            </a>
          );
        }) : empty('لا سيارات تتابعها بعد.')
      ) : null}

      {tab === 'sell' ? (
        mine.sell.length ? mine.sell.map((s) => {
          const now = sellStep(s.status);
          const terminal = now < 0;
          return (
            <div key={s.code} style={{ background: '#FFFFFF', borderRadius: 20, padding: 14, display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                <span aria-hidden style={{ ...thumb, width: 72, height: 52 }} />
                <span style={{ flex: 1, display: 'flex', flexDirection: 'column' }}><b style={{ fontSize: 15 }}>{car(s)}</b><span style={{ fontSize: 12, color: '#6A747C' }}><span dir="ltr">{s.code}</span>{s.provider_name ? ` · ${s.provider_name}` : ''}</span></span>
                {terminal ? <span style={pill('neu')}>{s.status === 'declined' ? 'مرفوض' : 'مسحوب'}</span> : null}
              </div>
              {!terminal ? SELL_STEPS.map((t, i) => {
                const state = i < now ? 'done' : i === now ? 'now' : 'todo';
                const dot: React.CSSProperties = { width: 24, height: 24, borderRadius: '50%', fontSize: 11.5, fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, ...(state === 'done' ? { background: '#0F5C4D', color: '#FFFFFF' } : state === 'now' ? { background: '#F2B33D', color: '#0B1620' } : { background: '#F0ECE3', color: '#6A747C' }) };
                return <div key={i} style={{ display: 'flex', gap: 10, alignItems: 'center' }}><span style={dot}>{state === 'done' ? '✓' : String(i + 1)}</span><b style={{ fontSize: 13.5, color: state === 'todo' ? '#6A747C' : '#0B1620' }}>{t}</b></div>;
              }) : null}
              {s.net_at_reserve_minor != null ? <div style={{ background: '#F6F4EF', borderRadius: 14, padding: '10px 12px', display: 'flex', justifyContent: 'space-between', fontSize: 13 }}><span>صافيك لو بيعت بحدّك الأدنى</span><b style={{ fontFamily: "'Readex Pro', sans-serif" }}>{sar(s.net_at_reserve_minor)}</b></div> : null}
            </div>
          );
        }) : empty('لا سيارات تعرضها للبيع بعد.')
      ) : null}
    </div>
  );
}
