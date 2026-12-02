'use client';

import { useState } from 'react';

export interface Lot { code: string; source: string; status: string; reserve_minor?: string | number; location_kind: string; viewing_hours?: string | null; insp_score?: string | null; make?: string; model?: string; year?: number; event_title?: string | null; location_label?: string | null }
export interface LotKpis { active?: string | number; live?: string | number; company?: string | number; individual?: string | number; in_warehouse?: string | number; awaiting_inspection?: string | number }

type Tone = 'ok' | 'warn' | 'bad' | 'info' | 'pur' | 'neu';
const TONE: Record<Tone, React.CSSProperties> = {
  ok: { background: '#E3EFEA', color: '#0B4539' }, warn: { background: '#FDF1D6', color: '#6B4700' }, bad: { background: '#FBE4DD', color: '#912018' },
  info: { background: '#E7EEFA', color: '#1D4A8C' }, pur: { background: '#F3E8F7', color: '#6B2C85' }, neu: { background: '#F0EEE8', color: '#34424C' },
};
const pill = (t: Tone): React.CSSProperties => ({ fontSize: 12, fontWeight: 700, borderRadius: 999, padding: '3px 10px', whiteSpace: 'nowrap', ...TONE[t] });
const sar = (m?: string | number): string => (m && Number(m) > 0 ? `${Math.round(Number(m) / 100).toLocaleString('en-US')} ر.س` : '—');

const SRC: Record<string, [string, Tone]> = { company_consignment: ['إيداع شركة', 'info'], individual_app: ['فرد · التطبيق', 'pur'], provider_stock: ['مخزون المزوّد', 'neu'] };
// DB status → design bucket (filter key) + label + tone
const STATUS: Record<string, [string, string, Tone]> = {
  requested: ['insp', 'بانتظار الفحص', 'warn'], inspection_booked: ['insp', 'بانتظار الفحص', 'warn'],
  inspected: ['ready', 'جاهز للنشر', 'info'], ready: ['ready', 'جاهز للنشر', 'info'], published: ['ready', 'جاهز للنشر', 'info'],
  live: ['live', 'في مزاد جارٍ', 'ok'],
  below_reserve: ['below', 'تحت الحد · بانتظار البائع', 'bad'],
  sold: ['sold', 'مباع', 'neu'], seller_accepted: ['sold', 'مباع', 'neu'], closed: ['sold', 'مباع', 'neu'],
  relisted: ['other', 'معاد الإدراج', 'neu'], withdrawn: ['other', 'مسحوب', 'neu'],
};
const FILTERS: [string, string][] = [['all', 'الكل'], ['insp', 'بانتظار الفحص'], ['ready', 'جاهز للنشر'], ['live', 'في مزاد جارٍ'], ['below', 'بانتظار البائع'], ['sold', 'مباع']];

const th: React.CSSProperties = { textAlign: 'right', fontSize: 12, color: '#5A6670', fontWeight: 600, padding: '12px 14px', borderBottom: '1px solid #E6E4DE', background: '#FAFAF8', whiteSpace: 'nowrap' };
const td: React.CSSProperties = { padding: '12px 14px', borderBottom: '1px solid #F0EEE8', fontSize: 14, whiteSpace: 'nowrap' };

export function AuctionLotsBoard({ lots, kpis }: { lots: Lot[]; kpis: LotKpis }) {
  const [f, setF] = useState('all');
  const [src, setSrc] = useState('all');

  const K: { t: string; v: string; s: string }[] = [
    { t: 'لوتات نشطة', v: String(kpis.active ?? 0), s: `${kpis.live ?? 0} في مزاد جارٍ` },
    { t: 'إيداعات شركات', v: String(kpis.company ?? 0), s: 'تُعرض نيابةً' },
    { t: 'من أفراد التطبيق', v: String(kpis.individual ?? 0), s: 'طلبات إدراج' },
    { t: 'في مستودعات المنصة', v: String(kpis.in_warehouse ?? 0), s: 'تُعرض دون نقل' },
    { t: 'بانتظار الفحص', v: String(kpis.awaiting_inspection ?? 0), s: '' },
  ];

  const rows = lots.filter((l) => {
    const bucket = STATUS[l.status]?.[0] ?? 'other';
    return (f === 'all' || bucket === f) && (src === 'all' || l.source === src);
  });

  const chip = (on: boolean): React.CSSProperties => ({ height: 34, padding: '0 12px', borderRadius: 999, fontFamily: 'inherit', fontSize: 13, fontWeight: 600, cursor: 'pointer', ...(on ? { background: '#0E1B24', color: '#FFFFFF', border: '1px solid #0E1B24' } : { background: '#FFFFFF', color: '#34424C', border: '1px solid #CFCBC0' }) });

  return (
    <main style={{ padding: '28px 32px', display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div>
        <h1 style={{ margin: 0, fontFamily: "'Readex Pro', sans-serif", fontSize: 28, fontWeight: 600 }}>السيارات المعروضة (اللوتات)</h1>
        <p style={{ margin: '6px 0 0', color: '#5A6670' }}>كل سيارة من أي مصدر: إيداع شركة، طلب فرد، أو مخزونك. السيارة في مستودع المنصة تُعرض من مكانها.</p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(170px,1fr))', gap: 12 }}>
        {K.map((k) => (
          <div key={k.t} style={{ background: '#FFFFFF', border: '1px solid #E6E4DE', borderRadius: 16, padding: 16, display: 'flex', flexDirection: 'column', gap: 4 }}>
            <span style={{ color: '#5A6670', fontSize: 13 }}>{k.t}</span>
            <b style={{ fontFamily: "'Readex Pro', sans-serif", fontSize: 24, fontWeight: 600 }}>{k.v}</b>
            <span style={{ color: '#5A6670', fontSize: 13 }}>{k.s}</span>
          </div>
        ))}
      </div>

      <section style={{ background: '#FFFFFF', border: '1px solid #E6E4DE', borderRadius: 16, overflow: 'hidden' }}>
        <div style={{ padding: '14px 18px', display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center', borderBottom: '1px solid #F0EEE8' }}>
          {FILTERS.map(([k, t]) => <button key={k} onClick={() => setF(k)} style={chip(f === k)}>{t}</button>)}
          <span style={{ flex: 1 }} />
          <select value={src} onChange={(e) => setSrc(e.target.value)} style={{ height: 36, border: '1px solid #CFCBC0', borderRadius: 10, padding: '0 12px', fontFamily: 'inherit', fontSize: 14, background: '#FFFFFF', color: '#0E1B24' }}>
            <option value="all">كل المصادر</option>
            <option value="company_consignment">إيداع شركة</option>
            <option value="individual_app">فرد من التطبيق</option>
            <option value="provider_stock">مخزون المزوّد</option>
          </select>
        </div>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead><tr>{['اللوت', 'السيارة', 'المصدر', 'المكان', 'الفحص', 'الحد الأدنى', 'الفعالية', 'الحالة', ''].map((h, i) => <th key={i} style={th}>{h}</th>)}</tr></thead>
            <tbody>
              {rows.map((l) => {
                const [, srcLabel, srcTone] = ['', ...(SRC[l.source] ?? [l.source, 'neu' as Tone])] as [string, string, Tone];
                const [, stLabel, stTone] = STATUS[l.status] ?? ['other', l.status, 'neu' as Tone];
                return (
                  <tr key={l.code}>
                    <td style={td}><b dir="ltr">{l.code}</b></td>
                    <td style={td}><span style={{ display: 'flex', gap: 10, alignItems: 'center' }}><span aria-hidden style={{ width: 56, height: 38, borderRadius: 6, background: '#EEECE6', flexShrink: 0 }} /><b>{[l.make, l.model, l.year].filter(Boolean).join(' ')}</b></span></td>
                    <td style={td}><span style={pill(srcTone)}>{srcLabel}</span></td>
                    <td style={td}>{l.location_label ?? (l.location_kind === 'caraj_warehouse' ? 'مستودع المنصة' : 'الساحة')}</td>
                    <td style={td}>{l.insp_score ?? '—'}</td>
                    <td style={td}>{sar(l.reserve_minor)}</td>
                    <td style={td}>{l.event_title ?? '—'}</td>
                    <td style={td}><span style={pill(stTone)}>{stLabel}</span></td>
                    <td style={td}><a href={`/p/auctions/lots/${l.code}`} style={{ fontWeight: 700, color: '#0F5C4D' }}>فتح ←</a></td>
                  </tr>
                );
              })}
              {!rows.length ? <tr><td style={{ ...td, textAlign: 'center', color: '#6A747C' }} colSpan={9}>لا لوتات بهذا التصفية.</td></tr> : null}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}
