'use client';
import { useState } from 'react';

export interface Veh { code: string; make: string; model?: string | null; year?: number | null }

const fmt = (n: number) => `${Math.round(n).toLocaleString('en-US')} ر.س`;
const tone: Record<string, string> = { ok: 'background:#E3EFEA;color:#0B4539', warn: 'background:#FDF1D6;color:#6B4700', neu: 'background:#F0EEE8;color:#34424C' };

const OFFERS: [string, string, number][] = [
  ['مستودعات الشرقية · السلي', 'مغطّى · كاميرات 24 ساعة · 18 كم', 600],
  ['مستودع الشمال · الصناعية الثانية', 'مكشوف مسيّج · 26 كم', 550],
  ['ساحة مزادات الخليج', 'مغطّى · قريب من المزاد · 31 كم', 650],
];
const TYPES: [string, string, string][] = [
  ['شركة إلى فرد', 'فيصل الحربي', '74,000 ر.س'],
  ['شركة إلى شركة', 'معرض النخبة للسيارات', '68,500 ر.س'],
  ['بعد مزاد', 'عبدالله الغامدي (AU26AA95)', '92,000 ر.س'],
];
const DOCS: Record<number, [string, string, string, string][]> = {
  0: [['السجل التجاري للشركة', 'الشركة', 'واثق', 'ok'], ['خطاب تفويض المندوب', 'الشركة', 'مراجعة يدوية', 'warn'], ['هوية المشتري', 'المشتري', 'النفاذ الوطني', 'neu'], ['استمارة المركبة', 'الشركة', 'مطابقة رقم الهيكل', 'ok'], ['وثيقة التأمين', 'المشتري', 'مراجعة يدوية', 'neu']],
  1: [['السجل التجاري للطرفين', 'الطرفان', 'واثق', 'ok'], ['خطاب تفويض المندوبين', 'الطرفان', 'مراجعة يدوية', 'warn'], ['استمارة المركبة', 'البائع', 'مطابقة رقم الهيكل', 'ok']],
  2: [['محضر رسوّ المزاد', 'المنصة', 'آلي', 'ok'], ['إيصال السداد الكامل', 'المنصة', 'آلي', 'warn'], ['هوية المشتري', 'المشتري', 'النفاذ الوطني', 'ok'], ['استمارة المركبة', 'البائع', 'مطابقة رقم الهيكل', 'ok']],
};
const SL: Record<string, string> = { ok: 'مرفق', warn: 'ناقص', neu: 'يطلب من المشتري' };

const CARD = { background: '#FFFFFF', border: '1px solid #E6E4DE', borderRadius: 16, padding: 20 } as const;
const vehLabel = (v?: Veh) => (v ? [v.make, v.model, v.year].filter(Boolean).join(' ') : 'لا توجد مركبة');

export function ServiceRequestBoard({ vehicle }: { vehicle: Veh | null }) {
  const [svc, setSvc] = useState<'st' | 'ot'>('st');
  const [off, setOff] = useState(0);
  const [ot, setOt] = useState(0);
  const [sent, setSent] = useState(false);

  const st = svc === 'st';
  const price = st ? OFFERS[off][2] : 350;
  const vat = price * 0.15;
  const sum: [string, string][] = st
    ? [['المستودع', OFFERS[off][0].split(' · ')[0]], ['التخزين الشهري', fmt(price)], ['الضريبة 15%', fmt(vat)], ['أول فاتورة', fmt(price + vat)]]
    : [['النوع', TYPES[ot][0]], ['أتعاب المزوّد', fmt(price)], ['الضريبة 15%', fmt(vat)], ['الرسوم الحكومية', 'يدفعها المشتري']];

  return (
    <main style={{ padding: '28px 32px', display: 'flex', flexDirection: 'column', gap: 18, maxWidth: 1040 }}>
      <div>
        <h1 style={{ margin: 0, fontFamily: "'Readex Pro', sans-serif", fontSize: 28, fontWeight: 600 }}>طلب تخزين أو نقل ملكية</h1>
        <p style={{ margin: '6px 0 0', color: '#5A6670', fontSize: 14 }}>النقل له نموذج المسارات. هنا التخزين لدى مستودع معتمد، ونقل الملكية بالمستندات المطلوبة لكل نوع.</p>
      </div>

      <div style={{ display: 'flex', gap: 6, background: '#F0EEE8', borderRadius: 11, padding: 4, width: 'fit-content' }}>
        {([['st', 'تخزين'], ['ot', 'نقل ملكية']] as const).map(([k, t]) => (
          <button key={k} onClick={() => { setSvc(k); setSent(false); }} style={{ height: 38, padding: '0 18px', borderRadius: 9, border: 0, fontFamily: 'inherit', fontSize: 14, fontWeight: 600, cursor: 'pointer', background: svc === k ? '#0E1B24' : 'transparent', color: svc === k ? '#FFFFFF' : '#34424C' }}>{t}</button>
        ))}
      </div>

      <div style={{ display: 'flex', gap: 18, flexWrap: 'wrap', alignItems: 'flex-start' }}>
        <div style={{ flex: '1 1 440px', display: 'flex', flexDirection: 'column', gap: 14 }}>
          {/* vehicle */}
          <section style={{ ...CARD, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div><div style={{ fontSize: 12.5, color: '#6A747C' }}>المركبة</div><b style={{ fontSize: 15 }}>{vehLabel(vehicle ?? undefined)}</b> {vehicle ? <span style={{ fontFamily: "'Readex Pro', sans-serif", color: '#6A747C', fontSize: 13 }} dir="ltr">{vehicle.code}</span> : null}</div>
            <a href="/c/vehicles" style={{ color: '#0F5C4D', fontWeight: 600, fontSize: 13.5, textDecoration: 'none' }}>تغيير</a>
          </section>

          {st ? (
            <>
              <section style={{ ...CARD, display: 'flex', flexDirection: 'column', gap: 14 }}>
                <b style={{ fontSize: 15 }}>تفاصيل التخزين</b>
                <Field label="يبدأ"><input type="date" style={inp} /></Field>
                <Field label="المدة"><Seg opts={['شهري (يُجدّد آلياً)', 'بالأيام']} /></Field>
                <Field label="الوصول للمستودع"><Seg opts={['تنقلها المنصة (طلب نقل مرتبط)', 'نوصلها بأنفسنا']} /></Field>
                <Field label="مركز التكلفة"><Seg opts={['فرع العليا', 'المركز الرئيسي']} /></Field>
              </section>
              <section style={{ ...CARD, display: 'flex', flexDirection: 'column', gap: 10 }}>
                <b style={{ fontSize: 15 }}>عروض المستودعات (سيدان)</b>
                {OFFERS.map(([t, d, p], i) => (
                  <button key={i} onClick={() => setOff(i)} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: 14, borderRadius: 12, cursor: 'pointer', fontFamily: 'inherit', color: '#0E1B24', textAlign: 'right', background: off === i ? '#F1F7F4' : '#FFFFFF', border: off === i ? '1.5px solid #0F5C4D' : '1px solid #E6E4DE' }}>
                    <span style={{ display: 'flex', flexDirection: 'column', gap: 3 }}><b style={{ fontSize: 14 }}>{t}</b><span style={{ fontSize: 12.5, color: '#6A747C' }}>{d}</span></span>
                    <span style={{ fontFamily: "'Readex Pro', sans-serif", fontWeight: 600, whiteSpace: 'nowrap' }}>{p.toLocaleString('en-US')} ر.س / شهر</span>
                  </button>
                ))}
              </section>
            </>
          ) : (
            <>
              <section style={{ ...CARD, display: 'flex', flexDirection: 'column', gap: 14 }}>
                <b style={{ fontSize: 15 }}>تفاصيل نقل الملكية</b>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  {TYPES.map(([t], i) => (
                    <button key={i} onClick={() => setOt(i)} style={{ height: 36, padding: '0 14px', borderRadius: 999, fontFamily: 'inherit', fontSize: 13.5, fontWeight: 600, cursor: 'pointer', background: ot === i ? '#0E1B24' : '#FFFFFF', color: ot === i ? '#FFFFFF' : '#34424C', border: ot === i ? '1px solid #0E1B24' : '1px solid #CFCBC0' }}>{t}</button>
                  ))}
                </div>
                <Field label="المشتري"><input defaultValue={TYPES[ot][1]} style={inp} /></Field>
                <Field label="جوال المشتري"><input placeholder="05xxxxxxxx" style={inp} dir="ltr" /></Field>
                <Field label="سعر البيع (للعقد)"><input defaultValue={TYPES[ot][2]} style={inp} dir="ltr" /></Field>
                <Field label="المزوّد"><Seg opts={['مزادات الخليج · أتعاب 350 ر.س', 'مكتب الوسطى للتعقيب · 300 ر.س']} /></Field>
              </section>
              <section style={{ ...CARD, display: 'flex', flexDirection: 'column', gap: 10 }}>
                <b style={{ fontSize: 15 }}>المستندات المطلوبة لهذا النوع</b>
                {DOCS[ot].map(([t, who, v, k], i) => (
                  <div key={i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, padding: '8px 0', borderBottom: i < DOCS[ot].length - 1 ? '1px solid #F0ECE3' : 0 }}>
                    <span style={{ display: 'flex', flexDirection: 'column' }}><b style={{ fontSize: 13.5 }}>{t}</b><span style={{ fontSize: 11.5, color: '#6A747C' }}>{who} · {v}</span></span>
                    <span style={{ fontSize: 12, fontWeight: 700, borderRadius: 999, padding: '3px 10px', ...styleObj(tone[k]) }}>{SL[k]}</span>
                  </div>
                ))}
              </section>
            </>
          )}
        </div>

        {/* summary */}
        <aside style={{ flex: '1 1 300px', maxWidth: 360, position: 'sticky', top: 20 }}>
          <section style={{ ...CARD, display: 'flex', flexDirection: 'column', gap: 12 }}>
            <b style={{ fontSize: 15 }}>الملخص</b>
            {sum.map(([t, v], i) => (
              <div key={i} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14, ...(i === 3 ? { borderTop: '1px solid #E6E4DE', paddingTop: 8, fontWeight: 700 } : {}) }}>
                <span style={{ color: i === 3 ? '#0E1B24' : '#5A6670' }}>{t}</span><span style={{ fontFamily: "'Readex Pro', sans-serif" }}>{v}</span>
              </div>
            ))}
            <p style={{ margin: 0, fontSize: 12, color: '#6A747C', lineHeight: 1.6 }}>{st ? 'شهري على الحساب الائتماني · ضمن فوترة المستودع الشهرية.' : 'تُرسل لك موافقة أخيرة قبل رفع الطلب للجهة المختصة.'}</p>
            <button onClick={() => setSent(true)} style={{ height: 46, borderRadius: 12, border: 0, fontFamily: 'inherit', fontWeight: 700, fontSize: 14.5, cursor: 'pointer', background: sent ? '#E3EFEA' : '#0F5C4D', color: sent ? '#0B4539' : '#FFFFFF' }}>
              {sent ? (st ? '✓ أُرسل ST26AC44 · وطلب نقل مرتبط' : '✓ أُرسل OT26AA52 للمزوّد') : (st ? 'طلب التخزين' : 'إرسال طلب نقل الملكية')}
            </button>
          </section>
        </aside>
      </div>
    </main>
  );
}

const inp = { height: 44, borderRadius: 10, border: '1px solid #CFCBC0', padding: '0 12px', fontFamily: 'inherit', fontSize: 14, width: '100%', boxSizing: 'border-box' as const };
function styleObj(s: string): Record<string, string> { return Object.fromEntries(s.split(';').filter(Boolean).map((d) => { const [k, v] = d.split(':'); return [k.trim().replace(/-([a-z])/g, (_, c) => c.toUpperCase()), v.trim()]; })); }
function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 13, color: '#5A6670' }}><span>{label}</span>{children}</label>;
}
function Seg({ opts }: { opts: string[] }) {
  const [sel, setSel] = useState(0);
  return (
    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
      {opts.map((o, i) => (
        <button key={i} onClick={() => setSel(i)} style={{ minHeight: 40, padding: '0 14px', borderRadius: 10, fontFamily: 'inherit', fontSize: 13.5, fontWeight: 600, cursor: 'pointer', background: sel === i ? '#F1F7F4' : '#FFFFFF', color: '#0E1B24', border: sel === i ? '1.5px solid #0F5C4D' : '1px solid #CFCBC0' }}>{o}</button>
      ))}
    </div>
  );
}
