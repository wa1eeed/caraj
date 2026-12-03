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
  const okCount = docs.filter((d) => d.status === 'ok').length;
  const FEE_AR: Record<string, string> = { per_order: 'لكل طلب', monthly: 'شهري', both: 'لكل طلب + شهري' };
  const card: React.CSSProperties = { background: '#FFFFFF', border: '1px solid #E6E4DE', borderRadius: 16, boxShadow: '0 1px 2px rgba(14,27,36,0.04)' };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 12 }}>
        <div style={{ display: 'flex', gap: 14, alignItems: 'center' }}>
          <span style={{ width: 56, height: 56, borderRadius: 14, background: '#0B1620', color: '#F2B33D', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: "'Readex Pro', sans-serif", fontSize: 22, fontWeight: 700 }}>{app.org_name.trim()[0]}</span>
          <div>
            <h1 style={{ margin: 0, fontFamily: "'Readex Pro', sans-serif", fontSize: 26, fontWeight: 600 }}>{app.org_name}</h1>
            <p style={{ margin: '4px 0 0', color: '#5A6670' }}>طلب تسجيل <span dir="ltr" style={{ fontFamily: "'Readex Pro', sans-serif" }}>{app.tenant_code}</span> · الوحدات: {app.modules.map((m) => MODULE_AR[m] ?? m).join(' · ')}</p>
          </div>
        </div>
        <span style={{ fontSize: 13, fontWeight: 700, padding: '8px 14px', borderRadius: 999, background: statusPill.bg, color: statusPill.fg }}>{statusPill.t}</span>
      </div>
      {error ? <span style={{ color: '#912018', fontSize: 13 }}>{error}</span> : null}

      <div style={{ display: 'flex', gap: 20, flexWrap: 'wrap', alignItems: 'flex-start' }}>
        <section style={{ ...card, flex: '999 1 560px', minWidth: 0, overflow: 'hidden' }}>
          <div style={{ padding: '16px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #F0EEE8' }}>
            <h2 style={{ margin: 0, fontSize: 17 }}>المستندات</h2>
            <span style={{ fontSize: 13, color: '#5A6670' }}>{okCount} من {docs.length} معتمدة</span>
          </div>
          {docs.map((d) => {
            const b = DOC_BADGE[d.status] ?? DOC_BADGE.missing;
            const hasAuto = ['cr', 'national_address', 'signatory_id'].includes(d.type);
            return (
              <div key={d.type} style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '14px 20px', borderBottom: '1px solid #F0EEE8', flexWrap: 'wrap' }}>
                <span aria-hidden style={{ width: 44, height: 52, borderRadius: 8, background: '#F4F3EF', border: '1px solid #E6E4DE', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 10, fontWeight: 700, color: '#5A6670', flexShrink: 0 }}>PDF</span>
                <div style={{ flex: '1 1 220px', minWidth: 0, display: 'flex', flexDirection: 'column', gap: 3 }}>
                  <b style={{ fontSize: 14.5 }}>{d.label}</b>
                  {d.reviewerNote ? <span style={{ fontSize: 12, color: '#0B6B4F', fontWeight: 600 }}>✓ {d.reviewerNote}</span> : <span style={{ fontSize: 12.5, color: '#5A6670' }}>رُفع</span>}
                </div>
                {decided ? (
                  <span style={{ fontSize: 12, fontWeight: 700, padding: '5px 10px', borderRadius: 999, background: b.bg, color: b.fg }}>{b.t}</span>
                ) : d.status === 'ok' || d.status === 'rejected' ? (
                  <span style={{ fontSize: 12, fontWeight: 700, padding: '5px 10px', borderRadius: 999, background: b.bg, color: b.fg }}>{b.t}</span>
                ) : (
                  <div style={{ display: 'flex', gap: 6 }}>
                    {hasAuto ? <button onClick={() => autoCheck(d.type)} disabled={!!busy} style={{ height: 36, padding: '0 12px', borderRadius: 9, border: '1px solid #CFCBC0', background: '#FFFFFF', color: '#1D4A8C', fontFamily: 'inherit', fontWeight: 600, fontSize: 13, cursor: 'pointer' }}>تحقق آلي</button> : null}
                    <button onClick={() => reviewDoc(d.type, 'rejected')} disabled={d.status === 'missing' || !!busy} style={{ height: 36, padding: '0 12px', borderRadius: 9, border: '1px solid #F0C9C3', background: '#FFFFFF', color: '#912018', fontFamily: 'inherit', fontWeight: 600, fontSize: 13, cursor: 'pointer' }}>طلب بديل</button>
                    <button onClick={() => reviewDoc(d.type, 'ok')} disabled={d.status === 'missing' || !!busy} style={{ height: 36, padding: '0 14px', borderRadius: 9, border: 0, background: '#0F5C4D', color: '#FFFFFF', fontFamily: 'inherit', fontWeight: 700, fontSize: 13, cursor: 'pointer' }}>اعتماد</button>
                  </div>
                )}
              </div>
            );
          })}
        </section>

        <div style={{ flex: '1 1 320px', minWidth: 0, display: 'flex', flexDirection: 'column', gap: 16 }}>
          <section style={{ ...card, padding: 18 }}>
            <h2 style={{ margin: '0 0 6px', fontSize: 16 }}>بيانات المنشأة</h2>
            {([['السجل التجاري', app.cr_number ?? '—'], ['الوحدات', app.modules.map((m) => MODULE_AR[m] ?? m).join(' · ')], ['نموذج الرسوم', FEE_AR[app.fee_model] ?? app.fee_model], ['المستندات المعتمدة', `${okCount} / ${docs.length}`]] as [string, string][]).map(([t, v], i, arr) => (
              <div key={t} style={{ display: 'flex', justifyContent: 'space-between', gap: 10, padding: '9px 0', borderBottom: i < arr.length - 1 ? '1px solid #F0EEE8' : 0, fontSize: 14 }}>
                <span style={{ color: '#5A6670' }}>{t}</span><b dir={t === 'السجل التجاري' ? 'ltr' : undefined}>{v}</b>
              </div>
            ))}
          </section>
          <section style={{ ...card, padding: 18, display: 'flex', flexDirection: 'column', gap: 10 }}>
            <h2 style={{ margin: 0, fontSize: 16 }}>القرار</h2>
            {!decided ? (
              <>
                <button onClick={() => decide('approved')} disabled={!allOk || !!busy} style={{ height: 48, borderRadius: 10, border: 0, fontFamily: 'inherit', fontWeight: 700, fontSize: 15, cursor: allOk ? 'pointer' : 'not-allowed', background: allOk ? '#0F5C4D' : '#E6E4DE', color: allOk ? '#FFFFFF' : '#5A6670' }}>
                  {allOk ? 'تفعيل الحساب' : `تفعيل الحساب (بانتظار ${pendingCount} مستندات)`}
                </button>
                <button onClick={() => decide('changes_requested')} disabled={!!busy} style={{ height: 44, borderRadius: 10, border: '1px solid #DAD7CE', background: '#FFFFFF', fontFamily: 'inherit', fontWeight: 600, cursor: 'pointer' }}>طلب استكمال من المزوّد</button>
                <button onClick={() => decide('rejected')} disabled={!!busy} style={{ height: 44, borderRadius: 10, border: '1px solid #F0C9C3', background: '#FFFFFF', color: '#912018', fontFamily: 'inherit', fontWeight: 600, cursor: 'pointer' }}>رفض مع ذكر السبب</button>
                <span style={{ fontSize: 12.5, color: '#5A6670' }}>لا يُفعَّل الحساب قبل اعتماد كل المستندات. يُشعَر المزوّد بأي قرار بالبريد والرسائل.</span>
              </>
            ) : (
              <div style={{ fontSize: 13.5, color: '#5A6670' }}>{status === 'approved' ? 'تم التفعيل · أُرسل للمزوّد' : 'تم رفض الطلب'}</div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
