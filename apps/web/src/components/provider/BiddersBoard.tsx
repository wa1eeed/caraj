'use client';

import { useEffect, useState } from 'react';

export interface Bidder { id: string; kyc: string; kyc_verified_at?: string | null; status: string; name?: string; ref?: string; kind: string; deposit_minor?: string | number; bids?: string | number; wins?: string | number }
export interface BidderKpis { verified: number; depositsMinor: number; pending: number; unpaid: number }
interface Activity { amount_minor: string | number; at: string; lot_code: string; make?: string; year?: number }

const sar = (m?: string | number): string => (m && Number(m) > 0 ? `${Math.round(Number(m) / 100).toLocaleString('en-US')} ر.س` : '—');
type Tone = 'ok' | 'warn' | 'bad' | 'neu';
const STATUS: Record<string, [string, Tone]> = { active: ['نشط', 'ok'], pending: ['بانتظار التحقق', 'warn'], unpaid: ['متأخر في السداد', 'bad'], blocked: ['موقوف', 'neu'] };
const TONE: Record<Tone, React.CSSProperties> = { ok: { background: '#E3EFEA', color: '#0B4539' }, warn: { background: '#FDF1D6', color: '#6B4700' }, bad: { background: '#FBE4DD', color: '#912018' }, neu: { background: '#F0EEE8', color: '#34424C' } };
const badge = (t: Tone): React.CSSProperties => ({ fontSize: 12, fontWeight: 700, borderRadius: 999, padding: '3px 10px', ...TONE[t] });
const FILTERS: [string, string][] = [['all', 'الكل'], ['active', 'نشط'], ['pending', 'بانتظار التحقق'], ['unpaid', 'متأخر في السداد'], ['blocked', 'موقوف']];
const kycLabel = (b: Bidder): string => {
  const method = b.kyc === 'wathq' ? 'واثق' : 'نفاذ';
  return b.kyc_verified_at ? `${method} ✓` : `بانتظار ${method}`;
};
const th: React.CSSProperties = { textAlign: 'right', fontSize: 12, color: '#5A6670', fontWeight: 600, padding: '12px 14px', borderBottom: '1px solid #E6E4DE', background: '#FAFAF8', whiteSpace: 'nowrap' };
const td: React.CSSProperties = { padding: '12px 14px', borderBottom: '1px solid #F0EEE8', fontSize: 14, whiteSpace: 'nowrap' };
const muted: React.CSSProperties = { color: '#5A6670', fontSize: 13 };

export function BiddersBoard({ initial, kpis }: { initial: Bidder[]; kpis: BidderKpis }) {
  const [bidders, setBidders] = useState<Bidder[]>(initial);
  const [f, setF] = useState('all');
  const [selId, setSelId] = useState<string | null>(initial[0]?.id ?? null);
  const [activity, setActivity] = useState<Activity[]>([]);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  const sel = bidders.find((b) => b.id === selId) ?? null;
  const vis = bidders.filter((b) => f === 'all' || b.status === f);

  useEffect(() => {
    if (!selId) return;
    let live = true;
    void fetch(`/api/provider/auctions/bidders/${selId}/activity`).then((r) => (r.ok ? r.json() : [])).then((d) => { if (live) setActivity(d); }).catch(() => {});
    return () => { live = false; };
  }, [selId]);

  const toggleBlock = async () => {
    if (!sel) return;
    const blocked = sel.status === 'blocked';
    const reason = blocked ? '' : (prompt('سبب إيقاف المزايد؟ (مطلوب)') ?? '');
    if (!blocked && !reason.trim()) { setMsg('اكتب سبب الإيقاف'); return; }
    setBusy(true); setMsg(null);
    try {
      const r = await fetch(`/api/provider/auctions/bidders/${sel.id}/${blocked ? 'unblock' : 'block'}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(blocked ? {} : { reason }) });
      const d = await r.json();
      if (r.ok) { setBidders((bs) => bs.map((b) => (b.id === sel.id ? { ...b, status: d.status } : b))); setMsg(blocked ? 'أُلغي الإيقاف' : 'أُوقف المزايد'); }
      else setMsg(d.error === 'reason_required' ? 'اكتب سبب الإيقاف' : 'تعذّر تنفيذ الإجراء');
    } finally { setBusy(false); }
  };

  const chip = (on: boolean): React.CSSProperties => ({ height: 34, padding: '0 12px', borderRadius: 999, fontFamily: 'inherit', fontSize: 13, fontWeight: 600, cursor: 'pointer', ...(on ? { background: '#0E1B24', color: '#FFFFFF', border: '1px solid #0E1B24' } : { background: '#FFFFFF', color: '#34424C', border: '1px solid #CFCBC0' }) });
  const depMinor = Number(sel?.deposit_minor ?? 0);

  return (
    <main style={{ padding: '28px 32px', display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div>
        <h1 style={{ margin: 0, fontFamily: "'Readex Pro', sans-serif", fontSize: 28, fontWeight: 600 }}>المزايدون</h1>
        <p style={{ margin: '6px 0 0', color: '#5A6670' }}>التحقق من الهوية، والعرابين المحجوزة، وسجل المزايدات لكل مزايد.</p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(180px,1fr))', gap: 12 }}>
        {[['مزايدون موثّقون', String(kpis.verified)], ['عرابين محجوزة', sar(kpis.depositsMinor)], ['بانتظار التحقق', String(kpis.pending)], ['متأخرون في السداد', String(kpis.unpaid)]].map(([t, v]) => (
          <div key={t} style={{ background: '#FFFFFF', border: '1px solid #E6E4DE', borderRadius: 16, padding: 16, display: 'flex', flexDirection: 'column', gap: 4 }}>
            <span style={muted}>{t}</span>
            <b style={{ fontFamily: "'Readex Pro', sans-serif", fontSize: 24, fontWeight: 600 }}>{v}</b>
          </div>
        ))}
      </div>

      {msg ? <div style={{ fontSize: 13.5, color: '#0B4539', fontWeight: 600 }}>{msg}</div> : null}

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 20, alignItems: 'flex-start' }}>
        <section style={{ flex: '999 1 560px', minWidth: 0, background: '#FFFFFF', border: '1px solid #E6E4DE', borderRadius: 16, overflow: 'hidden' }}>
          <div style={{ padding: '14px 18px', display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {FILTERS.map(([k, t]) => <button key={k} onClick={() => setF(k)} style={chip(f === k)}>{t}</button>)}
          </div>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead><tr>{['المزايد', 'النوع', 'التحقق', 'العربون', 'مزايدات', 'فوز', 'الحالة'].map((h, i) => <th key={i} style={th}>{h}</th>)}</tr></thead>
              <tbody>
                {vis.map((b) => {
                  const [stLabel, stTone] = STATUS[b.status] ?? [b.status, 'neu' as Tone];
                  return (
                    <tr key={b.id} onClick={() => setSelId(b.id)} style={{ cursor: 'pointer', background: b.id === selId ? '#F1F7F4' : undefined }}>
                      <td style={td}><b>{b.name}</b><br /><span style={{ ...muted }} dir="ltr">{b.ref}</span></td>
                      <td style={td}>{b.kind === 'company' ? 'شركة' : 'فرد'}</td>
                      <td style={{ ...td, fontWeight: 600, color: b.kyc_verified_at ? '#0B6B4F' : '#9A5B00' }}>{kycLabel(b)}</td>
                      <td style={td}>{sar(b.deposit_minor)}</td>
                      <td style={td}>{Number(b.bids) || 0}</td>
                      <td style={td}>{Number(b.wins) || 0}</td>
                      <td style={td}><span style={badge(stTone)}>{stLabel}</span></td>
                    </tr>
                  );
                })}
                {!vis.length ? <tr><td style={{ ...td, textAlign: 'center', color: '#6A747C' }} colSpan={7}>لا مزايدين بهذا التصفية.</td></tr> : null}
              </tbody>
            </table>
          </div>
        </section>

        {sel ? (
          <aside style={{ flex: '1 1 320px', minWidth: 0, background: '#FFFFFF', border: '1px solid #E6E4DE', borderRadius: 16, padding: 20, display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <span style={{ width: 48, height: 48, borderRadius: '50%', background: '#0F5C4D', color: '#FFFFFF', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: 18 }}>{(sel.name ?? '؟').trim()[0]}</span>
              <span style={{ display: 'flex', flexDirection: 'column' }}><b style={{ fontSize: 16 }}>{sel.name}</b><span style={{ ...muted, textAlign: 'right' }} dir="ltr">{sel.ref}</span></span>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2,minmax(0,1fr))', gap: 8 }}>
              <div style={{ background: '#FAFAF8', borderRadius: 10, padding: 10 }}><span style={muted}>العربون المحجوز</span><br /><b>{sar(depMinor)}</b></div>
              <div style={{ background: '#FAFAF8', borderRadius: 10, padding: 10 }}><span style={muted}>سقف المزايدة</span><br /><b>{depMinor > 0 ? sar(depMinor * 50) : '—'}</b></div>
            </div>
            <span style={muted}>سقف المزايدة = العربون × 50. يُسترد العربون تلقائياً خلال يومي عمل إن لم يفز.</span>
            <h3 style={{ margin: 0, fontSize: 14 }}>آخر النشاط</h3>
            {activity.length ? activity.map((a, i) => (
              <div key={i} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13.5, borderBottom: '1px solid #F0EEE8', paddingBottom: 6 }}>
                <span>مزايدة {sar(a.amount_minor)} · {[a.make, a.year].filter(Boolean).join(' ')}</span>
                <span style={muted} dir="ltr">{a.lot_code}</span>
              </div>
            )) : <span style={muted}>لا نشاط على لوتاتك بعد.</span>}
            <div style={{ display: 'flex', gap: 8, marginTop: 4 }}>
              <button onClick={toggleBlock} disabled={busy} style={{ flex: 1, height: 44, padding: '0 16px', borderRadius: 10, border: '1px solid #E8B4A8', background: '#FFFFFF', color: '#912018', fontFamily: 'inherit', fontWeight: 600, fontSize: 14, cursor: 'pointer' }}>{sel.status === 'blocked' ? 'إلغاء الإيقاف' : 'إيقاف المزايد'}</button>
              <button style={{ height: 44, padding: '0 16px', borderRadius: 10, border: '1px solid #CFCBC0', background: '#FFFFFF', color: '#0E1B24', fontFamily: 'inherit', fontWeight: 600, fontSize: 14, cursor: 'pointer' }}>مراسلة</button>
            </div>
          </aside>
        ) : null}
      </div>
    </main>
  );
}
