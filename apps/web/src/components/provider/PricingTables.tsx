'use client';
import { useState } from 'react';

export interface TransportRate {
  id: string;
  from_city: string;
  to_city: string;
  price_sedan_minor: string | number;
  price_suv_minor: string | number;
  price_assessment_roundtrip_minor: string | number | null;
}
export interface StorageRate {
  id: string;
  body_type: string;
  price_day_minor: string | number;
  price_month_minor: string | number;
}

const BODY_AR: Record<string, string> = {
  sedan: 'سيدان',
  hatchback: 'هاتشباك',
  suv: 'دفع رباعي SUV',
  pickup: 'بيك أب',
  van: 'فان',
  truck: 'شاحنة',
  coupe: 'كوبيه',
};
// SAR from halalas; design formats as en-US thousands + ' ر.س'.
const sar = (minor: string | number) => Number(minor) / 100;
const f = (minor: string | number) => `${sar(minor).toLocaleString('en-US')} ر.س`;
const inc = (minor: string | number, vat: boolean) => (vat ? `${Math.round(sar(minor) * 1.15).toLocaleString('en-US')} ر.س` : '—');

const TH = { textAlign: 'right' as const, fontSize: 13, color: '#5A6670', fontWeight: 600, padding: '12px 16px', borderBottom: '1px solid #E6E4DE', whiteSpace: 'nowrap' as const };
const TD = { padding: '10px 16px', borderBottom: '1px solid #EEECE6', fontSize: 14, whiteSpace: 'nowrap' as const };
const TABB = (on: boolean) => ({ height: 44, padding: '0 18px', borderRadius: 10, fontFamily: 'inherit', fontWeight: 700, fontSize: 15, cursor: 'pointer', background: on ? '#0E1B24' : '#FFFFFF', color: on ? '#FFFFFF' : '#0E1B24', border: `1px solid ${on ? '#0E1B24' : '#CFCBC0'}` });

export function PricingTables({ transport, storage }: { transport: TransportRate[]; storage: StorageRate[] }) {
  const [tab, setTab] = useState<'t' | 's'>('t');
  const [vat, setVat] = useState(true);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div style={{ display: 'flex', gap: 10 }}>
        <button onClick={() => setTab('t')} style={TABB(tab === 't')}>النقل</button>
        <button onClick={() => setTab('s')} style={TABB(tab === 's')}>التخزين</button>
      </div>

      <div style={{ background: '#FFFFFF', border: '1px solid #E6E4DE', borderRadius: 16, overflow: 'hidden' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, padding: '16px 20px', borderBottom: '1px solid #EEECE6', flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <b style={{ fontSize: 16 }}>{tab === 't' ? 'أسعار النقل بين المدن' : 'أسعار التخزين حسب نوع المركبة'}</b>
            <span style={{ fontSize: 12.5, color: '#6A747C' }}>
              {tab === 't' ? 'المدن من القائمة المعتمدة لدى المنصة · السعر للمركبة الواحدة' : 'أنواع المركبات من كتالوج المنصة · الأسعار غير شاملة للضريبة'}
            </span>
          </div>
          <label style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 13.5, color: '#34424C', cursor: 'pointer' }}>
            احتساب ضريبة القيمة المضافة 15%
            <button
              onClick={() => setVat(!vat)}
              aria-pressed={vat}
              style={{ width: 46, height: 26, borderRadius: 999, border: 0, cursor: 'pointer', background: vat ? '#0F5C4D' : '#CFCBC0', position: 'relative', transition: 'background .15s' }}
            >
              <span style={{ position: 'absolute', top: 3, insetInlineStart: vat ? 23 : 3, width: 20, height: 20, borderRadius: 999, background: '#FFFFFF', transition: 'inset-inline-start .15s' }} />
            </button>
            <span style={{ fontWeight: 700, color: vat ? '#0F5C4D' : '#6A747C', minWidth: 36 }}>{vat ? 'مفعّل' : 'معطّل'}</span>
          </label>
        </div>

        {tab === 't' ? (
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr>
                <th style={TH}>من</th>
                <th style={TH}>إلى</th>
                <th style={TH}>سيدان</th>
                <th style={TH}>دفع رباعي / بيك أب</th>
                <th style={TH}>رحلة تقدير (ذهاب وعودة)</th>
                <th style={TH}>{vat ? 'سيدان شامل الضريبة' : 'الضريبة غير مفعّلة'}</th>
              </tr>
            </thead>
            <tbody>
              {transport.map((r) => (
                <tr key={r.id}>
                  <td style={TD}>{r.from_city}</td>
                  <td style={TD}>{r.to_city}</td>
                  <td style={TD}>{f(r.price_sedan_minor)}</td>
                  <td style={TD}>{f(r.price_suv_minor)}</td>
                  <td style={TD}>{r.price_assessment_roundtrip_minor ? f(r.price_assessment_roundtrip_minor) : '—'}</td>
                  <td style={{ ...TD, color: '#0B4539', fontWeight: 600 }}>{inc(r.price_sedan_minor, vat)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr>
                <th style={TH}>نوع المركبة</th>
                <th style={TH}>السعر اليومي</th>
                <th style={TH}>السعر الشهري</th>
                <th style={TH}>شامل الضريبة (يومي / شهري)</th>
                <th style={TH}>الاحتساب الافتراضي</th>
              </tr>
            </thead>
            <tbody>
              {storage.map((s) => (
                <tr key={s.id}>
                  <td style={TD}>{BODY_AR[s.body_type] ?? s.body_type}</td>
                  <td style={TD}>{f(s.price_day_minor)}</td>
                  <td style={TD}>{f(s.price_month_minor)}</td>
                  <td style={{ ...TD, color: '#0B4539', fontWeight: 600 }}>{vat ? `${inc(s.price_day_minor, vat)} / ${inc(s.price_month_minor, vat)}` : '—'}</td>
                  <td style={{ ...TD, color: '#6A747C' }}>يومي حتى 25 يوماً ثم شهري</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        <div style={{ padding: '12px 20px' }}>
          <button style={{ height: 40, padding: '0 14px', borderRadius: 8, border: '1px dashed #CFCBC0', background: '#FFFFFF', color: '#0F5C4D', fontFamily: 'inherit', fontWeight: 600, fontSize: 13.5, cursor: 'pointer' }}>
            {tab === 't' ? '+ إضافة مسار' : '+ إضافة نوع'}
          </button>
        </div>
      </div>
    </div>
  );
}
