'use client';
import { useState } from 'react';

const TYPES = ['شركة إلى فرد', 'شركة إلى شركة', 'بعد مزاد'];
const META: [string, string][] = [['350 ر.س', '3 – 5 أيام عمل'], ['300 ر.س', '3 – 5 أيام عمل'], ['350 ر.س', '2 – 4 أيام عمل']];
// [doc, provided-by, verification, mandatory]
const DOCS: Record<number, [string, string, string, boolean][]> = {
  0: [['السجل التجاري للشركة', 'الشركة', 'واثق', true], ['خطاب تفويض المندوب', 'الشركة', 'مراجعة يدوية', true], ['هوية المشتري', 'المشتري', 'النفاذ الوطني', true], ['استمارة المركبة', 'الشركة', 'مطابقة رقم الهيكل', true], ['وثيقة التأمين', 'المشتري', 'مراجعة يدوية', false]],
  1: [['السجل التجاري للطرفين', 'الطرفان', 'واثق', true], ['خطاب تفويض المندوبين', 'الطرفان', 'مراجعة يدوية', true], ['استمارة المركبة', 'البائع', 'مطابقة رقم الهيكل', true]],
  2: [['محضر رسوّ المزاد', 'المنصة', 'آلي', true], ['إيصال السداد الكامل', 'المنصة', 'آلي', true], ['هوية المشتري', 'المشتري', 'النفاذ الوطني', true], ['استمارة المركبة', 'البائع', 'مطابقة رقم الهيكل', true]],
};

const CARD = { background: '#FFFFFF', border: '1px solid #E6E4DE', borderRadius: 16 } as const;
const TH = { textAlign: 'right' as const, fontSize: 13, color: '#5A6670', fontWeight: 600, padding: '12px 16px', borderBottom: '1px solid #E6E4DE', whiteSpace: 'nowrap' as const };
const TD = { padding: '12px 16px', borderBottom: '1px solid #EEECE6', fontSize: 14 } as const;

export function OwnershipDocsBoard() {
  const [ty, setTy] = useState(0);
  const docs = DOCS[ty];
  return (
    <main style={{ padding: '28px 32px', display: 'flex', flexDirection: 'column', gap: 20, maxWidth: 1000 }}>
      <div>
        <h1 style={{ margin: 0, fontFamily: "'Readex Pro', sans-serif", fontSize: 28, fontWeight: 600 }}>المستندات والأتعاب لنقل الملكية</h1>
        <p style={{ margin: '6px 0 0', color: '#5A6670', fontSize: 14 }}>لكل نوع عملية: الأتعاب ومدة الإنجاز، والمستندات المطلوبة ومن يقدّمها وطريقة التحقق منها.</p>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        <span style={{ fontSize: 13, color: '#5A6670' }}>نوع العملية</span>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {TYPES.map((t, i) => (
            <button key={t} onClick={() => setTy(i)} style={{ height: 38, padding: '0 16px', borderRadius: 999, fontFamily: 'inherit', fontSize: 13.5, fontWeight: 600, cursor: 'pointer', background: ty === i ? '#0E1B24' : '#FFFFFF', color: ty === i ? '#FFFFFF' : '#34424C', border: ty === i ? '1px solid #0E1B24' : '1px solid #CFCBC0' }}>{t} <span style={{ opacity: 0.7 }}>· {DOCS[i].length} مستندات</span></button>
          ))}
        </div>
      </div>

      <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
        {[['أتعاب الخدمة', META[ty][0], 'قبل الضريبة · تظهر للعميل عند الطلب'], ['مدة الإنجاز المعلنة', META[ty][1], ''], ['الرسوم الحكومية', 'يدفعها المشتري', '']].map(([t, v, d]) => (
          <div key={t} style={{ ...CARD, padding: 18, flex: '1 1 200px' }}>
            <div style={{ fontSize: 12.5, color: '#6A747C' }}>{t}</div>
            <b style={{ fontFamily: "'Readex Pro', sans-serif", fontSize: 18 }}>{v}</b>
            {d ? <div style={{ fontSize: 11.5, color: '#6A747C', marginTop: 2 }}>{d}</div> : null}
          </div>
        ))}
      </div>

      <section style={{ ...CARD, padding: 0, overflow: 'hidden' }}>
        <div style={{ padding: '16px 20px', borderBottom: '1px solid #EEECE6', display: 'flex', justifyContent: 'space-between' }}><b style={{ fontSize: 15 }}>المستندات المطلوبة</b><span style={{ color: '#0F5C4D', fontWeight: 600, fontSize: 13.5 }}>+ مستند</span></div>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead><tr><th style={TH}>المستند</th><th style={TH}>يقدّمه</th><th style={TH}>طريقة التحقق</th><th style={TH}>إلزامي</th></tr></thead>
          <tbody>
            {docs.map((d, i) => (
              <tr key={i}><td style={{ ...TD, fontWeight: 600 }}>{d[0]}</td><td style={TD}>{d[1]}</td><td style={TD}>{d[2]}</td><td style={TD}>{d[3] ? <span style={{ color: '#0B4539', fontWeight: 700 }}>إلزامي</span> : <span style={{ color: '#6A747C' }}>اختياري</span>}</td></tr>
            ))}
          </tbody>
        </table>
        <div style={{ padding: '14px 20px', fontSize: 12.5, color: '#6A747C', lineHeight: 1.7 }}>لا يُرسل الطلب إلى أبشر أو علم قبل اكتمال المستندات الإلزامية. المستندات تُحفظ في ملف المركبة وتظهر في سجلها.</div>
      </section>
    </main>
  );
}
