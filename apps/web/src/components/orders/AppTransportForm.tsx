'use client';
import { useMemo, useState } from 'react';
import { Plate, type PlateType } from '@caraj/ui';
import type { Vehicle, Loc } from './ClientRequestForm';

const T = "'Readex Pro', sans-serif";
const plateType = (t?: string): PlateType => (t === 'transport' ? 'transport' : t === 'truck' ? 'truck' : 'private');
const sar = (m: number) => (m / 100).toLocaleString('en-US', { minimumFractionDigits: (m / 100) % 1 ? 2 : 0 });
const INP = { height: 50, border: '1px solid #CFCBC0', borderRadius: 12, padding: '0 14px', fontFamily: 'inherit', fontSize: 15, background: '#FFFFFF', color: '#0E1B24', width: '100%', boxSizing: 'border-box' } as const;
const CARD = { background: '#FFFFFF', border: '1px solid #E6E4DE', borderRadius: 20, padding: 18 } as const;

interface Quote { providerTenantId: string; providerName: string; priceMinor: number; totalMinor: number }

export function AppTransportForm({ vehicles, locs }: { vehicles: Vehicle[]; locs: Loc[] }) {
  const [vehicleCode, setVehicleCode] = useState(vehicles[0]?.code ?? '');
  const [fromId, setFromId] = useState('');
  const [toId, setToId] = useState('');
  const [quotes, setQuotes] = useState<Quote[] | null>(null);
  const [chosen, setChosen] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const kindOf = useMemo(() => Object.fromEntries(locs.map((l) => [l.id, l.type])), [locs]);
  const vehicle = vehicles.find((v) => v.code === vehicleCode);
  const ready = vehicle && fromId && toId;

  async function getQuotes() {
    if (!ready || !vehicle) return;
    setBusy(true); setError(null); setChosen('');
    try {
      const stops = [{ kind: kindOf[fromId] ?? 'other', locationId: fromId }, { kind: kindOf[toId] ?? 'other', locationId: toId }];
      const res = await fetch('/api/v1/orders/quote', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ vehicleCode: vehicle.code, stops }) });
      const q = (await res.json()) as Quote[];
      setQuotes(q);
      if (q[0]) setChosen(q[0].providerTenantId);
    } catch (e) { setError((e as Error).message); } finally { setBusy(false); }
  }
  async function placeOrder() {
    if (!vehicle || !chosen) return;
    setBusy(true); setError(null);
    try {
      const stops = [{ kind: kindOf[fromId] ?? 'other', locationId: fromId }, { kind: kindOf[toId] ?? 'other', locationId: toId }];
      const res = await fetch('/api/v1/orders', { method: 'POST', headers: { 'content-type': 'application/json' }, credentials: 'include', body: JSON.stringify({ vehicleCode: vehicle.code, providerTenantId: chosen, vehicleCondition: 'runs', stops }) });
      if (!res.ok) throw new Error((await res.json().catch(() => ({})))?.error ?? `HTTP ${res.status}`);
      const o = await res.json();
      window.location.href = `/orders/${o.code}`;
    } catch (e) { setError((e as Error).message); } finally { setBusy(false); }
  }

  const sel = quotes?.find((q) => q.providerTenantId === chosen);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <section style={{ ...CARD, display: 'flex', flexDirection: 'column', gap: 12 }}>
        <label style={{ fontSize: 13, fontWeight: 600, color: '#34424C', display: 'flex', flexDirection: 'column', gap: 8 }}>
          المركبة
          <select value={vehicleCode} onChange={(e) => { setVehicleCode(e.target.value); setQuotes(null); }} style={INP}>
            {vehicles.map((v) => <option key={v.code} value={v.code}>{[v.make, v.model, v.year].filter(Boolean).join(' ')}</option>)}
          </select>
        </label>
        {vehicle?.plate_letters ? <Plate letters={vehicle.plate_letters} digits={vehicle.plate_digits ?? ''} type={plateType(vehicle.plate_type)} width={150} /> : null}
      </section>

      <section style={{ ...CARD, display: 'flex', flexDirection: 'column', gap: 12 }}>
        <label style={{ fontSize: 13, fontWeight: 600, color: '#34424C', display: 'flex', flexDirection: 'column', gap: 8 }}>
          الاستلام من
          <select value={fromId} onChange={(e) => { setFromId(e.target.value); setQuotes(null); }} style={INP}>
            <option value="">اختر الموقع…</option>
            {locs.map((l) => <option key={l.id} value={l.id}>{l.name}{l.city ? ` · ${l.city}` : ''}</option>)}
          </select>
        </label>
        <label style={{ fontSize: 13, fontWeight: 600, color: '#34424C', display: 'flex', flexDirection: 'column', gap: 8 }}>
          الوجهة
          <select value={toId} onChange={(e) => { setToId(e.target.value); setQuotes(null); }} style={INP}>
            <option value="">اختر الموقع…</option>
            {locs.map((l) => <option key={l.id} value={l.id}>{l.name}{l.city ? ` · ${l.city}` : ''}</option>)}
          </select>
        </label>
      </section>

      {!quotes ? (
        <button onClick={getQuotes} disabled={!ready || busy} style={{ height: 54, borderRadius: 16, border: 0, background: ready ? '#0F5C4D' : '#E6E4DE', color: ready ? '#FFFFFF' : '#5A6670', fontFamily: 'inherit', fontWeight: 700, fontSize: 16, cursor: ready ? 'pointer' : 'not-allowed' }}>{busy ? '…' : 'اعرض العروض'}</button>
      ) : quotes.length === 0 ? (
        <div style={{ ...CARD, textAlign: 'center', color: '#6A747C', fontSize: 14 }}>لا مزوّد يغطّي هذا المسار.</div>
      ) : (
        <section style={{ ...CARD, display: 'flex', flexDirection: 'column', gap: 10 }}>
          <b style={{ fontSize: 15 }}>العروض</b>
          {quotes.map((q) => {
            const on = q.providerTenantId === chosen;
            return (
              <button key={q.providerTenantId} onClick={() => setChosen(q.providerTenantId)} style={{ width: '100%', fontFamily: 'inherit', cursor: 'pointer', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, padding: '14px 16px', borderRadius: 16, border: on ? 0 : '1px solid #E6E2D8', background: on ? '#0F5C4D' : '#FFFFFF', color: on ? '#FFFFFF' : '#0B1620' }}>
                <span style={{ fontSize: 14, fontWeight: 600 }}>{q.providerName}</span>
                <span style={{ fontFamily: T, fontSize: 15, fontWeight: 700 }}>{sar(q.totalMinor)} ر.س</span>
              </button>
            );
          })}
          {sel ? (
            <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1px solid #EEECE6', paddingTop: 12, marginTop: 4 }}>
              <span style={{ fontSize: 14, color: '#5A6670' }}>الإجمالي شامل الضريبة</span>
              <b style={{ fontFamily: T, fontSize: 17 }}>{sar(sel.totalMinor)} ر.س</b>
            </div>
          ) : null}
          <button onClick={placeOrder} disabled={!chosen || busy} style={{ height: 54, borderRadius: 16, border: 0, background: '#0F5C4D', color: '#FFFFFF', fontFamily: 'inherit', fontWeight: 700, fontSize: 16, cursor: 'pointer' }}>{busy ? '…' : 'تأكيد والدفع'}</button>
        </section>
      )}
      {error ? <span style={{ color: '#912018', fontSize: 13 }}>{error}</span> : null}
    </div>
  );
}
