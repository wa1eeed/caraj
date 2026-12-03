'use client';

import { useCallback, useEffect, useState } from 'react';
import { Plate, type PlateType } from '@caraj/ui';

interface Job {
  id: string; status: string; total_minor: string | number; trip_code?: string; arrived_at?: string | null;
  vehicle_code?: string; make_text?: string; model?: string; year?: number; plate_letters?: string; plate_digits?: string; plate_type?: string; requested_by?: string;
}
const arrivedLabel = (iso?: string | null): string => (iso ? `وصلت ${new Date(iso).toLocaleTimeString('ar', { hour: 'numeric', minute: '2-digit' })}` : '');
interface Line { zone?: string; part: string; action: 'repair' | 'replace' | 'paint' | 'inspect'; parts_minor: string | number; labour_minor: string | number }

const ACTIONS: [Line['action'], string][] = [['repair', 'إصلاح'], ['replace', 'تبديل'], ['paint', 'دهان'], ['inspect', 'فحص']];
const STATUS_AR: Record<string, [string, string, string]> = {
  expected: ['متوقّعة', '#E7EEFA', '#1D4A8C'], arrived: ['وصلت', '#E7EEFA', '#1D4A8C'], estimating: ['قيد التقدير', '#FDF1D6', '#6B4700'],
  submitted: ['أُرسل التقرير', '#E3EFEA', '#0B4539'], handed_back: ['سُلّمت للناقل', '#E3EFEA', '#0B4539'], cancelled: ['أُلغيت', '#FBE4DD', '#912018'],
};
const plateType = (t?: string): PlateType => (t === 'transport' ? 'transport' : t === 'truck' ? 'truck' : 'private');
const sar = (m: number) => `${(m / 100).toLocaleString('en-US')} ر.س`;
const mini: React.CSSProperties = { height: 38, border: '1px solid #CFCBC0', borderRadius: 8, padding: '0 10px', fontFamily: 'inherit', fontSize: 14, background: '#FFFFFF', width: '100%', boxSizing: 'border-box' };
const th: React.CSSProperties = { textAlign: 'right', fontSize: 12, color: '#5A6670', fontWeight: 600, padding: '10px 12px', borderBottom: '1px solid #E6E4DE', background: '#FAFAF8', whiteSpace: 'nowrap' };
const td: React.CSSProperties = { padding: '8px 12px', borderBottom: '1px solid #F0EEE8', fontSize: 14 };

interface JobDetail extends Job { lines?: Line[] }
const EMPTY_LINE: Line = { part: '', action: 'repair', parts_minor: 0, labour_minor: 0 };

export function AssessmentBoard({ initialJobs = [], initialDetail }: { initialJobs?: Job[]; initialDetail?: JobDetail }) {
  const [jobs, setJobs] = useState<Job[]>(initialJobs);
  const [sel, setSel] = useState<string | null>(initialDetail?.id ?? initialJobs[0]?.id ?? null);
  const [lines, setLines] = useState<Line[]>(initialDetail?.lines?.length ? initialDetail.lines : [EMPTY_LINE]);
  const [status, setStatus] = useState<string>(initialDetail?.status ?? initialJobs[0]?.status ?? '');
  const [otp, setOtp] = useState('');
  const [challenge, setChallenge] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const loadJobs = useCallback(async () => {
    const r = await fetch('/api/assessment/jobs');
    if (r.ok) { const d: Job[] = await r.json(); setJobs(d); if (!sel && d[0]) setSel(d[0].id); }
  }, [sel]);

  const loadJob = useCallback(async (id: string) => {
    const r = await fetch(`/api/assessment/jobs/${id}`);
    if (r.ok) { const d = await r.json(); setStatus(d.status); setLines(d.lines?.length ? d.lines : [EMPTY_LINE]); setChallenge(null); setOtp(''); setMsg(null); }
  }, []);
  // Re-fetch a job's detail only when the selection changes away from the SSR-seeded one.
  useEffect(() => { if (sel && sel !== initialDetail?.id) void loadJob(sel); }, [sel, loadJob, initialDetail?.id]);

  const job = jobs.find((j) => j.id === sel);
  const total = lines.reduce((a, l) => a + Number(l.parts_minor || 0) + Number(l.labour_minor || 0), 0);
  const setLine = (i: number, patch: Partial<Line>) => setLines((ls) => ls.map((l, k) => (k === i ? { ...l, ...patch } : l)));
  const locked = ['submitted', 'handed_back', 'cancelled'].includes(status);

  const submit = async () => {
    if (!sel) return;
    setBusy(true); setMsg(null);
    const payload = { lines: lines.filter((l) => l.part.trim()).map((l) => ({ zone: l.zone, part: l.part, action: l.action, partsMinor: Number(l.parts_minor || 0), labourMinor: Number(l.labour_minor || 0) })) };
    try {
      const save = await fetch(`/api/assessment/jobs/${sel}/report`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(payload) });
      if (!save.ok) { setMsg((await save.json()).error ?? 'تعذّر الحفظ'); return; }
      const sub = await fetch(`/api/assessment/jobs/${sel}/submit`, { method: 'POST' });
      const d = await sub.json();
      if (sub.ok) { setStatus('submitted'); setMsg('أُرسل التقرير للعميل ✓'); void loadJobs(); } else setMsg(d.error ?? 'تعذّر الإرسال');
    } finally { setBusy(false); }
  };

  const handover = async () => {
    if (!sel) return;
    setBusy(true); setMsg(null);
    try {
      if (!challenge) {
        const r = await fetch(`/api/assessment/jobs/${sel}/handover/request`, { method: 'POST' });
        const d = await r.json();
        if (r.ok) { setChallenge(d.challengeId); if (d.devCode) setOtp(d.devCode); setMsg('أدخل الرمز الذي يعرضه السائق ثم أكّد'); } else setMsg(d.error ?? 'تعذّر البدء');
        return;
      }
      const r = await fetch(`/api/assessment/jobs/${sel}/handover/confirm`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ challengeId: challenge, code: otp }) });
      const d = await r.json();
      if (r.ok) { setStatus('handed_back'); setMsg('خرجت مع الناقل ✓'); void loadJobs(); } else setMsg(d.error ?? 'رمز غير صحيح');
    } finally { setBusy(false); }
  };

  return (
    <div style={{ padding: '28px 32px', display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div>
        <h1 style={{ margin: 0, fontFamily: "'Readex Pro', sans-serif", fontSize: 28, fontWeight: 600 }}>مركبات اليوم</h1>
        <p style={{ margin: '6px 0 0', color: '#5A6670' }}>تصلك المركبات مع الناقل. ارفع تقرير التقدير، ثم سلّمها للناقل برمز التحقق لتعود لمستودعها.</p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(220px,1fr))', gap: 12 }}>
        {jobs.map((c) => {
          const s = STATUS_AR[c.status] ?? STATUS_AR.expected;
          return (
            <button key={c.id} onClick={() => setSel(c.id)} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: 12, borderRadius: 14, fontFamily: 'inherit', cursor: 'pointer', color: '#0E1B24', background: '#FFFFFF', border: c.id === sel ? '2px solid #0F5C4D' : '1px solid #E6E4DE', textAlign: 'right' }}>
              <span style={{ display: 'flex', flexDirection: 'column', gap: 2, minWidth: 0 }}>
                <b style={{ fontSize: 14 }}>{[c.make_text, c.model, c.year].filter(Boolean).join(' ') || c.vehicle_code}</b>
                <span style={{ fontSize: 12, color: '#5A6670' }}>{[c.requested_by, arrivedLabel(c.arrived_at)].filter(Boolean).join(' · ') || '—'}</span>
                <span style={{ alignSelf: 'flex-start', fontSize: 11.5, fontWeight: 700, borderRadius: 999, padding: '3px 9px', marginTop: 2, background: s[1], color: s[2] }}>{s[0]}</span>
              </span>
            </button>
          );
        })}
        {!jobs.length ? <div style={{ color: '#6A747C', fontSize: 14 }}>لا مركبات اليوم.</div> : null}
      </div>

      {job ? (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 20, alignItems: 'flex-start' }}>
          <section style={{ flex: '999 1 560px', minWidth: 0, padding: 22, display: 'flex', flexDirection: 'column', gap: 14, background: '#FFFFFF', border: '1px solid #E6E4DE', borderRadius: 16 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
              <div>
                <span dir="ltr" style={{ color: '#5A6670', fontFamily: "'Readex Pro', sans-serif", letterSpacing: 1 }}>{job.trip_code} · {job.vehicle_code}</span>
                <h2 style={{ margin: '4px 0 0', fontSize: 20, fontFamily: "'Readex Pro', sans-serif", fontWeight: 600 }}>تقرير تقدير · {[job.make_text, job.model, job.year].filter(Boolean).join(' ')}</h2>
                <span style={{ fontSize: 13.5, color: '#5A6670' }}>طلبته {job.requested_by ?? '—'}</span>
              </div>
              {job.plate_letters ? <Plate letters={job.plate_letters} digits={job.plate_digits ?? ''} type={plateType(job.plate_type)} width={110} /> : null}
            </div>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead><tr>{['القطعة', 'الإجراء', 'قطع الغيار', 'الأجور', 'الإجمالي'].map((h) => <th key={h} style={th}>{h}</th>)}</tr></thead>
                <tbody>
                  {lines.map((l, i) => (
                    <tr key={i}>
                      <td style={td}><input style={mini} value={l.part} disabled={locked} aria-label="القطعة" onChange={(e) => setLine(i, { part: e.target.value })} /></td>
                      <td style={td}><select style={mini} value={l.action} disabled={locked} aria-label="الإجراء" onChange={(e) => setLine(i, { action: e.target.value as Line['action'] })}>{ACTIONS.map(([k, t]) => <option key={k} value={k}>{t}</option>)}</select></td>
                      <td style={td}><input style={mini} type="number" value={Number(l.parts_minor) / 100} disabled={locked} aria-label="قطع الغيار" onChange={(e) => setLine(i, { parts_minor: Math.round(Number(e.target.value) * 100) })} /></td>
                      <td style={td}><input style={mini} type="number" value={Number(l.labour_minor) / 100} disabled={locked} aria-label="الأجور" onChange={(e) => setLine(i, { labour_minor: Math.round(Number(e.target.value) * 100) })} /></td>
                      <td style={{ ...td, fontWeight: 700, whiteSpace: 'nowrap' }}>{sar(Number(l.parts_minor || 0) + Number(l.labour_minor || 0))}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {!locked ? <button onClick={() => setLines((ls) => [...ls, { part: '', action: 'repair', parts_minor: 0, labour_minor: 0 }])} style={{ alignSelf: 'flex-start', height: 38, padding: '0 14px', borderRadius: 9, border: '1px dashed #0F5C4D', background: '#FFFFFF', color: '#0F5C4D', fontFamily: 'inherit', fontWeight: 700, cursor: 'pointer' }}>+ بند</button> : null}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid #F0EEE8', paddingTop: 12, flexWrap: 'wrap', gap: 10 }}>
              <span style={{ fontSize: 14 }}>إجمالي التقدير قبل الضريبة <b style={{ fontSize: 20, fontFamily: "'Readex Pro', sans-serif", marginRight: 6 }}>{sar(total)}</b></span>
              <button onClick={submit} disabled={busy || locked} style={{ height: 42, padding: '0 16px', borderRadius: 10, border: 0, fontFamily: 'inherit', fontWeight: 700, cursor: busy || locked ? 'default' : 'pointer', ...(status === 'submitted' || status === 'handed_back' ? { background: '#E3EFEA', color: '#0B4539' } : { background: '#0F5C4D', color: '#FFFFFF' }) }}>{status === 'submitted' || status === 'handed_back' ? 'أُرسل التقرير ✓' : 'اعتماد وإرسال التقرير'}</button>
            </div>
            {msg ? <span style={{ fontSize: 13, color: '#0B4539', fontWeight: 600 }}>{msg}</span> : null}
          </section>

          <aside style={{ flex: '1 1 300px', minWidth: 0, padding: 20, display: 'flex', flexDirection: 'column', gap: 12, background: '#FFFFFF', border: '1px solid #E6E4DE', borderRadius: 16 }}>
            <h2 style={{ margin: 0, fontSize: 16 }}>التسليم للناقل</h2>
            <span style={{ fontSize: 13.5, color: '#5A6670' }}>يعرض السائق رمزاً في تطبيقه، أدخله هنا لتسجيل خروج المركبة من المركز.</span>
            <input style={{ ...mini, height: 48, textAlign: 'center', fontFamily: "'Readex Pro', sans-serif", fontSize: 22, letterSpacing: 6 }} dir="ltr" value={otp} placeholder="----" maxLength={6} disabled={status === 'handed_back'} onChange={(e) => setOtp(e.target.value)} />
            <button onClick={handover} disabled={busy || status === 'handed_back' || status !== 'submitted'} style={{ height: 46, borderRadius: 10, border: 0, fontFamily: 'inherit', fontWeight: 700, cursor: 'pointer', ...(status === 'handed_back' ? { background: '#E3EFEA', color: '#0B4539' } : status === 'submitted' ? { background: '#0F5C4D', color: '#FFFFFF' } : { background: '#E6E4DE', color: '#5A6670' }) }}>{status === 'handed_back' ? 'خرجت مع الناقل ✓' : status === 'submitted' ? (challenge ? 'تأكيد التسليم' : 'بدء التسليم للناقل') : 'أرسل التقرير أولاً'}</button>
          </aside>
        </div>
      ) : null}
    </div>
  );
}
