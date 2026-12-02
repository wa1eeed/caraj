'use client';

import { useState } from 'react';
import { ActivationReview } from './ActivationReview';
import { ErrorBox } from './AdminShell';

export interface Kpis { providers: number; pending: number; liveEvents: number; liveLots: number; depositsHeld: number; monthGmv: number; monthSold: number; defaults: number }
export interface EventRow { id: string; title: string; visibility: string; status: string; starts_at?: string | null; ends_at?: string | null; suspended_reason?: string | null; provider_name?: string; provider_code?: string; lots: number | string; bidders: number | string; gmv: number | string }
export interface Dispute { kind: 'default' | 'retracted'; lot: string; vehicle: string; provider: string; party: string; detail: string; at?: string | null }
export interface ActivationReq { id: string; module: string; items: Record<string, boolean>; status: string; submitted_at?: string; provider_name?: string; provider_code?: string }

type Tone = 'ok' | 'warn' | 'bad' | 'info' | 'pur' | 'neu';
const TONE: Record<Tone, React.CSSProperties> = {
  ok: { background: '#E3EFEA', color: '#0B4539' }, warn: { background: '#FDF1D6', color: '#6B4700' }, bad: { background: '#FBE4DD', color: '#912018' },
  info: { background: '#E7EEFA', color: '#1D4A8C' }, pur: { background: '#F3E8F7', color: '#6B2C85' }, neu: { background: '#F0EEE8', color: '#34424C' },
};
const pill = (t: Tone): React.CSSProperties => ({ fontSize: 12, fontWeight: 700, borderRadius: 999, padding: '3px 10px', whiteSpace: 'nowrap', ...TONE[t] });

const sarM = (m: number): string => {
  if (!m) return '—';
  if (m >= 100_000_000) return `${(m / 100_000_000).toLocaleString('en-US', { maximumFractionDigits: 2 })} م ر.س`;
  return `${Math.round(m / 100).toLocaleString('en-US')} ر.س`;
};
const VIS: Record<string, string> = { both: 'الجميع', companies: 'الشركات', individuals: 'الأفراد' };
const EV_STATUS: Record<string, [string, Tone]> = {
  live: ['جارٍ', 'ok'], scheduled: ['مجدول', 'info'], paused: ['متوقف', 'warn'], closed: ['منتهٍ', 'neu'],
  suspended: ['موقوف من المشرف', 'bad'], cancelled: ['ملغى', 'neu'],
};
const RULES: [string, string][] = [
  ['أقصى عمولة للمشتري', '5%'], ['أقصى عمولة للبائع', '5%'], ['أقل عربون', '1,000 ر.س'], ['سقف المزايدة', 'العربون × 50'],
  ['مهلة سداد الفائز', '48 ساعة'], ['مهلة قرار البائع تحت الحد', '24 ساعة'], ['التمديد التلقائي', 'دقيقتان عند المزايدة في آخر دقيقتين'],
  ['تقرير فحص', 'إلزامي لكل لوت'], ['رسوم المنصة على مزوّد المزاد', '1.5% من سعر البيع + الضريبة (من رسوم المزوّدين)'],
];
const fmtWhen = (iso?: string | null): string => (iso ? new Date(iso).toLocaleDateString('ar', { day: 'numeric', month: 'long' }) : '—');
const th: React.CSSProperties = { textAlign: 'right', fontSize: 12, color: '#5A6670', fontWeight: 600, padding: '12px 14px', borderBottom: '1px solid #E6E4DE', background: '#FAFAF8', whiteSpace: 'nowrap' };
const td: React.CSSProperties = { padding: '12px 14px', borderBottom: '1px solid #F0EEE8', fontSize: 14, whiteSpace: 'nowrap' };

export function AdminAuctionsBoard({ kpis, events: initialEvents, disputes, requests, error }: { kpis: Kpis | null; events: EventRow[]; disputes: Dispute[]; requests: ActivationReq[]; error: string | null }) {
  const [tab, setTab] = useState<'ev' | 'act' | 'def' | 'rules'>('ev');
  const [events, setEvents] = useState<EventRow[]>(initialEvents);
  const [busy, setBusy] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  const act = async (id: string, op: 'suspend' | 'reactivate') => {
    const reason = op === 'suspend' ? (prompt('سبب إيقاف الفعالية؟ (مطلوب)') ?? '') : (prompt('سبب إعادة التفعيل؟ (اختياري)') ?? '');
    if (op === 'suspend' && !reason.trim()) { setMsg('اكتب سبب الإيقاف'); return; }
    setBusy(id); setMsg(null);
    try {
      const r = await fetch(`/api/admin/auctions/events/${id}/${op}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ reason }) });
      const d = await r.json();
      if (r.ok) {
        setEvents((es) => es.map((e) => (e.id === id ? { ...e, status: d.status, suspended_reason: op === 'suspend' ? reason : null } : e)));
        setMsg(op === 'suspend' ? 'أُوقفت الفعالية' : 'أُعيد تفعيل الفعالية');
      } else setMsg(d.error === 'reason_required' ? 'اكتب سبب الإيقاف' : d.error ?? 'تعذّر');
    } finally { setBusy(null); }
  };

  const tabs: [typeof tab, string][] = [['ev', 'الفعاليات'], ['act', `طلبات التفعيل${kpis?.pending ? ` (${kpis.pending})` : ''}`], ['def', 'التعثرات والنزاعات'], ['rules', 'القواعد العامة']];
  const K: { t: string; v: string; s: string }[] = kpis ? [
    { t: 'مزوّدو مزادات نشطون', v: String(kpis.providers), s: kpis.pending ? `${kpis.pending} طلب تفعيل` : 'لا طلبات معلّقة' },
    { t: 'فعاليات جارية', v: String(kpis.liveEvents), s: `${kpis.liveLots} لوتاً` },
    { t: 'عرابين محجوزة', v: sarM(kpis.depositsHeld), s: 'لدى المنصة' },
    { t: 'مبيعات الشهر', v: sarM(kpis.monthGmv), s: `${kpis.monthSold} سيارة` },
    { t: 'تعثّر وسداد متأخر', v: String(kpis.defaults), s: '' },
  ] : [];

  const tabBtn = (on: boolean): React.CSSProperties => ({ height: 38, padding: '0 14px', borderRadius: 9, border: 0, fontFamily: 'inherit', fontSize: 14, fontWeight: 600, cursor: 'pointer', ...(on ? { background: '#0E1B24', color: '#FFFFFF' } : { background: 'transparent', color: '#34424C' }) });

  return (
    <main style={{ padding: '28px 32px', display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 style={{ margin: 0, fontFamily: "'Readex Pro', sans-serif", fontSize: 28, fontWeight: 600 }}>رقابة المزادات</h1>
          <p style={{ margin: '6px 0 0', color: '#5A6670' }}>كل فعاليات المزادات لدى المزوّدين، طلبات تفعيل الوحدة، التعثرات، والقواعد العامة الملزمة.</p>
        </div>
        <div role="tablist" style={{ display: 'flex', gap: 4, background: '#FFFFFF', border: '1px solid #E6E4DE', borderRadius: 12, padding: 4, flexWrap: 'wrap' }}>
          {tabs.map(([k, t]) => <button key={k} role="tab" aria-selected={tab === k} onClick={() => { setMsg(null); setTab(k); }} style={tabBtn(tab === k)}>{t}</button>)}
        </div>
      </div>

      {error ? <ErrorBox message={error} /> : null}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(180px,1fr))', gap: 12 }}>
        {K.map((k) => (
          <div key={k.t} style={{ background: '#FFFFFF', border: '1px solid #E6E4DE', borderRadius: 16, padding: 16, display: 'flex', flexDirection: 'column', gap: 4 }}>
            <span style={{ color: '#5A6670', fontSize: 13 }}>{k.t}</span>
            <b style={{ fontFamily: "'Readex Pro', sans-serif", fontSize: 24, fontWeight: 600 }}>{k.v}</b>
            <span style={{ color: '#5A6670', fontSize: 13 }}>{k.s}</span>
          </div>
        ))}
      </div>

      {msg ? <div style={{ fontSize: 13.5, color: '#0B4539', fontWeight: 600 }}>{msg}</div> : null}

      {tab === 'ev' ? (
        <section style={{ background: '#FFFFFF', border: '1px solid #E6E4DE', borderRadius: 16, overflow: 'hidden' }}>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead><tr>{['الفعالية', 'المزوّد', 'الظهور', 'اللوتات', 'المزايدون', 'المبيعات', 'الحالة', ''].map((h, i) => <th key={i} style={th}>{h}</th>)}</tr></thead>
              <tbody>
                {events.map((e) => {
                  const [label, tone] = EV_STATUS[e.status] ?? [e.status, 'neu' as Tone];
                  const done = ['closed', 'cancelled'].includes(e.status);
                  const suspended = e.status === 'suspended';
                  return (
                    <tr key={e.id}>
                      <td style={td}><b>{e.title}</b><br /><span style={{ color: '#5A6670', fontSize: 13 }}>{e.status === 'scheduled' ? `يبدأ ${fmtWhen(e.starts_at)}` : done ? `انتهى ${fmtWhen(e.ends_at)}` : `ينتهي ${fmtWhen(e.ends_at)}`}</span></td>
                      <td style={td}>{e.provider_name}</td>
                      <td style={td}>{VIS[e.visibility] ?? e.visibility}</td>
                      <td style={td}>{e.lots}</td>
                      <td style={td}>{Number(e.bidders) || '—'}</td>
                      <td style={td}>{sarM(Number(e.gmv))}</td>
                      <td style={td}><span style={pill(tone)}>{label}</span></td>
                      <td style={td}>
                        {done ? <span style={{ color: '#5A6670', fontSize: 13 }}>—</span>
                          : <button onClick={() => act(e.id, suspended ? 'reactivate' : 'suspend')} disabled={busy === e.id}
                              style={{ height: 34, padding: '0 14px', borderRadius: 9, border: '1px solid #CFCBC0', background: '#FFFFFF', fontFamily: 'inherit', fontWeight: 600, fontSize: 13, cursor: 'pointer', color: suspended ? '#0B4539' : '#912018' }}>
                              {suspended ? 'إعادة التفعيل' : 'إيقاف (بسبب)'}
                            </button>}
                      </td>
                    </tr>
                  );
                })}
                {!events.length ? <tr><td style={{ ...td, textAlign: 'center', color: '#6A747C' }} colSpan={8}>لا فعاليات مزادات بعد.</td></tr> : null}
              </tbody>
            </table>
          </div>
        </section>
      ) : null}

      {tab === 'act' ? <ActivationReview initial={requests} /> : null}

      {tab === 'def' ? (
        <section style={{ background: '#FFFFFF', border: '1px solid #E6E4DE', borderRadius: 16, overflow: 'hidden' }}>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead><tr>{['الحالة', 'اللوت', 'الأطراف', 'التفاصيل', 'الإجراء'].map((h, i) => <th key={i} style={th}>{h}</th>)}</tr></thead>
              <tbody>
                {disputes.map((x, i) => (
                  <tr key={i}>
                    <td style={td}><span style={pill(x.kind === 'default' ? 'bad' : 'pur')}>{x.kind === 'default' ? 'تعثّر في السداد' : 'مزايدة مشبوهة'}</span></td>
                    <td style={td}><b dir="ltr">{x.lot}</b><br /><span style={{ color: '#5A6670', fontSize: 12.5 }}>{x.vehicle}</span></td>
                    <td style={td}>{x.party}<br /><span style={{ color: '#5A6670', fontSize: 12.5 }}>{x.provider}</span></td>
                    <td style={{ ...td, whiteSpace: 'normal', minWidth: 260 }}>{x.detail}</td>
                    <td style={td}><a href={x.kind === 'default' ? '/admin/claims' : '/admin/audit'} style={{ fontWeight: 700, color: '#0F5C4D' }}>{x.kind === 'default' ? 'المالية' : 'سجل التدقيق'} ←</a></td>
                  </tr>
                ))}
                {!disputes.length ? <tr><td style={{ ...td, textAlign: 'center', color: '#6A747C' }} colSpan={5}>لا تعثرات أو نزاعات قائمة.</td></tr> : null}
              </tbody>
            </table>
          </div>
        </section>
      ) : null}

      {tab === 'rules' ? (
        <section style={{ background: '#FFFFFF', border: '1px solid #E6E4DE', borderRadius: 16, padding: 20, display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(240px,1fr))', gap: 14 }}>
          {RULES.map(([l, v]) => (
            <label key={l} style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 13, fontWeight: 600, color: '#34424C' }}>
              {l}
              <input readOnly value={v} style={{ height: 44, border: '1px solid #CFCBC0', borderRadius: 10, padding: '0 12px', fontFamily: 'inherit', fontSize: 14, background: '#FAFAF8', color: '#0E1B24' }} />
            </label>
          ))}
        </section>
      ) : null}
    </main>
  );
}
