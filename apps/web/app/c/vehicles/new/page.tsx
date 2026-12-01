'use client';
import { useEffect, useState } from 'react';
import { Plate } from '@caraj/ui';

const T = "'Readex Pro', sans-serif";
const INP = { height: 48, border: '1px solid #CFCBC0', borderRadius: 10, padding: '0 12px', fontFamily: 'inherit', fontSize: 15, background: '#FFFFFF', color: '#0E1B24', width: '100%', boxSizing: 'border-box' } as const;
const LBL = { display: 'flex', flexDirection: 'column', gap: 8, fontSize: 13, fontWeight: 600, color: '#34424C' } as const;

interface Opt {
  id: string;
  name_ar?: string;
  name?: string;
  year_from?: number;
  year_to?: number;
}

export default function ClientVehicleNewPage() {
  const [brands, setBrands] = useState<Opt[]>([]);
  const [models, setModels] = useState<Opt[]>([]);
  const [trims, setTrims] = useState<Opt[]>([]);
  const [brandId, setBrandId] = useState('');
  const [modelId, setModelId] = useState('');
  const [trimId, setTrimId] = useState('');
  const [year, setYear] = useState('');
  const [color, setColor] = useState('');
  const [vin, setVin] = useState('');
  const [plateLetters, setPlateLetters] = useState('');
  const [plateDigits, setPlateDigits] = useState('');
  const [plateType, setPlateType] = useState<'private' | 'transport' | 'truck'>('private');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const j = (p: string) => fetch(`/api/v1${p}`).then((r) => r.json());
  useEffect(() => {
    j('/catalog/brands').then(setBrands);
  }, []);
  useEffect(() => {
    setModels([]);
    setModelId('');
    if (brandId) j(`/catalog/models?brand=${brandId}`).then(setModels);
  }, [brandId]);
  useEffect(() => {
    setTrims([]);
    setTrimId('');
    if (modelId) j(`/catalog/trims?model=${modelId}`).then(setTrims);
  }, [modelId]);

  async function submit() {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch('/api/v1/vehicles', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          trimId: trimId || undefined,
          year: year ? Number(year) : undefined,
          color: color || undefined,
          vin: vin || undefined,
          plateLetters: plateLetters || undefined,
          plateDigits: plateDigits || undefined,
          plateType,
        }),
      });
      if (!res.ok) throw new Error((await res.json()).error ?? 'تعذّر الحفظ');
      window.location.href = '/c/vehicles';
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main style={{ padding: '28px 32px', display: 'flex', flexDirection: 'column', gap: 20, maxWidth: 820 }}>
      <h1 style={{ margin: 0, fontFamily: T, fontSize: 28, fontWeight: 600 }}>إضافة مركبة</h1>
      <div style={{ display: 'flex', gap: 24, flexWrap: 'wrap', alignItems: 'flex-start' }}>
        <section style={{ flex: '999 1 420px', background: '#FFFFFF', border: '1px solid #E6E4DE', borderRadius: 16, padding: 24, display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 14 }}>
            <label style={LBL}>
              الماركة
              <select value={brandId} onChange={(e) => setBrandId(e.target.value)} style={INP}>
                <option value="">اختر…</option>
                {brands.map((b) => (
                  <option key={b.id} value={b.id}>{b.name_ar}</option>
                ))}
              </select>
            </label>
            <label style={LBL}>
              الطراز
              <select value={modelId} onChange={(e) => setModelId(e.target.value)} disabled={!brandId} style={INP}>
                <option value="">اختر…</option>
                {models.map((m) => (
                  <option key={m.id} value={m.id}>{m.name_ar}</option>
                ))}
              </select>
            </label>
            <label style={LBL}>
              الفئة
              <select value={trimId} onChange={(e) => setTrimId(e.target.value)} disabled={!modelId} style={INP}>
                <option value="">اختر…</option>
                {trims.map((t) => (
                  <option key={t.id} value={t.id}>{t.name} {t.year_to}</option>
                ))}
              </select>
            </label>
            <label style={LBL}>
              سنة الصنع
              <input dir="ltr" value={year} onChange={(e) => setYear(e.target.value.replace(/\D/g, '').slice(0, 4))} style={{ ...INP, textAlign: 'right' }} />
            </label>
            <label style={LBL}>
              اللون
              <input value={color} onChange={(e) => setColor(e.target.value)} style={INP} />
            </label>
            <label style={LBL}>
              رقم الهيكل (VIN)
              <input dir="ltr" value={vin} onChange={(e) => setVin(e.target.value.toUpperCase())} style={{ ...INP, textAlign: 'right' }} />
            </label>
          </div>
          <div style={{ borderTop: '1px solid #F0EEE8', paddingTop: 16, display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 14 }}>
            <label style={LBL}>
              حروف اللوحة
              <input dir="ltr" value={plateLetters} onChange={(e) => setPlateLetters(e.target.value.toUpperCase().slice(0, 3))} placeholder="KTE" style={{ ...INP, textAlign: 'right' }} />
            </label>
            <label style={LBL}>
              أرقام اللوحة
              <input dir="ltr" value={plateDigits} onChange={(e) => setPlateDigits(e.target.value.replace(/\D/g, '').slice(0, 4))} placeholder="4040" style={{ ...INP, textAlign: 'right' }} />
            </label>
            <label style={LBL}>
              نوع اللوحة
              <select value={plateType} onChange={(e) => setPlateType(e.target.value as typeof plateType)} style={INP}>
                <option value="private">خصوصي</option>
                <option value="transport">نقل خفيف</option>
                <option value="truck">شاحنة</option>
              </select>
            </label>
          </div>
          {error ? <span style={{ color: '#912018', fontSize: 14 }}>{error}</span> : null}
          <div style={{ display: 'flex', gap: 10 }}>
            <button onClick={submit} disabled={busy} style={{ height: 48, padding: '0 20px', borderRadius: 10, border: 0, background: busy ? '#DAD7CE' : '#0F5C4D', color: '#FFFFFF', fontFamily: 'inherit', fontWeight: 700, fontSize: 15, cursor: 'pointer' }}>
              حفظ المركبة
            </button>
            <a href="/c/vehicles" style={{ height: 48, padding: '0 16px', borderRadius: 10, border: '1px solid #CFCBC0', background: '#FFFFFF', color: '#0E1B24', display: 'inline-flex', alignItems: 'center', textDecoration: 'none', fontWeight: 600, fontSize: 14 }}>
              إلغاء
            </a>
          </div>
        </section>

        <aside style={{ flex: '1 1 300px', background: '#FFFFFF', border: '1px solid #E6E4DE', borderRadius: 16, padding: 24, display: 'flex', flexDirection: 'column', gap: 12, alignItems: 'center' }}>
          <span style={{ fontSize: 13, color: '#5A6670', alignSelf: 'flex-start' }}>معاينة اللوحة</span>
          <Plate letters={plateLetters || 'ABJ'} digits={plateDigits || '1234'} type={plateType} width={220} />
        </aside>
      </div>
    </main>
  );
}
