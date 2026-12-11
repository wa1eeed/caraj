'use client';
import { useState } from 'react';

export interface CostCentre { id: string; name: string; budget_minor: string | number | null; spent_minor: string | number | null }
const sar = (m: string | number | null) => (m == null ? '—' : Number(m).toLocaleString('en-US'));

export function CostCentres({ initial }: { initial: CostCentre[] }) {
  const [rows, setRows] = useState(initial);
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [budget, setBudget] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    if (busy) return;
    if (!name.trim()) { setError('أدخل اسم المركز.'); return; }
    setBusy(true); setError(null);
    try {
      const budgetMinor = budget.trim() ? Math.round(Number(budget.replace(/[^0-9.]/g, '')) * 100) : undefined;
      const res = await fetch('/api/company/cost-centres', { method: 'POST', headers: { 'content-type': 'application/json' }, credentials: 'include', body: JSON.stringify({ name: name.trim(), budgetMinor }) });
      if (!res.ok) throw new Error((await res.json().catch(() => ({})))?.error ?? `HTTP ${res.status}`);
      setRows((r) => [...r.filter((x) => x.name !== name.trim()), { id: crypto.randomUUID(), name: name.trim(), budget_minor: budgetMinor ?? null, spent_minor: 0 }]);
      setName(''); setBudget(''); setOpen(false);
    } catch (e) { setError((e as Error).message); } finally { setBusy(false); }
  }

  const inp = { height: 40, borderRadius: 10, border: '1px solid #CFCBC0', padding: '0 12px', fontFamily: 'inherit', fontSize: 14 } as const;

  return (
    <section style={{ background: '#FFFFFF', border: '1px solid #E6E4DE', borderRadius: 16, padding: 20, display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <b style={{ fontSize: 15 }}>مراكز التكلفة</b>
        <button onClick={() => setOpen((o) => !o)} style={{ color: '#0F5C4D', fontWeight: 600, fontSize: 13.5, background: 'none', border: 0, cursor: 'pointer', fontFamily: 'inherit' }}>{open ? 'إلغاء' : '+ مركز'}</button>
      </div>

      {open ? (
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center', background: '#F6F5F1', borderRadius: 12, padding: 12 }}>
          <input placeholder="اسم المركز (مثل فرع جدة)" value={name} onChange={(e) => setName(e.target.value)} style={{ ...inp, flex: '1 1 180px' }} />
          <input placeholder="الميزانية الشهرية (ر.س)" value={budget} onChange={(e) => setBudget(e.target.value)} style={{ ...inp, width: 170 }} dir="ltr" />
          <button onClick={submit} disabled={busy} style={{ height: 40, padding: '0 18px', borderRadius: 10, border: 0, background: '#0F5C4D', color: '#FFFFFF', fontFamily: 'inherit', fontWeight: 600, cursor: 'pointer' }}>{busy ? '…' : 'إضافة'}</button>
          {error ? <span style={{ color: '#912018', fontSize: 12.5 }}>{error}</span> : null}
        </div>
      ) : null}

      {rows.map((c) => {
        const used = Number(c.spent_minor ?? 0), cap = Number(c.budget_minor ?? 0);
        const pct = cap > 0 ? Math.min(100, (used / cap) * 100) : 0;
        return (
          <div key={c.id} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13.5 }}><span>{c.name}</span><span style={{ fontFamily: "'Readex Pro', sans-serif", color: '#5A6670' }} dir="ltr">{sar(used)}{cap > 0 ? ` / ${sar(cap)}` : ''}</span></div>
            {cap > 0 ? <div style={{ height: 8, borderRadius: 4, background: '#EEECE6', overflow: 'hidden' }}><div style={{ height: '100%', width: `${pct}%`, background: pct > 90 ? '#C2410C' : '#0F5C4D' }} /></div> : null}
          </div>
        );
      })}
    </section>
  );
}
