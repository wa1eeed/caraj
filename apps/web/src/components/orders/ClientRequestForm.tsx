'use client';
import { useMemo, useState } from 'react';
import { Plate, type PlateType } from '@caraj/ui';

const T = "'Readex Pro', sans-serif";
const KIND_AR: Record<string, string> = { warehouse: 'مستودع', assessment_centre: 'مركز تقدير أضرار', workshop: 'ورشة صيانة', other: 'موقع آخر' };
const KINDS = ['warehouse', 'assessment_centre', 'workshop', 'other'] as const;
const TEMPLATES: { t: string; s: string[] }[] = [
  { t: 'مستودع ← تقدير ← مستودع', s: ['warehouse', 'assessment_centre', 'warehouse'] },
  { t: 'مستودع ← ورشة ← تقدير ← مستودع', s: ['warehouse', 'workshop', 'assessment_centre', 'warehouse'] },
  { t: 'مستودع ← موقع آخر', s: ['warehouse', 'other'] },
];
const plateType = (t?: string): PlateType => (t === 'transport' ? 'transport' : t === 'truck' ? 'truck' : 'private');
const sar = (m: number) => (m / 100).toLocaleString('en-US', { minimumFractionDigits: (m / 100) % 1 ? 2 : 0 });

export interface Vehicle { code: string; make?: string; model?: string; year?: number; plate_letters?: string; plate_digits?: string; plate_type?: string }
export interface Loc { id: string; type: string; name: string; city?: string }
interface Stop { kind: string; locationId: string }
interface Quote { providerTenantId: string; providerName: string; providerCode: string; priceMinor: number; vatMinor: number; totalMinor: number }

const INP = { height: 44, border: '1px solid #CFCBC0', borderRadius: 10, padding: '0 12px', fontFamily: 'inherit', fontSize: 14.5, background: '#FFFFFF', color: '#0E1B24', width: '100%', boxSizing: 'border-box' } as const;
const CARD = { background: '#FFFFFF', border: '1px solid #E6E4DE', borderRadius: 16, padding: 22 } as const;
const j = <R,>(p: string, body?: unknown) => fetch(`/api/v1${p}`, body ? { method: 'POST', headers: { 'content-type': 'application/json' }, credentials: 'include', body: JSON.stringify(body) } : {}).then((r) => r.json() as Promise<R>);

export function ClientRequestForm({ vehicles, locs }: { vehicles: Vehicle[]; locs: Loc[] }) {
  const [vehicleId, setVehicleId] = useState(vehicles[0]?.code ?? '');
  const [stops, setStops] = useState<Stop[]>([{ kind: 'warehouse', locationId: '' }, { kind: 'assessment_centre', locationId: '' }]);
  const [quotes, setQuotes] = useState<Quote[] | null>(null);
  const [chosen, setChosen] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const locsByKind = useMemo(() => {
    const m: Record<string, Loc[]> = {};
    for (const l of locs) (m[l.type] ??= []).push(l);
    return m;
  }, [locs]);
  const vehicle = vehicles.find((v) => v.code === vehicleId);

  const applyTemplate = (s: string[]) => { setStops(s.map((k) => ({ kind: k, locationId: '' }))); setQuotes(null); };
  const setStop = (i: number, patch: Partial<Stop>) => { setStops((st) => st.map((s, j2) => (j2 === i ? { ...s, ...patch } : s))); setQuotes(null); };
  const addStop = () => setStops((st) => [...st.slice(0, -1), { kind: 'other', locationId: '' }, st[st.length - 1]!]);
  const removeStop = (i: number) => setStops((st) => st.filter((_, j2) => j2 !== i));

  const ready = vehicle && stops.every((s) => s.locationId);
  const isAssessment = stops.some((s) => s.kind === 'assessment_centre');

  async function getQuotes() {
    if (!ready || !vehicle) return;
    setBusy(true); setError(null); setChosen('');
    try {
      const q = await j<Quote[]>('/orders/quote', { vehicleCode: vehicle.code, isAssessmentTrip: isAssessment, stops: stops.map((s) => ({ kind: s.kind, locationId: s.locationId })) });
      setQuotes(q);
      if (q[0]) setChosen(q[0].providerTenantId);
    } catch (e) { setError((e as Error).message); } finally { setBusy(false); }
  }
  async function placeOrder() {
    if (!vehicle || !chosen) return;
    setBusy(true); setError(null);
    try {
      const res = await fetch('/api/v1/orders', { method: 'POST', headers: { 'content-type': 'application/json' }, credentials: 'include', body: JSON.stringify({ vehicleCode: vehicle.code, providerTenantId: chosen, isAssessmentTrip: isAssessment, vehicleCondition: 'runs', stops: stops.map((s) => ({ kind: s.kind, locationId: s.locationId })) }) });
      if (!res.ok) throw new Error((await res.json().catch(() => ({})))?.error ?? `HTTP ${res.status}`);
      const o = await res.json();
      window.location.href = `/c/orders/${o.code}`;
    } catch (e) { setError((e as Error).message); } finally { setBusy(false); }
  }

  return (
    <main style={{ padding: '28px 32px', display: 'flex', flexDirection: 'column', gap: 20, maxWidth: 1000 }}>
      <h1 style={{ margin: 0, fontFamily: T, fontSize: 28, fontWeight: 600 }}>طلب نقل جديد</h1>
      <div style={{ display: 'flex', gap: 24, flexWrap: 'wrap', alignItems: 'flex-start' }}>
        <div style={{ flex: '999 1 440px', display: 'flex', flexDirection: 'column', gap: 18 }}>
          <section style={{ ...CARD, display: 'flex', flexDirection: 'column', gap: 12 }}>
            <label style={{ fontSize: 13, fontWeight: 600, color: '#34424C', display: 'flex', flexDirection: 'column', gap: 8 }}>
              المركبة
              <select value={vehicleId} onChange={(e) => { setVehicleId(e.target.value); setQuotes(null); }} style={INP}>
                {vehicles.map((v) => <option key={v.code} value={v.code}>{[v.make, v.model, v.year].filter(Boolean).join(' ')} — {v.code}</option>)}
              </select>
            </label>
            {vehicle?.plate_letters ? <Plate letters={vehicle.plate_letters} digits={vehicle.plate_digits ?? ''} type={plateType(vehicle.plate_type)} width={140} /> : null}
          </section>

          <section style={{ ...CARD, display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
              <b style={{ fontSize: 16 }}>المسار</b>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                {TEMPLATES.map((t) => <button key={t.t} onClick={() => applyTemplate(t.s)} style={{ height: 32, padding: '0 10px', borderRadius: 999, border: '1px solid #CFCBC0', background: '#FFFFFF', color: '#0F5C4D', fontFamily: 'inherit', fontSize: 11.5, fontWeight: 600, cursor: 'pointer' }}>{t.t}</button>)}
              </div>
            </div>
            {stops.map((s, i) => {
              const role = i === 0 ? 'الاستلام' : i === stops.length - 1 ? 'الوجهة النهائية' : `وجهة ${i}`;
              const dotBg = i === 0 ? '#0F5C4D' : i === stops.length - 1 ? '#0E1B24' : '#F2B33D';
              return (
                <div key={i} style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
                  <span style={{ width: 28, height: 28, flex: '0 0 28px', borderRadius: '50%', background: dotBg, color: i === stops.length - 1 || i === 0 ? '#FFFFFF' : '#0E1B24', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: 13, marginTop: 4 }}>{i + 1}</span>
                  <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 8 }}>
                    <span style={{ fontSize: 12.5, color: '#6A747C' }}>{role}</span>
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                      <select value={s.kind} onChange={(e) => setStop(i, { kind: e.target.value, locationId: '' })} style={{ ...INP, width: 160 }}>
                        {KINDS.map((k) => <option key={k} value={k}>{KIND_AR[k]}</option>)}
                      </select>
                      <select value={s.locationId} onChange={(e) => setStop(i, { locationId: e.target.value })} style={{ ...INP, flex: 1, minWidth: 180 }}>
                        <option value="">اختر الموقع…</option>
                        {(locsByKind[s.kind] ?? []).map((l) => <option key={l.id} value={l.id}>{l.name}{l.city ? ` · ${l.city}` : ''}</option>)}
                      </select>
                      {i > 0 && stops.length > 2 ? <button onClick={() => removeStop(i)} aria-label="حذف المحطة" style={{ width: 44, height: 44, borderRadius: 10, border: '1px solid #E6CFC9', background: '#FFFFFF', color: '#912018', cursor: 'pointer' }}>×</button> : null}
                    </div>
                  </div>
                </div>
              );
            })}
            <button onClick={addStop} style={{ alignSelf: 'flex-start', height: 38, padding: '0 14px', borderRadius: 10, border: '1px dashed #CFCBC0', background: '#FFFFFF', color: '#0F5C4D', fontFamily: 'inherit', fontWeight: 600, fontSize: 13, cursor: 'pointer' }}>+ إضافة محطة</button>
            <span style={{ fontSize: 12, color: '#8696A1' }}>محطات الخريطة (دبوس) تُضاف في تحديث لاحق — المواقع هنا من دليل المنصة المعتمد.</span>
          </section>
        </div>

        <aside style={{ flex: '1 1 300px', display: 'flex', flexDirection: 'column', gap: 16, position: 'sticky', top: 24 }}>
          <section style={{ ...CARD, display: 'flex', flexDirection: 'column', gap: 12 }}>
            <b style={{ fontSize: 16 }}>العروض</b>
            {!quotes ? (
              <button onClick={getQuotes} disabled={!ready || busy} style={{ height: 48, borderRadius: 10, border: 0, background: ready ? '#0F5C4D' : '#E6E4DE', color: ready ? '#FFFFFF' : '#5A6670', fontFamily: 'inherit', fontWeight: 700, fontSize: 15, cursor: ready ? 'pointer' : 'not-allowed' }}>{busy ? '…' : 'احسب العروض'}</button>
            ) : quotes.length === 0 ? (
              <span style={{ fontSize: 13.5, color: '#6A747C' }}>لا مزوّد يغطّي هذا المسار حالياً.</span>
            ) : (
              <>
                {quotes.map((q) => {
                  const on = q.providerTenantId === chosen;
                  return (
                    <button key={q.providerTenantId} onClick={() => setChosen(q.providerTenantId)} style={{ textAlign: 'right', border: `1px solid ${on ? '#0F5C4D' : '#E6E2D8'}`, background: on ? '#F1F7F4' : '#FFFFFF', borderRadius: 14, padding: '12px 14px', cursor: 'pointer', fontFamily: 'inherit', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                      <span style={{ fontSize: 13.5, fontWeight: 600 }}>{q.providerName}</span>
                      <span style={{ fontFamily: T, fontSize: 14, fontWeight: 700 }}>{sar(q.totalMinor)} ر.س</span>
                    </button>
                  );
                })}
                <button onClick={placeOrder} disabled={!chosen || busy} style={{ height: 48, borderRadius: 10, border: 0, background: '#0F5C4D', color: '#FFFFFF', fontFamily: 'inherit', fontWeight: 700, fontSize: 15, cursor: 'pointer' }}>{busy ? '…' : 'تأكيد الطلب'}</button>
                <button onClick={() => setQuotes(null)} style={{ height: 40, borderRadius: 10, border: '1px solid #CFCBC0', background: '#FFFFFF', color: '#34424C', fontFamily: 'inherit', fontWeight: 600, fontSize: 13.5, cursor: 'pointer' }}>تعديل المسار</button>
              </>
            )}
            {error ? <span style={{ color: '#912018', fontSize: 13 }}>{error}</span> : null}
          </section>
        </aside>
      </div>
    </main>
  );
}
