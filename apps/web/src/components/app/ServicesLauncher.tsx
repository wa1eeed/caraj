'use client';

import { useState } from 'react';

export interface Vehicle { code: string; make?: string; model?: string; year?: number; estimated_value_minor?: string | number | null }

const valueRange = (minor?: string | number | null): string => {
  if (!minor) return '—';
  const sar = Number(minor) / 100;
  const k = (n: number) => Math.round(n / 1000);
  return `${k(sar * 0.95)}–${k(sar * 1.05)} ألف ر.س`;
};
const short = (v: Vehicle) => v.model || v.make || v.code;

export function ServicesLauncher({ vehicles }: { vehicles: Vehicle[] }) {
  const [sel, setSel] = useState(0);
  const car = vehicles[sel];
  const carQ = car ? `?vehicle=${car.code}` : '';

  const carTab = (on: boolean): React.CSSProperties => ({ height: 40, padding: '0 12px', borderRadius: 12, border: 0, fontFamily: 'inherit', fontWeight: 700, fontSize: 13, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6, ...(on ? { background: '#0B1620', color: '#FFFFFF' } : { background: 'transparent', color: '#34424C' }) });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
        <h1 style={{ margin: 0, fontFamily: "'Readex Pro', sans-serif", fontSize: 30, fontWeight: 600, letterSpacing: '-0.3px' }}>الخدمات</h1>
        {vehicles.length > 1 ? (
          <div role="tablist" aria-label="اختر السيارة" style={{ display: 'flex', gap: 4, background: '#FFFFFF', borderRadius: 16, padding: 4, boxShadow: '0 8px 20px -16px rgba(11,22,32,0.5)' }}>
            {vehicles.slice(0, 3).map((v, i) => <button key={v.code} role="tab" aria-selected={i === sel} onClick={() => setSel(i)} style={carTab(i === sel)}>{short(v)}</button>)}
          </div>
        ) : null}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2,minmax(0,1fr))', gridTemplateRows: '118px 118px', gap: 10 }}>
        <a href={`/transport${carQ}`} style={{ gridRow: 'span 2', position: 'relative', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', borderRadius: 24, padding: 14, textDecoration: 'none', overflow: 'hidden', background: '#FFFFFF', color: '#0B1620', boxShadow: '0 12px 28px -22px rgba(11,22,32,0.6)' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <span style={{ width: 42, height: 42, borderRadius: 14, background: '#E3EFEA', color: '#0B4539', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.9} aria-hidden="true"><path d="M3 7h11v9H3zM14 10h4l3 3v3h-7zM7 19.5a1.8 1.8 0 100-3.6 1.8 1.8 0 000 3.6zM17 19.5a1.8 1.8 0 100-3.6 1.8 1.8 0 000 3.6z" /></svg>
            </span>
            <b style={{ fontFamily: "'Readex Pro', sans-serif", fontSize: 20, fontWeight: 600, marginTop: 6 }}>نقل</b>
            <span style={{ fontSize: 12.5, color: '#6A747C' }}>سطحة أو ناقلة، داخل المدينة وبين المدن</span>
          </div>
          <span style={{ fontSize: 13, fontWeight: 700, color: '#0B4539' }}>اطلب الآن ←</span>
        </a>

        <a href={`/storage${carQ}`} style={{ position: 'relative', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', borderRadius: 24, padding: 14, textDecoration: 'none', background: '#DCE6EE', color: '#0B1620' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <b style={{ fontFamily: "'Readex Pro', sans-serif", fontSize: 17, fontWeight: 600 }}>تخزين</b>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#1D4A8C" strokeWidth={1.9} aria-hidden="true"><path d="M3 10l9-6 9 6v10H3zM7 20v-6h10v6M7 17h10" /></svg>
          </div>
          <span style={{ fontSize: 12, color: '#1D4A8C', fontWeight: 600 }}>باقات يومية وشهرية</span>
        </a>

        <a href="/my-auctions" style={{ position: 'relative', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', borderRadius: 24, padding: 14, textDecoration: 'none', background: '#F4E3BC', color: '#0B1620' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <b style={{ fontFamily: "'Readex Pro', sans-serif", fontSize: 17, fontWeight: 600 }}>بيع بمزاد</b>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#6B4700" strokeWidth={1.9} aria-hidden="true"><path d="M14 4l6 6M11 7l6 6M14 10l-9 9M13 21h8" /></svg>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            <span style={{ fontSize: 11.5, color: '#6B4700', fontWeight: 600 }}>قيمتها التقديرية</span>
            <b style={{ fontFamily: "'Readex Pro', sans-serif", fontSize: 15 }}>{valueRange(car?.estimated_value_minor)}</b>
          </div>
        </a>
      </div>

      <a href="/support" style={{ display: 'flex', alignItems: 'center', gap: 10, height: 54, padding: '0 6px 0 14px', borderRadius: 18, background: '#FFFFFF', textDecoration: 'none', color: '#6A747C', border: '1px solid #ECE7DC' }}>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#0F5C4D" strokeWidth={2} aria-hidden="true"><path d="M12 3l2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.6 6.6 19.5l1.2-6L3.3 9.3l6.1-.7z" /></svg>
        <span style={{ flex: 1, fontSize: 13.5 }}>اسأل مساعد كراج عن الأنسب لسيارتك</span>
        <span style={{ width: 42, height: 42, borderRadius: 14, background: '#0B1620', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#F2B33D" strokeWidth={2} aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5 11a7 7 0 0014 0M12 18v3" /></svg>
        </span>
      </a>
    </div>
  );
}
