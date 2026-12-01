'use client';
import { useMemo, useState } from 'react';
import type { Vehicle } from '../orders/ClientRequestForm';

const T = "'Readex Pro', sans-serif";
const sar = (m: number) => m.toLocaleString('en-US', { maximumFractionDigits: 2 });
const CARD = { background: '#FFFFFF', border: '1px solid #E6E4DE', borderRadius: 20, padding: 18 } as const;

export interface Pkg {
  id: string;
  name: string;
  price_day_minor: string | number;
  price_month_minor: string | number;
  features: string[];
  provider_name?: string;
}
function unitWord(unit: 'd' | 'm', qty: number) {
  if (unit === 'm') return qty === 1 ? 'شهر' : qty === 2 ? 'شهران' : qty <= 10 ? 'أشهر' : 'شهراً';
  return qty === 1 ? 'يوم' : qty === 2 ? 'يومان' : qty <= 10 ? 'أيام' : 'يوماً';
}

export function AppStorageForm({ vehicles, packages }: { vehicles: Vehicle[]; packages: Pkg[] }) {
  const [vehicleCode, setVehicleCode] = useState(vehicles[0]?.code ?? '');
  const [pkgIdx, setPkgIdx] = useState(Math.min(1, packages.length - 1));
  const [unit, setUnit] = useState<'d' | 'm'>('m');
  const [qty, setQty] = useState(1);
  const [start, setStart] = useState('2026-12-05');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const pkg = packages[pkgIdx];
  const unitPriceMinor = pkg ? Number(unit === 'm' ? pkg.price_month_minor : pkg.price_day_minor) : 0;
  const subMinor = unitPriceMinor * qty;
  const vatMinor = Math.round(subMinor * 0.15);
  const totalMinor = subMinor + vatMinor;
  const endLabel = useMemo(() => {
    const d = new Date(start);
    if (unit === 'm') d.setMonth(d.getMonth() + qty); else d.setDate(d.getDate() + qty);
    return d.toISOString().slice(0, 10);
  }, [start, unit, qty]);

  async function book() {
    if (!pkg || !vehicleCode) return;
    setBusy(true); setError(null);
    try {
      const res = await fetch('/api/v1/storage/book', { method: 'POST', headers: { 'content-type': 'application/json' }, credentials: 'include', body: JSON.stringify({ vehicleCode, packageId: pkg.id, unit: unit === 'm' ? 'month' : 'day', qty, startDate: start }) });
      if (!res.ok) throw new Error((await res.json().catch(() => ({})))?.error ?? `HTTP ${res.status}`);
      const o = await res.json();
      window.location.href = `/orders/${o.code}`;
    } catch (e) { setError((e as Error).message); setBusy(false); }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <section style={{ ...CARD }}>
        <label style={{ fontSize: 13, fontWeight: 600, color: '#34424C', display: 'flex', flexDirection: 'column', gap: 8 }}>
          المركبة
          <select value={vehicleCode} onChange={(e) => setVehicleCode(e.target.value)} style={{ height: 50, border: '1px solid #CFCBC0', borderRadius: 12, padding: '0 14px', fontFamily: 'inherit', fontSize: 15 }}>
            {vehicles.map((v) => <option key={v.code} value={v.code}>{[v.make, v.model, v.year].filter(Boolean).join(' ')}</option>)}
          </select>
        </label>
      </section>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {packages.map((p, i) => {
          const on = i === pkgIdx;
          return (
            <button key={p.id} onClick={() => setPkgIdx(i)} style={{ textAlign: 'right', cursor: 'pointer', fontFamily: 'inherit', borderRadius: 20, padding: 18, border: on ? '2px solid #0F5C4D' : '1px solid #E6E4DE', background: on ? '#F1F7F4' : '#FFFFFF', display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <b style={{ fontSize: 17 }}>{p.name}</b>
                <span style={{ fontFamily: T, fontSize: 15, fontWeight: 700 }}>{sar(Number(p.price_month_minor) / 100)} <span style={{ fontSize: 12, color: '#6A747C' }}>ر.س/شهر</span></span>
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {p.features.map((f) => (
                  <span key={f} style={{ fontSize: 11.5, color: '#34424C', background: '#EEECE6', borderRadius: 999, padding: '3px 10px' }}>{f}</span>
                ))}
              </div>
            </button>
          );
        })}
      </div>

      <section style={{ ...CARD, display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div style={{ display: 'flex', gap: 8 }}>
          {(['d', 'm'] as const).map((u) => (
            <button key={u} onClick={() => { setUnit(u); setQty(u === 'm' ? 1 : 7); }} style={{ flex: 1, height: 40, borderRadius: 10, border: 0, cursor: 'pointer', fontFamily: 'inherit', fontWeight: 700, fontSize: 13.5, background: unit === u ? '#0B1620' : '#ECE9E1', color: unit === u ? '#FFFFFF' : '#34424C' }}>{u === 'm' ? 'شهري' : 'يومي'}</button>
          ))}
        </div>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <span style={{ fontSize: 14, color: '#34424C' }}>المدة</span>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <button onClick={() => setQty((q) => Math.max(1, q - 1))} aria-label="إنقاص" style={{ width: 40, height: 40, borderRadius: 12, border: '1px solid #CFCBC0', background: '#FFFFFF', fontSize: 20, cursor: 'pointer' }}>−</button>
            <b style={{ fontFamily: T, fontSize: 16, minWidth: 70, textAlign: 'center' }}>{qty} {unitWord(unit, qty)}</b>
            <button onClick={() => setQty((q) => q + 1)} aria-label="زيادة" style={{ width: 40, height: 40, borderRadius: 12, border: '1px solid #CFCBC0', background: '#FFFFFF', fontSize: 20, cursor: 'pointer' }}>+</button>
          </div>
        </div>
        <label style={{ fontSize: 13, fontWeight: 600, color: '#34424C', display: 'flex', flexDirection: 'column', gap: 8 }}>
          تاريخ البدء
          <input type="date" value={start} onChange={(e) => setStart(e.target.value)} style={{ height: 48, border: '1px solid #CFCBC0', borderRadius: 12, padding: '0 14px', fontFamily: 'inherit', fontSize: 15 }} />
        </label>
        <span style={{ fontSize: 12.5, color: '#6A747C' }}>تنتهي في {endLabel}</span>
      </section>

      <section style={{ ...CARD, display: 'flex', flexDirection: 'column', gap: 8 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13.5 }}><span style={{ color: '#6A747C' }}>التخزين</span><span style={{ fontFamily: T }}>{sar(subMinor / 100)} ر.س</span></div>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13.5 }}><span style={{ color: '#6A747C' }}>ضريبة القيمة المضافة 15%</span><span style={{ fontFamily: T }}>{sar(vatMinor / 100)} ر.س</span></div>
        <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1px solid #EEECE6', paddingTop: 8, fontWeight: 700 }}><span>الإجمالي</span><b style={{ fontFamily: T, fontSize: 17 }}>{sar(totalMinor / 100)} ر.س</b></div>
      </section>

      {error ? <span style={{ color: '#912018', fontSize: 13 }}>{error}</span> : null}
      <button onClick={book} disabled={busy || !pkg} style={{ height: 54, borderRadius: 16, border: 0, background: '#0F5C4D', color: '#FFFFFF', fontFamily: 'inherit', fontWeight: 700, fontSize: 16, cursor: 'pointer' }}>{busy ? '…' : 'تأكيد والدفع'}</button>
    </div>
  );
}
