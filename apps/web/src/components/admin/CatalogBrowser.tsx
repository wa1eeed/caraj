'use client';
import { useEffect, useState } from 'react';

interface Brand { id: string; name_ar: string; name_en?: string }
interface Model { id: string; name_ar: string; name_en?: string }
interface Trim { id: string; name: string; year_from?: number; year_to?: number; body_type?: string; fuel?: string; transmission?: string }

const BODY_AR: Record<string, string> = { sedan: 'سيدان', hatchback: 'هاتشباك', suv: 'دفع رباعي SUV', pickup: 'بيك أب', van: 'فان', truck: 'شاحنة', coupe: 'كوبيه' };
const j = <T,>(p: string) => fetch(`/api/v1${p}`).then((r) => r.json() as Promise<T>);

const CARD = { background: '#FFFFFF', border: '1px solid #E6E4DE', borderRadius: 16, padding: 18 } as const;

export function CatalogBrowser() {
  const [brands, setBrands] = useState<Brand[]>([]);
  const [models, setModels] = useState<Model[]>([]);
  const [trims, setTrims] = useState<Trim[]>([]);
  const [brandId, setBrandId] = useState('');
  const [modelId, setModelId] = useState('');

  useEffect(() => {
    j<Brand[]>('/catalog/brands').then((b) => {
      setBrands(b);
      if (b[0]) setBrandId(b[0].id);
    });
  }, []);
  useEffect(() => {
    setModels([]); setModelId(''); setTrims([]);
    if (brandId) j<Model[]>(`/catalog/models?brand=${brandId}`).then((m) => { setModels(m); if (m[0]) setModelId(m[0].id); });
  }, [brandId]);
  useEffect(() => {
    setTrims([]);
    if (modelId) j<Trim[]>(`/catalog/trims?model=${modelId}`).then(setTrims);
  }, [modelId]);

  return (
    <div style={{ display: 'flex', gap: 18, flexWrap: 'wrap', alignItems: 'flex-start' }}>
      <section style={{ ...CARD, flex: '1 1 220px', maxWidth: 280, display: 'flex', flexDirection: 'column', gap: 6 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
          <b style={{ fontSize: 15 }}>البراندات</b>
          <span style={{ fontSize: 12, color: '#6A747C' }}>{brands.length}</span>
        </div>
        {brands.map((b) => {
          const on = b.id === brandId;
          return (
            <button key={b.id} onClick={() => setBrandId(b.id)} style={{ textAlign: 'right', border: 0, borderRadius: 10, padding: '10px 12px', cursor: 'pointer', background: on ? '#0E1B24' : 'transparent', color: on ? '#FFFFFF' : '#0E1B24', fontFamily: 'inherit', fontSize: 14, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span>{b.name_ar}</span>
              <span dir="ltr" style={{ fontSize: 11.5, color: on ? '#C3CDD4' : '#6A747C' }}>{b.name_en}</span>
            </button>
          );
        })}
      </section>

      <section style={{ ...CARD, flex: '1 1 240px', display: 'flex', flexDirection: 'column', gap: 6 }}>
        <b style={{ fontSize: 15, marginBottom: 6 }}>الطرازات</b>
        {models.length === 0 ? <span style={{ fontSize: 13, color: '#6A747C' }}>—</span> : null}
        {models.map((m) => {
          const on = m.id === modelId;
          return (
            <button key={m.id} onClick={() => setModelId(m.id)} style={{ textAlign: 'right', border: '1px solid ' + (on ? '#0F5C4D' : '#EEECE6'), borderRadius: 10, padding: '10px 12px', cursor: 'pointer', background: on ? '#F1F7F4' : '#FFFFFF', color: '#0E1B24', fontFamily: 'inherit', fontSize: 14 }}>
              {m.name_ar}
            </button>
          );
        })}
      </section>

      <section style={{ ...CARD, flex: '999 1 360px', display: 'flex', flexDirection: 'column', gap: 10 }}>
        <b style={{ fontSize: 15 }}>الفئات (Trims)</b>
        <span style={{ fontSize: 12.5, color: '#6A747C', marginTop: -4 }}>شكل الهيكل يُعبّأ تلقائياً ولا يُعدّله العميل.</span>
        {trims.length === 0 ? (
          <span style={{ fontSize: 13, color: '#6A747C' }}>لا فئات لهذا الطراز.</span>
        ) : (
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr>
                {['الفئة', 'سنوات الصنع', 'شكل الهيكل', 'الوقود', 'ناقل الحركة'].map((h) => (
                  <th key={h} style={{ textAlign: 'right', fontSize: 12.5, color: '#5A6670', fontWeight: 600, padding: '10px 12px', borderBottom: '1px solid #E6E4DE', whiteSpace: 'nowrap' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {trims.map((t) => (
                <tr key={t.id}>
                  <td style={{ padding: '9px 12px', borderBottom: '1px solid #EEECE6', fontSize: 13.5 }}>{t.name}</td>
                  <td style={{ padding: '9px 12px', borderBottom: '1px solid #EEECE6', fontSize: 13.5 }} dir="ltr">{[t.year_from, t.year_to].filter(Boolean).join('–')}</td>
                  <td style={{ padding: '9px 12px', borderBottom: '1px solid #EEECE6', fontSize: 13.5 }}>{BODY_AR[t.body_type ?? ''] ?? t.body_type ?? '—'}</td>
                  <td style={{ padding: '9px 12px', borderBottom: '1px solid #EEECE6', fontSize: 13.5 }}>{t.fuel ?? '—'}</td>
                  <td style={{ padding: '9px 12px', borderBottom: '1px solid #EEECE6', fontSize: 13.5 }}>{t.transmission ?? '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </div>
  );
}
