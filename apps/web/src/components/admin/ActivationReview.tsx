'use client';

import { useState } from 'react';

interface Req { id: string; module: string; items: Record<string, boolean>; status: string; submitted_at?: string; provider_name?: string; provider_code?: string }

const REQ_LABELS: Record<string, string> = { lic: 'الترخيص', yard: 'الساحة', link: 'الربط بالجهة', iban: 'حساب التسويات', terms: 'الشروط والأحكام', price: 'التسعير', team: 'أدوار الفريق' };
const MOD_AR: Record<string, string> = { auction: 'المزادات', ownership: 'نقل الملكية' };

export function ActivationReview({ initial }: { initial: Req[] }) {
  const [reqs, setReqs] = useState<Req[]>(initial);
  const [note, setNote] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  const review = async (id: string, decision: 'approve' | 'changes' | 'reject') => {
    setBusy(id); setMsg(null);
    try {
      const r = await fetch(`/api/admin/activation/requests/${id}/review`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ decision, note: note[id] }) });
      const d = await r.json();
      if (r.ok) { setReqs((rs) => rs.filter((x) => x.id !== id)); setMsg(decision === 'approve' ? `فُعّلت وحدة ${MOD_AR[d.module] ?? d.module} ✓` : decision === 'changes' ? 'أُرسلت ملاحظات التعديل' : 'رُفض الطلب'); }
      else setMsg(d.error === 'reason_required' ? 'اكتب سبباً للرفض أو التعديل' : d.error ?? 'تعذّر');
    } finally { setBusy(null); }
  };

  if (!reqs.length) return <div style={{ background: '#FFFFFF', border: '1px solid #E6E4DE', borderRadius: 16, padding: 28, textAlign: 'center', color: '#6A747C' }}>{msg ?? 'لا طلبات تفعيل بانتظار المراجعة.'}</div>;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {msg ? <span style={{ fontSize: 13.5, color: '#0B4539', fontWeight: 600 }}>{msg}</span> : null}
      {reqs.map((r) => {
        const keys = Object.keys(REQ_LABELS).filter((k) => k in r.items);
        return (
          <section key={r.id} style={{ background: '#FFFFFF', border: '1px solid #E6E4DE', borderRadius: 16, padding: 22, display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
              <div>
                <h3 style={{ margin: 0, fontSize: 17 }}>{r.provider_name} · وحدة {MOD_AR[r.module] ?? r.module}</h3>
                <span dir="ltr" style={{ fontSize: 13, color: '#5A6670', fontFamily: "'Readex Pro', sans-serif" }}>{r.provider_code}</span>
              </div>
              <span style={{ fontSize: 12, fontWeight: 700, borderRadius: 999, padding: '3px 10px', background: '#FDF1D6', color: '#6B4700' }}>{r.status === 'submitted' ? 'بانتظار المراجعة' : 'مُعاد بعد تعديل'}</span>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(180px,1fr))', gap: 8 }}>
              {keys.map((k) => (
                <span key={k} style={{ fontSize: 13.5, color: r.items[k] ? '#0B6B4F' : '#912018', fontWeight: 600 }}>{r.items[k] ? '✓' : '✗'} {REQ_LABELS[k]}</span>
              ))}
            </div>
            <textarea value={note[r.id] ?? ''} onChange={(e) => setNote((n) => ({ ...n, [r.id]: e.target.value }))} placeholder="سبب الرفض أو ملاحظات التعديل (مطلوب للرفض/التعديل)" style={{ minHeight: 56, border: '1px solid #CFCBC0', borderRadius: 10, padding: 10, fontFamily: 'inherit', fontSize: 13.5, resize: 'vertical' }} />
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <button onClick={() => review(r.id, 'approve')} disabled={busy === r.id} style={{ height: 42, padding: '0 18px', borderRadius: 10, border: 0, background: '#0F5C4D', color: '#FFFFFF', fontFamily: 'inherit', fontWeight: 700, fontSize: 14, cursor: 'pointer' }}>اعتماد وتفعيل</button>
              <button onClick={() => review(r.id, 'changes')} disabled={busy === r.id} style={{ height: 42, padding: '0 16px', borderRadius: 10, border: '1px solid #CFCBC0', background: '#FFFFFF', color: '#34424C', fontFamily: 'inherit', fontWeight: 600, fontSize: 14, cursor: 'pointer' }}>طلب تعديل</button>
              <button onClick={() => review(r.id, 'reject')} disabled={busy === r.id} style={{ height: 42, padding: '0 16px', borderRadius: 10, border: '1px solid #E8B4A8', background: '#FFFFFF', color: '#912018', fontFamily: 'inherit', fontWeight: 700, fontSize: 14, cursor: 'pointer' }}>رفض</button>
            </div>
          </section>
        );
      })}
    </div>
  );
}
