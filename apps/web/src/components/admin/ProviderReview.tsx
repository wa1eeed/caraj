'use client';
import { useState } from 'react';

export interface ReviewDoc {
  type: string;
  label: string;
  status: string; // missing | uploaded | ok | rejected
  reviewerNote?: string | null;
  autoCheck?: string;
}
export interface Application {
  id: string;
  status: string;
  modules: string[];
  fee_model: string;
  tenant_code: string;
  org_name: string;
  cr_number?: string | null;
  decision_note?: string | null;
  documents: ReviewDoc[];
}

const MODULE_AR: Record<string, string> = { transport: 'نقل', storage: 'تخزين', auction: 'مزادات', ownership: 'نقل ملكية' };
const DOC_BADGE: Record<string, { t: string; bg: string; fg: string }> = {
  ok: { t: 'معتمد', bg: '#E3EFEA', fg: '#0B4539' },
  rejected: { t: 'طُلب بديل', bg: '#FBE4E2', fg: '#912018' },
  uploaded: { t: 'بانتظار المراجعة', bg: '#FDF1D6', fg: '#6B4700' },
  missing: { t: 'غير مرفوع', bg: '#F0EEE8', fg: '#5A6670' },
};

async function post(path: string, body: unknown) {
  const res = await fetch(`/api/v1${path}`, { method: 'POST', headers: { 'content-type': 'application/json' }, credentials: 'include', body: JSON.stringify(body) });
  if (!res.ok) throw new Error((await res.json().catch(() => ({})))?.error ?? `HTTP ${res.status}`);
  return res.json();
}

export function ProviderReview({ app }: { app: Application }) {
  const [docs, setDocs] = useState<ReviewDoc[]>(app.documents);
  const [status, setStatus] = useState(app.status);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const allOk = docs.every((d) => d.status === 'ok');
  const pendingCount = docs.filter((d) => d.status !== 'ok').length;

  function update(type: string, patch: Partial<ReviewDoc>) {
    setDocs((ds) => ds.map((d) => (d.type === type ? { ...d, ...patch } : d)));
  }

  async function reviewDoc(type: string, decision: 'ok' | 'rejected') {
    setError(null);
    setBusy(`${type}:${decision}`);
    try {
      if (decision === 'rejected') {
        const note = window.prompt('سبب طلب بديل (مطلوب):') ?? '';
        if (!note.trim()) return;
        await post(`/admin/providers/${app.id}/documents/${type}/review`, { decision, note });
        update(type, { status: 'rejected', reviewerNote: note });
      } else {
        await post(`/admin/providers/${app.id}/documents/${type}/review`, { decision });
        update(type, { status: 'ok' });
      }
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(null);
    }
  }

  async function autoCheck(type: string) {
    setError(null);
    setBusy(`${type}:auto`);
    try {
      const r = await post(`/admin/providers/${app.id}/documents/${type}/auto-check`, {});
      update(type, { reviewerNote: r.detail });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(null);
    }
  }

  async function decide(decision: 'approved' | 'changes_requested' | 'rejected') {
    setError(null);
    let note: string | undefined;
    if (decision !== 'approved') {
      note = window.prompt(decision === 'rejected' ? 'سبب الرفض (مطلوب):' : 'المطلوب استكماله (مطلوب):') ?? undefined;
      if (!note?.trim()) return;
    }
    setBusy(`decide:${decision}`);
    try {
      const r = await post(`/admin/providers/${app.id}/decision`, { decision, note });
      setStatus(r.status);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(null);
    }
  }

  const statusPill =
    status === 'approved'
      ? { t: 'مفعّل', bg: '#E3EFEA', fg: '#0B4539' }
      : status === 'changes_requested'
        ? { t: 'بانتظار استكمال المزوّد', bg: '#FDF1D6', fg: '#6B4700' }
        : status === 'rejected'
          ? { t: 'مرفوض', bg: '#FBE4E2', fg: '#912018' }
          : { t: 'قيد المراجعة', bg: '#FDF1D6', fg: '#6B4700' };
  const decided = status === 'approved' || status === 'rejected';

  return (
    <div style={{ display: 'flex', gap: 24, flexWrap: 'wrap', alignItems: 'flex-start' }}>
      <section style={{ flex: '999 1 480px', display: 'flex', flexDirection: 'column', gap: 12 }}>
        {docs.map((d) => {
          const b = DOC_BADGE[d.status] ?? DOC_BADGE.missing;
          const hasAuto = ['cr', 'national_address', 'signatory_id'].includes(d.type);
          return (
            <div key={d.type} style={{ background: '#FFFFFF', border: '1px solid #E6E4DE', borderRadius: 14, padding: 16, display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
                <b style={{ fontSize: 14.5 }}>{d.label}</b>
                <span style={{ fontSize: 12, fontWeight: 700, padding: '5px 10px', borderRadius: 999, background: b.bg, color: b.fg }}>{b.t}</span>
              </div>
              {d.reviewerNote ? (
                <div style={{ fontSize: 12.5, color: '#0B4539', background: '#F1F7F4', borderRadius: 8, padding: '7px 10px', display: 'flex', alignItems: 'center', gap: 6 }}>
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} aria-hidden="true"><path d="M20 6L9 17l-5-5" /></svg>
                  {d.reviewerNote}
                </div>
              ) : null}
              {!decided ? (
                <div style={{ display: 'flex', gap: 8 }}>
                  <button onClick={() => reviewDoc(d.type, 'ok')} disabled={d.status === 'missing' || !!busy} style={{ height: 36, padding: '0 14px', borderRadius: 8, border: 0, background: d.status === 'ok' ? '#E3EFEA' : '#0F5C4D', color: d.status === 'ok' ? '#0B4539' : '#FFFFFF', fontFamily: 'inherit', fontWeight: 700, fontSize: 13, cursor: 'pointer' }}>
                    اعتماد
                  </button>
                  <button onClick={() => reviewDoc(d.type, 'rejected')} disabled={d.status === 'missing' || !!busy} style={{ height: 36, padding: '0 14px', borderRadius: 8, border: '1px solid #E6CFC9', background: '#FFFFFF', color: '#912018', fontFamily: 'inherit', fontWeight: 600, fontSize: 13, cursor: 'pointer' }}>
                    طلب بديل
                  </button>
                  {hasAuto ? (
                    <button onClick={() => autoCheck(d.type)} disabled={!!busy} style={{ height: 36, padding: '0 14px', borderRadius: 8, border: '1px solid #CFCBC0', background: '#FFFFFF', color: '#1D4A8C', fontFamily: 'inherit', fontWeight: 600, fontSize: 13, cursor: 'pointer', marginInlineStart: 'auto' }}>
                      تحقق آلي
                    </button>
                  ) : null}
                </div>
              ) : null}
            </div>
          );
        })}
      </section>

      <aside style={{ flex: '1 1 280px', background: '#FFFFFF', border: '1px solid #E6E4DE', borderRadius: 16, padding: 20, display: 'flex', flexDirection: 'column', gap: 14, position: 'sticky', top: 24 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <b style={{ fontSize: 15 }}>{app.org_name}</b>
          <span style={{ fontSize: 13, fontWeight: 700, padding: '7px 12px', borderRadius: 999, background: statusPill.bg, color: statusPill.fg }}>{statusPill.t}</span>
        </div>
        <div style={{ fontSize: 13, color: '#5A6670', display: 'flex', flexDirection: 'column', gap: 6 }}>
          <span>المعرّف: <b dir="ltr" style={{ fontFamily: "'Readex Pro', sans-serif" }}>{app.tenant_code}</b></span>
          {app.cr_number ? <span>السجل التجاري: <b dir="ltr">{app.cr_number}</b></span> : null}
          <span>الوحدات: {app.modules.map((m) => MODULE_AR[m] ?? m).join(' · ')}</span>
          <span>المستندات المعتمدة: {docs.filter((d) => d.status === 'ok').length} / {docs.length}</span>
        </div>
        {error ? <span style={{ color: '#912018', fontSize: 13 }}>{error}</span> : null}
        {!decided ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, borderTop: '1px solid #F0EEE8', paddingTop: 14 }}>
            <button onClick={() => decide('approved')} disabled={!allOk || !!busy} style={{ height: 48, borderRadius: 10, border: 0, fontFamily: 'inherit', fontWeight: 700, fontSize: 15, cursor: allOk ? 'pointer' : 'not-allowed', background: allOk ? '#0F5C4D' : '#E6E4DE', color: allOk ? '#FFFFFF' : '#5A6670' }}>
              {allOk ? 'تفعيل الحساب' : `تفعيل الحساب (بانتظار ${pendingCount} مستندات)`}
            </button>
            <div style={{ display: 'flex', gap: 8 }}>
              <button onClick={() => decide('changes_requested')} disabled={!!busy} style={{ flex: 1, height: 42, borderRadius: 10, border: '1px solid #CFCBC0', background: '#FFFFFF', color: '#6B4700', fontFamily: 'inherit', fontWeight: 600, fontSize: 13.5, cursor: 'pointer' }}>طلب استكمال</button>
              <button onClick={() => decide('rejected')} disabled={!!busy} style={{ flex: 1, height: 42, borderRadius: 10, border: '1px solid #E6CFC9', background: '#FFFFFF', color: '#912018', fontFamily: 'inherit', fontWeight: 600, fontSize: 13.5, cursor: 'pointer' }}>رفض</button>
            </div>
          </div>
        ) : (
          <div style={{ borderTop: '1px solid #F0EEE8', paddingTop: 14, fontSize: 13.5, color: '#5A6670' }}>
            {status === 'approved' ? 'تم التفعيل · أُرسل للمزوّد' : 'تم رفض الطلب'}
          </div>
        )}
      </aside>
    </div>
  );
}
