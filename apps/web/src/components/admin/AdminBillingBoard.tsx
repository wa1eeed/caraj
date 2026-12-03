'use client';

import { useState } from 'react';

export interface Fee {
  service: string;
  kind: string;
  fixed_minor: string | number | null;
  percent_bp: number | null;
  charged_to: string;
}
export interface Seq {
  prefix: string;
  issued: number;
  last_code: string | null;
  next_code: string | null;
}

const SERVICE_AR: Record<string, string> = {
  transport: 'طلب نقل',
  assessment: 'رحلة تقدير (ذهاب وعودة)',
  storage: 'تخزين (لكل مركبة شهرياً)',
  auction: 'بيع في مزاد',
  ownership: 'نقل ملكية',
};
const ORDER = ['transport', 'assessment', 'storage', 'auction', 'ownership'];
const feeValue = (f: Fee) => (f.kind === 'fixed' ? `${(Number(f.fixed_minor) / 100).toLocaleString('en-US')} ر.س` : `${(Number(f.percent_bp) / 100).toLocaleString('en-US')} %`);
const feeKindOptions = (f: Fee) => (f.service === 'transport' ? ['مبلغ ثابت', 'نسبة %'] : f.kind === 'fixed' ? ['مبلغ ثابت'] : ['نسبة %']);

// PREFIX → record label (CLAUDE.md §5).
const PREFIX_AR: Record<string, string> = {
  TR: 'طلب نقل', ST: 'طلب تخزين', AU: 'إدراج مزاد', AR: 'طلب إدراج من فرد', OT: 'طلب نقل ملكية',
  IN: 'فاتورة', US: 'مستخدم', PV: 'مزوّد خدمة', CO: 'شركة', VH: 'مركبة',
  CL: 'مطالبة', SE: 'تسوية مزوّد', SP: 'تذكرة دعم', QT: 'عرض سعر', HC: 'شهادة تسليم',
};
const PREFIX_ORDER = ['TR', 'ST', 'AU', 'AR', 'OT', 'HC', 'IN', 'SE', 'CL', 'QT', 'US', 'PV', 'CO', 'VH', 'SP'];

const MODES = [
  { k: 'both', t: 'النموذجان معاً', d: 'يختار المزوّد بين الرسوم لكل طلب والاشتراك الشهري' },
  { k: 'order', t: 'رسوم لكل طلب فقط', d: 'خيار موحّد يظهر لكل المزوّدين الجدد' },
  { k: 'monthly', t: 'اشتراك شهري فقط', d: 'خيار موحّد يظهر لكل المزوّدين الجدد' },
];

const TH = { textAlign: 'right' as const, fontSize: 13, color: '#5A6670', fontWeight: 600, padding: '12px 16px', borderBottom: '1px solid #E6E4DE', whiteSpace: 'nowrap' as const };
const TD = { padding: '12px 16px', borderBottom: '1px solid #EEECE6', fontSize: 14, whiteSpace: 'nowrap' as const };
const MINI = { height: 38, width: 110, border: '1px solid #CFCBC0', borderRadius: 8, padding: '0 10px', fontFamily: 'inherit', fontSize: 14 } as const;
const CODE = { fontFamily: "'Readex Pro', sans-serif", letterSpacing: 1.5, fontWeight: 600 } as const;

export function AdminBillingBoard({ fees, seqs }: { fees: Fee[]; seqs: Seq[] }) {
  const [mode, setMode] = useState('both');
  const [noIO, setNoIO] = useState(true);

  const byService = new Map(fees.map((f) => [f.service, f]));
  const cap = (noIO ? 24 * 24 : 26 * 26) * 99;
  const capFmt = cap.toLocaleString('en-US');
  const byPrefix = new Map(seqs.map((s) => [s.prefix, s]));
  const orderedSeqs = [...PREFIX_ORDER.filter((p) => byPrefix.has(p)), ...seqs.map((s) => s.prefix).filter((p) => !PREFIX_ORDER.includes(p))];

  return (
    <main style={{ padding: '28px 32px', display: 'flex', flexDirection: 'column', gap: 22 }}>
      <div>
        <h1 style={{ margin: 0, fontFamily: "'Readex Pro', sans-serif", fontSize: 28, fontWeight: 600 }}>رسوم المزوّدين</h1>
        <p style={{ margin: '6px 0 0', color: '#5A6670' }}>ما يدفعه المزوّد للمنصة. منفصل عن أسعار خدماته التي يدفعها العميل.</p>
      </div>

      <section style={{ background: '#FFFFFF', border: '1px solid #E6E4DE', borderRadius: 16, padding: 22, display: 'flex', flexDirection: 'column', gap: 16 }}>
        <h2 style={{ margin: 0, fontSize: 18 }}>النماذج المعروضة للمزوّد أثناء التسجيل</h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(220px,1fr))', gap: 12 }}>
          {MODES.map((m) => {
            const on = mode === m.k;
            return (
              <button key={m.k} aria-pressed={on} onClick={() => setMode(m.k)}
                style={{ display: 'flex', flexDirection: 'column', gap: 4, textAlign: 'right', fontFamily: 'inherit', padding: 16, borderRadius: 12, cursor: 'pointer', width: '100%', background: on ? '#E3EFEA' : '#FFFFFF', border: on ? '2px solid #0F5C4D' : '2px solid #E3E1DA', color: '#0E1B24' }}>
                <span style={{ fontWeight: 700 }}>{m.t}</span>
                <span style={{ fontSize: 13, color: on ? '#34424C' : '#5A6670' }}>{m.d}</span>
              </button>
            );
          })}
        </div>

        {mode !== 'monthly' && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 20, alignItems: 'flex-start' }}>
            <div style={{ flex: '1 1 360px', minWidth: 0, border: '1px solid #EEECE6', borderRadius: 12, overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead><tr><th style={TH}>رسوم لكل طلب مكتمل</th><th style={TH}>طريقة الاحتساب</th><th style={TH}>القيمة</th></tr></thead>
                <tbody>
                  {ORDER.filter((s) => byService.has(s)).map((s) => {
                    const f = byService.get(s)!;
                    return (
                      <tr key={s}>
                        <td style={TD}>{SERVICE_AR[s] ?? s}</td>
                        <td style={TD}><select style={MINI} defaultValue={f.kind === 'fixed' ? 'مبلغ ثابت' : 'نسبة %'} aria-label={`طريقة احتساب ${SERVICE_AR[s]}`}>{feeKindOptions(f).map((o) => <option key={o}>{o}</option>)}</select></td>
                        <td style={TD}><input style={MINI} defaultValue={feeValue(f)} aria-label={`قيمة رسوم ${SERVICE_AR[s]}`} /></td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            {mode === 'both' && (
              <div style={{ flex: '1 1 300px', minWidth: 0, border: '1px solid #EEECE6', borderRadius: 12, overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                  <thead><tr><th style={TH}>الاشتراك الشهري الثابت</th><th style={TH}>السعر</th></tr></thead>
                  <tbody>
                    <tr><td style={TD}>وحدة واحدة</td><td style={TD}><input style={MINI} defaultValue="1,200 ر.س" aria-label="سعر وحدة واحدة" /></td></tr>
                    <tr><td style={TD}>وحدتان</td><td style={TD}><input style={MINI} defaultValue="2,000 ر.س" aria-label="سعر وحدتين" /></td></tr>
                    <tr><td style={TD}>ثلاث وحدات فأكثر</td><td style={TD}><input style={MINI} defaultValue="2,700 ر.س" aria-label="سعر ثلاث وحدات فأكثر" /></td></tr>
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
        {mode === 'monthly' && (
          <div style={{ flex: '1 1 300px', minWidth: 0, maxWidth: 420, border: '1px solid #EEECE6', borderRadius: 12, overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead><tr><th style={TH}>الاشتراك الشهري الثابت</th><th style={TH}>السعر</th></tr></thead>
              <tbody>
                <tr><td style={TD}>وحدة واحدة</td><td style={TD}><input style={MINI} defaultValue="1,200 ر.س" aria-label="سعر وحدة واحدة" /></td></tr>
                <tr><td style={TD}>وحدتان</td><td style={TD}><input style={MINI} defaultValue="2,000 ر.س" aria-label="سعر وحدتين" /></td></tr>
                <tr><td style={TD}>ثلاث وحدات فأكثر</td><td style={TD}><input style={MINI} defaultValue="2,700 ر.س" aria-label="سعر ثلاث وحدات فأكثر" /></td></tr>
              </tbody>
            </table>
          </div>
        )}

        <label style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 14 }}><input type="checkbox" defaultChecked style={{ width: 18, height: 18 }} />إضافة ضريبة القيمة المضافة 15% على فواتير الرسوم</label>
        <p style={{ margin: 0, fontSize: 13, color: '#5A6670' }}>يمكن تجاوز هذه القيم لمزوّد معيّن من ملفه عند تسجيله أو بعد تفعيله.</p>
      </section>

      <section style={{ background: '#FFFFFF', border: '1px solid #E6E4DE', borderRadius: 16, padding: 22, display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
          <div><h2 style={{ margin: 0, fontSize: 18 }}>ترقيم المعرّفات</h2><p style={{ margin: '4px 0 0', color: '#5A6670', fontSize: 14 }}>قصيرة وقابلة للقراءة، وفريدة بقيد قاعدة بيانات وتسلسل ذرّي لكل بادئة وسنة.</p></div>
          <label style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 14, fontWeight: 600 }}><input type="checkbox" checked={noIO} onChange={() => setNoIO(!noIO)} style={{ width: 18, height: 18 }} />استبعاد الحرفين I و O لتجنّب الالتباس مع 1 و 0</label>
        </div>
        <div dir="ltr" style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'stretch', justifyContent: 'flex-end' }}>
          <div style={{ background: '#0E1B24', color: '#FFFFFF', borderRadius: 12, padding: '12px 18px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}><span style={{ ...CODE, fontSize: 26 }}>TR</span><span dir="rtl" style={{ fontSize: 12, color: '#A9B6BF' }}>نوع السجل</span></div>
          <div style={{ background: '#E3EFEA', color: '#0B4539', borderRadius: 12, padding: '12px 18px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}><span style={{ ...CODE, fontSize: 26 }}>26</span><span dir="rtl" style={{ fontSize: 12 }}>السنة</span></div>
          <div style={{ background: '#FDF1D6', color: '#6B4700', borderRadius: 12, padding: '12px 18px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}><span style={{ ...CODE, fontSize: 26 }}>AK</span><span dir="rtl" style={{ fontSize: 12 }}>تسلسل حرفي</span></div>
          <div style={{ background: '#FDF1D6', color: '#6B4700', borderRadius: 12, padding: '12px 18px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}><span style={{ ...CODE, fontSize: 26 }}>47</span><span dir="rtl" style={{ fontSize: 12 }}>تسلسل رقمي 01–99</span></div>
          <div style={{ border: '1px dashed #A7A399', borderRadius: 12, padding: '12px 18px', display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 4 }}><span style={{ ...CODE, fontSize: 22 }}>TR26AK47</span><span dir="rtl" style={{ fontSize: 12, color: '#5A6670' }}>السعة: {capFmt} لكل بادئة سنوياً</span></div>
        </div>
        <div style={{ overflowX: 'auto', border: '1px solid #EEECE6', borderRadius: 12 }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead><tr><th style={TH}>السجل</th><th style={TH}>البادئة</th><th style={TH}>آخر معرّف صادر</th><th style={TH}>المعرّف التالي</th><th style={TH}>المستخدم من السعة</th></tr></thead>
            <tbody>
              {orderedSeqs.map((p) => {
                const s = byPrefix.get(p)!;
                const pct = (s.issued / cap) * 100;
                return (
                  <tr key={p}>
                    <td style={{ ...TD, fontWeight: 600 }}>{PREFIX_AR[p] ?? p}</td>
                    <td style={TD}><input style={{ ...MINI, ...CODE, width: 60, textAlign: 'center' }} dir="ltr" defaultValue={p} aria-label="البادئة" /></td>
                    <td style={{ ...TD, ...CODE, textAlign: 'right' }} dir="ltr">{s.last_code ?? '—'}</td>
                    <td style={{ ...TD, ...CODE, textAlign: 'right', color: '#0F5C4D' }} dir="ltr">{s.next_code ?? '—'}</td>
                    <td style={TD}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <div style={{ width: 120, height: 8, background: '#EEECE6', borderRadius: 4, overflow: 'hidden' }}><div style={{ height: '100%', background: '#0F5C4D', width: `${Math.max(2, pct).toFixed(1)}%` }} /></div>
                        <span style={{ fontSize: 13, color: '#5A6670' }}>{pct.toFixed(1)}%</span>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p style={{ margin: 0, fontSize: 13, color: '#5A6670', lineHeight: 1.7 }}>عند امتلاء السعة في سنة ما، يُوسَّع الجزء الرقمي إلى ثلاث خانات تلقائياً (TR26AK047) دون تغيير المعرّفات السابقة.</p>
      </section>
    </main>
  );
}
