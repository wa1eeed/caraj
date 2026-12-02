'use client';

import { useState } from 'react';

type Mod = 'auction' | 'ownership';
interface Activation { module: Mod; state: string; required: string[]; items: Record<string, boolean>; done: number; status: string; reviewNote?: string | null }

const REQ_LABELS: Record<string, { t: string; d: string }> = {
  lic: { t: 'ترخيص مزاولة النشاط', d: 'ساري وباسم المنشأة نفسها. يُرفع PDF ويُطابق مع السجل التجاري.' },
  yard: { t: 'ساحة العرض أو مستودع معتمد', d: 'اختر ساحة من دليل المواقع، أو اسمح بعرض السيارات من مستودعات المنصة.' },
  link: { t: 'الربط مع الجهة المختصة', d: 'حساب أعمال لدى أبشر أعمال أو علم. في الإصدار الأول يُرفع الطلب يدوياً.' },
  iban: { t: 'حساب التسويات', d: 'آيبان باسم المنشأة تُحوَّل إليه العمولات ويُحوَّل منه للبائعين.' },
  terms: { t: 'الشروط والأحكام', d: 'تظهر للمزايد قبل دفع العربون. استخدم قالب المنصة أو ارفع نصك.' },
  price: { t: 'التسعير والعرابين', d: 'عمولة المشتري والبائع، رسوم الإدراج، والعربون حسب فئة السعر.' },
  team: { t: 'أدوار الفريق', d: 'من يدير المزاد المباشر، ومن يعتمد إلغاء مزايدة، ومن يرى المالية.' },
};
const STATUS_AR: Record<string, [string, string, string]> = {
  draft: ['مسودة', '#F0EEE8', '#34424C'], submitted: ['قيد المراجعة', '#FDF1D6', '#6B4700'],
  changes_requested: ['مطلوب تعديل', '#FBE4DD', '#912018'], approved: ['مُعتمد', '#E3EFEA', '#0B4539'], rejected: ['مرفوض', '#FBE4DD', '#912018'],
};

export function ActivationWizard({ auction, ownership }: { auction: Activation; ownership: Activation }) {
  const [mod, setMod] = useState<Mod>('auction');
  const [data, setData] = useState<Record<Mod, Activation>>({ auction, ownership });
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const cur = data[mod];
  const items = cur.items ?? {};
  const done = cur.required.filter((k) => items[k]).length;
  const all = done === cur.required.length;
  const locked = ['submitted', 'approved'].includes(cur.status);

  const save = async (next: Record<string, boolean>) => {
    const r = await fetch('/api/activation/checklist', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ module: mod, items: next }) });
    return r.ok;
  };
  const toggle = async (k: string) => {
    if (locked) return;
    const next = { ...items, [k]: !items[k] };
    setData((d) => ({ ...d, [mod]: { ...cur, items: next } }));
    setMsg(null);
    await save(next);
  };
  const submit = async () => {
    setBusy(true); setMsg(null);
    try {
      await save(items);
      const r = await fetch('/api/activation/submit', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ module: mod }) });
      const d = await r.json();
      if (r.ok) { setData((p) => ({ ...p, [mod]: { ...cur, status: 'submitted', state: 'review' } })); setMsg('أُرسل طلب التفعيل للمراجعة ✓'); }
      else setMsg(d.error === 'incomplete' ? 'أكمل كل المتطلبات أولاً' : d.error ?? 'تعذّر الإرسال');
    } finally { setBusy(false); }
  };

  const steps: [string, string, string, boolean][] = [
    ['1', 'إكمال المتطلبات', 'يحفظها النظام كمسودة', done > 0],
    ['2', 'مراجعة مشرف المنصة', 'الترخيص والساحة والحساب', ['submitted', 'approved'].includes(cur.status)],
    ['3', 'التفعيل', 'تظهر قوائم الوحدة في القائمة الجانبية', cur.state === 'on'],
    ['4', mod === 'auction' ? 'أول فعالية' : 'أول طلب', mod === 'auction' ? 'إعداد اللوتات ونشر المزاد' : 'استقبال الطلبات', false],
  ];
  const st = STATUS_AR[cur.status] ?? STATUS_AR.draft;

  return (
    <div style={{ padding: '28px 32px', display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 style={{ margin: 0, fontFamily: "'Readex Pro', sans-serif", fontSize: 28, fontWeight: 600 }}>تفعيل الوحدات المرخّصة</h1>
          <p style={{ margin: '6px 0 0', color: '#5A6670' }}>المزادات ونقل الملكية وحدات مرخّصة. أكمل المتطلبات وأرسل الطلب لمراجعة مشرف المنصة.</p>
        </div>
        <div role="tablist" style={{ display: 'flex', gap: 4, background: '#FFFFFF', border: '1px solid #E6E4DE', borderRadius: 12, padding: 4 }}>
          {(['auction', 'ownership'] as Mod[]).map((k) => (
            <button key={k} role="tab" aria-selected={mod === k} onClick={() => { setMod(k); setMsg(null); }} style={{ height: 38, padding: '0 14px', borderRadius: 9, border: 0, fontFamily: 'inherit', fontSize: 14, fontWeight: 600, cursor: 'pointer', ...(mod === k ? { background: '#0E1B24', color: '#FFFFFF' } : { background: 'transparent', color: '#34424C' }) }}>{k === 'auction' ? 'المزادات' : 'نقل الملكية'}</button>
          ))}
        </div>
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 20, alignItems: 'flex-start' }}>
        <section style={{ flex: '999 1 540px', minWidth: 0, padding: 22, display: 'flex', flexDirection: 'column', gap: 14, background: '#FFFFFF', border: '1px solid #E6E4DE', borderRadius: 16 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
            <h2 style={{ margin: 0, fontSize: 18 }}>{mod === 'auction' ? 'وحدة المزادات' : 'وحدة نقل الملكية'}</h2>
            <span style={{ fontSize: 12, fontWeight: 700, borderRadius: 999, padding: '3px 10px', background: st[1], color: st[2] }}>{st[0]}</span>
          </div>
          <div style={{ height: 8, background: '#F0EEE8', borderRadius: 4, overflow: 'hidden' }}><div style={{ height: '100%', borderRadius: 4, background: '#0F5C4D', width: `${Math.round((done / cur.required.length) * 100)}%` }} /></div>
          {cur.reviewNote && cur.status === 'changes_requested' ? <div style={{ background: '#FBE4DD', color: '#912018', borderRadius: 12, padding: '10px 14px', fontSize: 13.5 }}>ملاحظة المراجعة: {cur.reviewNote}</div> : null}
          {cur.required.map((k) => {
            const on = !!items[k];
            const info = REQ_LABELS[k] ?? { t: k, d: '' };
            return (
              <div key={k} style={{ display: 'flex', gap: 12, alignItems: 'center', padding: 12, border: '1px solid #E6E4DE', borderRadius: 12 }}>
                <span style={{ width: 36, height: 36, borderRadius: 10, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, background: on ? '#0F5C4D' : '#FDF1D6', color: on ? '#FFFFFF' : '#6B4700', fontWeight: 700 }}>{on ? '✓' : '!'}</span>
                <span style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}><b style={{ fontSize: 14 }}>{info.t}</b><span style={{ fontSize: 12.5, color: '#5A6670', lineHeight: 1.6 }}>{info.d}</span></span>
                <button onClick={() => toggle(k)} disabled={locked} style={{ height: 38, padding: '0 14px', borderRadius: 10, fontFamily: 'inherit', fontWeight: 700, fontSize: 13.5, cursor: locked ? 'default' : 'pointer', flexShrink: 0, ...(on ? { background: '#FFFFFF', color: '#34424C', border: '1px solid #CFCBC0' } : { background: '#0F5C4D', color: '#FFFFFF', border: 0 }) }}>{on ? 'تعديل' : 'إكمال'}</button>
              </div>
            );
          })}
          {msg ? <span style={{ fontSize: 13, color: msg.includes('✓') ? '#0B4539' : '#912018', fontWeight: 600 }}>{msg}</span> : null}
          <button onClick={submit} disabled={busy || !all || locked} style={{ height: 48, borderRadius: 12, border: 0, fontFamily: 'inherit', fontWeight: 700, fontSize: 15, cursor: !all || locked ? 'default' : 'pointer', ...(all && !locked ? { background: '#0F5C4D', color: '#FFFFFF' } : { background: '#DAD7CE', color: '#34424C' }) }}>
            {cur.status === 'submitted' ? 'قيد المراجعة' : cur.status === 'approved' ? 'مُفعّلة ✓' : all ? 'إرسال طلب التفعيل' : `أكمل المتطلبات (${done}/${cur.required.length})`}
          </button>
        </section>

        <aside style={{ flex: '1 1 300px', minWidth: 0, padding: 22, display: 'flex', flexDirection: 'column', gap: 14, background: '#FFFFFF', border: '1px solid #E6E4DE', borderRadius: 16 }}>
          <h2 style={{ margin: 0, fontSize: 16 }}>الخطوات</h2>
          {steps.map(([n, t, d, ok]) => (
            <div key={n} style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
              <span style={{ width: 26, height: 26, borderRadius: '50%', fontSize: 12, fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, background: ok ? '#0F5C4D' : '#F0EEE8', color: ok ? '#FFFFFF' : '#5A6670' }}>{n}</span>
              <span style={{ display: 'flex', flexDirection: 'column' }}><b style={{ fontSize: 14 }}>{t}</b><span style={{ fontSize: 12.5, color: '#5A6670', lineHeight: 1.6 }}>{d}</span></span>
            </div>
          ))}
        </aside>
      </div>
    </div>
  );
}
