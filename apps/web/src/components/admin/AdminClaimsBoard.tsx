'use client';

import { useState } from 'react';

export interface Claim {
  code: string; type: string; description: string; requested_minor: string | number; status: string; provider_response?: string | null;
  opened_at: string; deadline_at?: string | null; closed_at?: string | null; zones?: string[] | null;
  order_code?: string; make?: string; model?: string; year?: number; claimant_name?: string | null; provider_name?: string | null;
}

const sar = (m?: string | number | null) => (m != null ? `${Math.round(Number(m) / 100).toLocaleString('en-US')} ر.س` : '—');
const car = (c: Claim) => [c.make, c.model, c.year].filter(Boolean).join(' ');
const STATUS: Record<string, [string, string, string]> = {
  new: ['جديدة', '#FBE4E2', '#912018'], awaiting_provider: ['بانتظار رد المزوّد', '#FDF1D6', '#6B4700'], awaiting_decision: ['بانتظار القرار', '#FDF1D6', '#6B4700'],
  escalated: ['مُصعّدة', '#FDF1D6', '#6B4700'], compensated: ['عُوّض العميل', '#E3EFEA', '#0B4539'], rejected: ['مرفوضة', '#F0EEE8', '#5A6670'], closed: ['مغلقة', '#F0EEE8', '#5A6670'],
};
const TYPE_AR: Record<string, string> = { damage: 'ضرر', delay: 'تأخير', loss: 'فقد', other: 'شكوى' };
const RESP_AR: Record<string, string> = { accept_full: 'قبل التحمّل كاملاً', offer_split: 'عرض المناصفة', reject: 'رفض التحمّل' };
const ago = (iso: string) => { const s = Math.floor((Date.now() - new Date(iso).getTime()) / 1000); if (s < 86400) return s < 3600 ? `منذ ${Math.max(1, Math.floor(s / 60))} د` : `منذ ${Math.floor(s / 3600)} ساعة`; if (s < 2 * 86400) return 'أمس'; return new Date(iso).toLocaleDateString('ar', { day: 'numeric', month: 'long' }); };
const daysLeft = (iso?: string | null): number | null => (iso ? Math.ceil((new Date(iso).getTime() - Date.now()) / 86400000) : null);

const card: React.CSSProperties = { background: '#FFFFFF', border: '1px solid #E6E4DE', borderRadius: 16, boxShadow: '0 1px 2px rgba(14,27,36,0.04)' };

export function AdminClaimsBoard({ claims: initial }: { claims: Claim[] }) {
  const [claims, setClaims] = useState(initial);
  const [sel, setSel] = useState(initial[0]?.code ?? null);
  const [opt, setOpt] = useState(0);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const cur = claims.find((c) => c.code === sel) ?? null;
  const open = cur ? !['compensated', 'rejected', 'closed'].includes(cur.status) : false;

  const OPTS = cur ? [
    ['على المزوّد بالكامل', Number(cur.requested_minor), 'provider_full', `يُخصم ${sar(cur.requested_minor)} من مستحقات ${cur.provider_name ?? 'المزوّد'} ويُضاف رصيداً للعميل.`],
    ['مناصفة', Math.round(Number(cur.requested_minor) / 2), 'split', `يتحمّل المزوّد ${sar(Math.round(Number(cur.requested_minor) / 2))}، ويُعوَّض العميل بالمبلغ نفسه.`],
    ['رفض المطالبة', 0, 'reject', 'يُبلَّغ العميل بالسبب، ويحق له التصعيد خلال 7 أيام.'],
  ] as [string, number, string, string][] : [];

  const decide = async () => {
    if (!cur) return;
    const [, amount, outcome] = OPTS[opt]!;
    const reasoning = prompt('سبب القرار (مطلوب):') ?? '';
    if (!reasoning.trim()) { setMsg('اكتب سبب القرار'); return; }
    setBusy(true); setMsg(null);
    try {
      const r = await fetch(`/api/admin/money/claims/${cur.code}/decide`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ outcome, compensateMinor: amount, reasoning }) });
      const d = await r.json();
      if (r.ok) { setClaims((cs) => cs.map((c) => (c.code === cur.code ? { ...c, status: outcome === 'reject' ? 'rejected' : 'compensated', closed_at: new Date().toISOString() } : c))); setMsg('صدر القرار ✓'); }
      else setMsg(d.error ?? 'تعذّر إصدار القرار');
    } finally { setBusy(false); }
  };

  const log = (c: Claim): { who: string; t: string; at: string }[] => {
    const l = [{ who: 'العميل', t: `فتح المطالبة · المطالَب به ${sar(c.requested_minor)}`, at: ago(c.opened_at) }];
    if (c.status !== 'new') l.push({ who: 'المنصة', t: 'قارنت صور الاستلام والتسليم وأُرسلت للمزوّد', at: ago(c.opened_at) });
    l.push({ who: 'المزوّد', t: c.provider_response ? (RESP_AR[c.provider_response] ?? c.provider_response) : 'لم يرد بعد · يُذكَّر آلياً', at: c.provider_response ? '—' : '—' });
    if (c.closed_at) l.push({ who: 'المنصة', t: `صدر القرار: ${c.status === 'rejected' ? 'رفض المطالبة' : 'تعويض العميل'}`, at: 'الآن' });
    return l;
  };

  return (
    <main style={{ padding: '28px 32px', display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div>
        <h1 style={{ margin: 0, fontFamily: "'Readex Pro', sans-serif", fontSize: 28, fontWeight: 600 }}>المطالبات والنزاعات</h1>
        <p style={{ margin: '6px 0 0', color: '#5A6670' }}>مطالبات الأضرار والتأخير والشكاوى. يُرد عليها خلال 5 أيام عمل، والتعويض يُخصم من مستحقات المزوّد.</p>
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 20, alignItems: 'flex-start' }}>
        <section style={{ ...card, flex: '1 1 340px', minWidth: 0, overflow: 'hidden' }}>
          {claims.map((c) => {
            const [sl, sbg, sfg] = STATUS[c.status] ?? [c.status, '#F0EEE8', '#5A6670'];
            return (
              <button key={c.code} onClick={() => { setSel(c.code); setOpt(0); setMsg(null); }} style={{ width: '100%', border: 0, borderBottom: '1px solid #F0EEE8', fontFamily: 'inherit', color: '#0E1B24', cursor: 'pointer', display: 'flex', flexDirection: 'column', gap: 6, padding: '14px 18px', textAlign: 'right', background: c.code === sel ? '#F1F7F4' : '#FFFFFF', boxShadow: c.code === sel ? 'inset -3px 0 0 #0F5C4D' : undefined }}>
                <span style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                  <span style={{ fontFamily: "'Readex Pro', sans-serif", letterSpacing: 1, fontWeight: 600, fontSize: 13.5 }} dir="ltr">{c.code}</span>
                  <span style={{ fontSize: 11.5, fontWeight: 700, padding: '3px 9px', borderRadius: 999, background: sbg, color: sfg }}>{sl}</span>
                </span>
                <b style={{ fontSize: 14.5 }}>{c.description}</b>
                <span style={{ fontSize: 12.5, color: '#5A6670' }}>{[c.claimant_name, c.provider_name].filter(Boolean).join(' ← ')} · {ago(c.opened_at)}</span>
              </button>
            );
          })}
          {!claims.length ? <div style={{ padding: 24, textAlign: 'center', color: '#6A747C' }}>لا مطالبات.</div> : null}
        </section>

        {cur ? (
          <section style={{ ...card, flex: '999 1 560px', minWidth: 0, padding: 22, display: 'flex', flexDirection: 'column', gap: 18 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, flexWrap: 'wrap' }}>
              <div>
                <span style={{ fontFamily: "'Readex Pro', sans-serif", letterSpacing: 1, color: '#5A6670' }} dir="ltr">{cur.code} · {cur.order_code}</span>
                <h2 style={{ margin: '4px 0 0', fontFamily: "'Readex Pro', sans-serif", fontSize: 22, fontWeight: 600 }}>{cur.description}</h2>
                <span style={{ fontSize: 13.5, color: '#5A6670' }}>{[cur.claimant_name, cur.provider_name].filter(Boolean).join(' ← ')} · {car(cur)} · المطالَب به {sar(cur.requested_minor)}</span>
              </div>
              {open && daysLeft(cur.deadline_at) != null ? <span style={{ fontSize: 12.5, fontWeight: 700, color: '#912018', background: '#FBE4E2', borderRadius: 999, padding: '6px 12px' }}>{(daysLeft(cur.deadline_at) ?? 0) > 0 ? `متبقٍ ${daysLeft(cur.deadline_at)} أيام` : 'انقضت المهلة'}</span> : null}
            </div>

            <div style={{ display: 'flex', flexDirection: 'column' }}>
              {log(cur).map((e, i, arr) => (
                <div key={i} style={{ display: 'flex', gap: 12 }}>
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', width: 12, paddingTop: 4 }}>
                    <span style={{ width: 10, height: 10, borderRadius: '50%', background: '#0F5C4D' }} />
                    {i < arr.length - 1 ? <span style={{ width: 2, flex: 1, background: '#E6E4DE', minHeight: 12 }} /> : null}
                  </div>
                  <div style={{ flex: 1, paddingBottom: 12, display: 'flex', justifyContent: 'space-between', gap: 10, fontSize: 13.5 }}>
                    <span><b>{e.who}:</b> {e.t}</span><span style={{ color: '#5A6670', whiteSpace: 'nowrap' }}>{e.at}</span>
                  </div>
                </div>
              ))}
            </div>

            {msg ? <span style={{ fontSize: 13.5, color: '#0B4539', fontWeight: 600 }}>{msg}</span> : null}
            {open ? (
              <div style={{ borderTop: '1px solid #F0EEE8', paddingTop: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
                <b style={{ fontSize: 15 }}>قرار المنصة</b>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  {OPTS.map(([t], i) => <button key={t} onClick={() => setOpt(i)} style={{ height: 42, padding: '0 14px', borderRadius: 10, fontFamily: 'inherit', fontWeight: 600, fontSize: 13.5, cursor: 'pointer', ...(i === opt ? { background: '#0B1620', color: '#FFFFFF', border: 0 } : { background: '#FFFFFF', color: '#0E1B24', border: '1px solid #DAD7CE' }) }}>{t}</button>)}
                </div>
                <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'flex-end' }}>
                  <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 13, fontWeight: 600 }}>مبلغ التعويض<input readOnly value={sar(OPTS[opt]![1])} style={{ height: 44, width: 160, border: '1px solid #CFCBC0', borderRadius: 10, padding: '0 12px', fontFamily: 'inherit', fontSize: 15, background: '#FAFAF8' }} /></label>
                  <span style={{ fontSize: 13, color: '#5A6670', flex: 1, minWidth: 200 }}>{OPTS[opt]![3]}</span>
                  <button onClick={decide} disabled={busy} style={{ height: 46, padding: '0 20px', borderRadius: 10, border: 0, background: '#0F5C4D', color: '#FFFFFF', fontFamily: 'inherit', fontWeight: 700, cursor: 'pointer' }}>إصدار القرار</button>
                </div>
              </div>
            ) : (
              <div style={{ borderTop: '1px solid #F0EEE8', paddingTop: 16, fontSize: 13.5, color: '#5A6670' }}>{cur.status === 'rejected' ? 'رُفضت المطالبة · أُبلغ العميل بالسبب.' : 'عُوّض العميل · خُصم المبلغ من مستحقات المزوّد.'}</div>
            )}
          </section>
        ) : null}
      </div>
    </main>
  );
}
