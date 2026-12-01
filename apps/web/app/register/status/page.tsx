'use client';
import { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';

const T = "'Readex Pro', sans-serif";

interface Doc {
  type: string;
  label: string;
  optional?: boolean;
  autoCheck?: string;
  status: string;
  reviewerNote?: string | null;
}
interface App {
  id: string;
  status: string;
  modules: string[];
  tenant_code: string;
  org_name: string;
  documents: Doc[];
}

const APP_STATUS: Record<string, { label: string; bg: string; fg: string }> = {
  submitted: { label: 'قيد التقديم', bg: '#E7EEFA', fg: '#1D4A8C' },
  in_review: { label: 'قيد المراجعة', bg: '#FDF1D6', fg: '#6B4700' },
  changes_requested: { label: 'مطلوب تعديل', bg: '#FDF1D6', fg: '#6B4700' },
  approved: { label: 'مقبول', bg: '#E3EFEA', fg: '#0B4539' },
  active: { label: 'مفعّل', bg: '#E3EFEA', fg: '#0B4539' },
  rejected: { label: 'مرفوض', bg: '#FBE4DD', fg: '#912018' },
};
const DOC_STATUS: Record<string, { label: string; bg: string; fg: string }> = {
  missing: { label: 'مطلوب', bg: '#F0EEE8', fg: '#34424C' },
  uploaded: { label: 'مرفوع · بانتظار المراجعة', bg: '#E7EEFA', fg: '#1D4A8C' },
  ok: { label: 'مقبول', bg: '#E3EFEA', fg: '#0B4539' },
  rejected: { label: 'مرفوض', bg: '#FBE4DD', fg: '#912018' },
};
const MOD_AR: Record<string, string> = { transport: 'نقل', storage: 'تخزين', auction: 'مزادات', ownership: 'نقل ملكية' };

function Pill({ s }: { s: { label: string; bg: string; fg: string } }) {
  return <span style={{ background: s.bg, color: s.fg, fontSize: 12.5, fontWeight: 700, padding: '4px 10px', borderRadius: 999, whiteSpace: 'nowrap' }}>{s.label}</span>;
}

export default function RegisterStatusPage() {
  return (
    <Suspense fallback={<Center>…جارٍ التحميل</Center>}>
      <StatusView />
    </Suspense>
  );
}

function StatusView() {
  const id = useSearchParams().get('id');
  const [app, setApp] = useState<App | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  function load() {
    if (!id) return;
    fetch(`/api/v1/onboarding/applications/${id}`)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error('not_found'))))
      .then(setApp)
      .catch((e) => setError(e.message));
  }
  useEffect(load, [id]);

  async function upload(type: string) {
    setBusy(type);
    try {
      await fetch(`/api/v1/onboarding/applications/${id}/documents/${type}/presign`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ contentType: 'application/pdf' }) });
      load();
    } finally {
      setBusy(null);
    }
  }

  if (!id) return <Center>رابط غير صالح — لا يوجد رقم طلب.</Center>;
  if (error) return <Center>تعذّر العثور على الطلب.</Center>;
  if (!app) return <Center>…جارٍ التحميل</Center>;

  const uploaded = app.documents.filter((d) => d.status !== 'missing').length;

  return (
    <div dir="rtl" style={{ fontFamily: "'IBM Plex Sans Arabic', sans-serif", color: '#0E1B24', background: '#F4F3EF', minHeight: '100vh' }}>
      <div style={{ maxWidth: 760, margin: '0 auto', padding: '40px 24px', display: 'flex', flexDirection: 'column', gap: 20 }}>
        <a href="/" style={{ display: 'flex', alignItems: 'center', gap: 10, textDecoration: 'none', color: '#0E1B24', alignSelf: 'flex-start' }}>
          <span style={{ width: 36, height: 36, borderRadius: 10, background: '#0F5C4D', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#F2B33D" strokeWidth={2.2} aria-hidden="true">
              <circle cx="12" cy="12" r="8" />
              <circle cx="12" cy="12" r="2.5" fill="#F2B33D" />
            </svg>
          </span>
          <span style={{ fontFamily: T, fontWeight: 700, fontSize: 20 }}>كراج</span>
        </a>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, flexWrap: 'wrap' }}>
          <div>
            <h1 style={{ margin: 0, fontFamily: T, fontSize: 28, fontWeight: 600 }}>حالة طلب التسجيل</h1>
            <p style={{ margin: '6px 0 0', color: '#5A6670' }}>
              {app.org_name} · <span dir="ltr" style={{ fontFamily: T }}>{app.tenant_code}</span>
            </p>
          </div>
          <Pill s={APP_STATUS[app.status] ?? { label: app.status, bg: '#F0EEE8', fg: '#34424C' }} />
        </div>

        <section style={{ background: '#FFFFFF', border: '1px solid #E6E4DE', borderRadius: 16, padding: 20, display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h2 style={{ margin: 0, fontSize: 17 }}>المستندات ({uploaded}/{app.documents.length})</h2>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {app.modules.map((m) => (
                <span key={m} style={{ fontSize: 12, fontWeight: 600, color: '#0B4539', background: '#E3EFEA', borderRadius: 999, padding: '2px 10px' }}>{MOD_AR[m] ?? m}</span>
              ))}
            </div>
          </div>
          {app.documents.map((d) => (
            <div key={d.type} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, borderTop: '1px solid #F0EEE8', paddingTop: 12 }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                <span style={{ fontWeight: 600, fontSize: 15 }}>
                  {d.label} {d.optional ? <span style={{ color: '#5A6670', fontWeight: 400, fontSize: 13 }}>(اختياري)</span> : null}
                </span>
                {d.autoCheck ? <span style={{ fontSize: 12.5, color: '#5A6670' }}>تحقّق تلقائي عبر {d.autoCheck}</span> : null}
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <Pill s={DOC_STATUS[d.status] ?? DOC_STATUS.missing} />
                <button onClick={() => upload(d.type)} disabled={busy === d.type} style={{ height: 36, padding: '0 14px', borderRadius: 10, border: '1px solid #CFCBC0', background: '#FFFFFF', fontFamily: 'inherit', fontWeight: 600, fontSize: 13, cursor: 'pointer' }}>
                  {d.status === 'missing' ? 'رفع' : 'استبدال'}
                </button>
              </div>
            </div>
          ))}
        </section>
        <p style={{ margin: 0, color: '#5A6670', fontSize: 13.5, lineHeight: 1.7 }}>سنراجع مستنداتك خلال يوم عمل. ستصلك رسالة عند قبول كل مستند، وتُفعّل منشأتك عند اكتمال المراجعة.</p>
      </div>
    </div>
  );
}

function Center({ children }: { children: React.ReactNode }) {
  return (
    <div dir="rtl" style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#5A6670', fontFamily: "'IBM Plex Sans Arabic', sans-serif", background: '#F4F3EF' }}>
      {children}
    </div>
  );
}
