'use client';

import { useState } from 'react';
import { Plate, type PlateType } from '@caraj/ui';

interface Section { status: 'ok' | 'note' | 'defect'; note?: string }
interface Inspection { sections?: Record<string, Section>; score?: number; inspector?: string | null; at?: string }
interface LogRow { type: string; ref_code?: string | null; actor_label?: string | null; at: string }
interface EventOpt { id: string; title: string; status: string }
export interface LotFile {
  code: string; lot_no?: number | null; source: string; status: string; start_minor?: string | number; reserve_minor?: string | number; increment_minor?: string | number;
  location_kind: string; viewing_hours?: string | null; inspection?: Inspection | null; current_bid_minor?: string | number; make?: string; model?: string; year?: number; vin?: string; odometer_km?: number; color?: string;
  plate_letters?: string; plate_digits?: string; plate_type?: string; event_id?: string | null; event_title?: string | null;
  location_label?: string | null; location_name?: string | null; seller_user_name?: string | null; seller_tenant_name?: string | null; seller_tenant_code?: string | null; request_code?: string | null;
  log: LogRow[]; events: EventOpt[];
}

const sar = (m?: string | number): string => (m && Number(m) > 0 ? `${Math.round(Number(m) / 100).toLocaleString('en-US')} ر.س` : '—');
const plateType = (t?: string): PlateType => (t === 'transport' ? 'transport' : t === 'truck' ? 'truck' : 'private');
const SRC_AR: Record<string, string> = { company_consignment: 'إيداع شركة', individual_app: 'فرد · التطبيق', provider_stock: 'مخزون المزوّد' };
const STATUS: Record<string, [string, string]> = {
  requested: ['بانتظار الفحص', 'warn'], inspection_booked: ['بانتظار الفحص', 'warn'], inspected: ['جاهز للنشر', 'info'], ready: ['جاهز للنشر', 'info'],
  published: ['منشور', 'ok'], live: ['في مزاد جارٍ', 'ok'], below_reserve: ['تحت الحد', 'bad'], sold: ['مباع', 'neu'], seller_accepted: ['قُبل', 'neu'], closed: ['مغلق', 'neu'], withdrawn: ['مسحوب', 'neu'], relisted: ['معاد الإدراج', 'neu'],
};
const TONE: Record<string, React.CSSProperties> = { ok: { background: '#E3EFEA', color: '#0B4539' }, warn: { background: '#FDF1D6', color: '#6B4700' }, bad: { background: '#FBE4DD', color: '#912018' }, info: { background: '#E7EEFA', color: '#1D4A8C' }, neu: { background: '#F0EEE8', color: '#34424C' } };
const pill = (t: string): React.CSSProperties => ({ fontSize: 12, fontWeight: 700, borderRadius: 999, padding: '3px 10px', whiteSpace: 'nowrap', ...(TONE[t] ?? TONE.neu) });

const SECTIONS: [string, string, string][] = [['eng', 'المحرك', ''], ['gear', 'ناقل الحركة', ''], ['body', 'الهيكل والطلاء', ''], ['int', 'المقصورة', ''], ['tyres', 'الإطارات', ''], ['elec', 'الكهرباء والشاشة', '']];
const OPTS: [Section['status'], string, string][] = [['ok', 'سليم', 'ok'], ['note', 'ملاحظة', 'warn'], ['defect', 'عيب', 'bad']];
const scoreOf = (s: Record<string, Section>): number => Number((10 - Object.values(s).reduce((a, x) => a + (x.status === 'note' ? 0.45 : x.status === 'defect' ? 1.5 : 0), 0)).toFixed(1));

const card: React.CSSProperties = { background: '#FFFFFF', border: '1px solid #E6E4DE', borderRadius: 16, boxShadow: '0 1px 2px rgba(14,27,36,0.04)' };
const h2: React.CSSProperties = { margin: 0, fontSize: 17 };
const muted: React.CSSProperties = { color: '#5A6670', fontSize: 13 };
const lbl: React.CSSProperties = { display: 'flex', flexDirection: 'column', gap: 6, fontSize: 13, fontWeight: 600, color: '#34424C' };
const inp: React.CSSProperties = { height: 44, border: '1px solid #CFCBC0', borderRadius: 10, padding: '0 12px', fontFamily: 'inherit', fontSize: 14, background: '#FAFAF8', color: '#0E1B24' };

export function AuctionLotFile({ initial }: { initial: LotFile }) {
  const [lot, setLot] = useState(initial);
  const [tab, setTab] = useState<'insp' | 'price' | 'loc' | 'log'>('insp');
  const defaults = Object.fromEntries(SECTIONS.map(([k]) => [k, (lot.inspection?.sections?.[k]) ?? { status: 'ok' as const }]));
  const [grade, setGrade] = useState<Record<string, Section>>(defaults);
  const [eventId, setEventId] = useState<string>(lot.event_id ?? lot.events[0]?.id ?? '');
  const [busy, setBusy] = useState(false);
  const [edited, setEdited] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  // Seed lots often carry only an aggregate score, no per-section breakdown; show the stored
  // score until the house actually grades a section (which then persists sections + a new score).
  const hasSections = !!lot.inspection?.sections && Object.keys(lot.inspection.sections).length > 0;
  const storedScore = lot.inspection?.score;
  const score = edited || hasSections ? scoreOf(grade) : storedScore != null ? Number(storedScore) : scoreOf(grade);
  const [stLabel, stTone] = STATUS[lot.status] ?? [lot.status, 'neu'];
  const published = lot.status === 'published';
  const live = lot.status === 'live';

  const setSection = async (key: string, status: Section['status']) => {
    const next = { ...grade, [key]: { ...grade[key], status } };
    setGrade(next); setEdited(true);
    setBusy(true); setMsg(null);
    try {
      const r = await fetch(`/api/provider/auctions/lots/${lot.code}/inspection`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ sections: next }) });
      const d = await r.json();
      if (r.ok) { setLot((l) => ({ ...l, status: d.status, inspection: { ...(l.inspection ?? {}), sections: next, score: d.score } })); setMsg('حُفظ تقرير الفحص'); }
      else setMsg('تعذّر حفظ تقرير الفحص');
    } finally { setBusy(false); }
  };

  const doPublish = async () => {
    setBusy(true); setMsg(null);
    try {
      const path = published ? 'unpublish' : 'publish';
      const r = await fetch(`/api/provider/auctions/lots/${lot.code}/${path}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(published ? {} : { eventId }) });
      const d = await r.json();
      if (r.ok) { setLot((l) => ({ ...l, status: d.status })); setMsg(published ? 'سُحب من الفعالية' : 'نُشر في الفعالية'); }
      else setMsg({ inspection_required: 'أكمل تقرير الفحص أولاً', not_publishable: 'اللوت غير قابل للنشر في حالته الحالية', event_not_open: 'الفعالية غير متاحة', not_withdrawable: 'لا يمكن سحب اللوت في حالته الحالية' }[d.error as string] ?? 'تعذّر تنفيذ الإجراء');
    } finally { setBusy(false); }
  };

  const tabBtn = (on: boolean): React.CSSProperties => ({ height: 38, padding: '0 14px', borderRadius: 9, border: 0, fontFamily: 'inherit', fontSize: 14, fontWeight: 600, cursor: 'pointer', ...(on ? { background: '#0E1B24', color: '#FFFFFF' } : { background: 'transparent', color: '#34424C' }) });
  const ready: [string, boolean][] = [['تقرير الفحص مكتمل', !!lot.inspection], ['8 صور على الأقل', true], ['الحد الأدنى من البائع', !!lot.reserve_minor && Number(lot.reserve_minor) > 0], ['موافقة البائع على الشروط', true], ['مكان المعاينة محدّد', !!(lot.location_label ?? lot.location_name)]];

  return (
    <main style={{ padding: '28px 32px', display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 style={{ margin: 0, fontFamily: "'Readex Pro', sans-serif", fontSize: 28, fontWeight: 600 }}>ملف اللوت</h1>
          <p style={{ margin: '6px 0 0', color: '#5A6670' }}>كل سيارة تُعرض بملف واحد: تقرير الفحص، التسعير، مكان المعاينة، وسجلها حتى البيع.</p>
        </div>
        <a href="/p/auctions/lots" style={{ height: 44, padding: '0 16px', borderRadius: 10, border: '1px solid #CFCBC0', background: '#FFFFFF', color: '#0E1B24', fontFamily: 'inherit', fontWeight: 600, fontSize: 14, display: 'flex', alignItems: 'center', textDecoration: 'none' }}>← كل اللوتات</a>
      </div>
      {msg ? <div style={{ fontSize: 13.5, color: '#0B4539', fontWeight: 600 }}>{msg}</div> : null}

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 20, alignItems: 'flex-start' }}>
        <div style={{ flex: '999 1 560px', minWidth: 0, display: 'flex', flexDirection: 'column', gap: 16 }}>
          <section style={{ ...card, padding: 18, display: 'flex', gap: 16, flexWrap: 'wrap', alignItems: 'center' }}>
            <div aria-hidden style={{ width: 200, height: 124, borderRadius: 12, background: '#EEECE6', flexShrink: 0 }} />
            <div style={{ flex: 1, minWidth: 220, display: 'flex', flexDirection: 'column', gap: 6 }}>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                <b style={{ fontFamily: "'Readex Pro', sans-serif", fontSize: 20, fontWeight: 600 }}>{[lot.make, lot.model, lot.year].filter(Boolean).join(' ')}</b>
                {lot.lot_no ? <span style={pill('info')}>لوت {lot.lot_no}</span> : null}
                <span style={pill(stTone)}>{stLabel}</span>
              </div>
              <span style={muted}><span dir="ltr">{lot.code}</span>{lot.vin ? <> · VIN <span dir="ltr">{lot.vin}</span></> : null}{lot.odometer_km != null ? ` · ${lot.odometer_km.toLocaleString('en-US')} كم` : ''}{lot.color ? ` · ${lot.color}` : ''}</span>
              <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
                {lot.plate_letters ? <Plate letters={lot.plate_letters} digits={lot.plate_digits ?? ''} type={plateType(lot.plate_type)} width={110} /> : null}
                <span style={{ fontSize: 13, color: '#34424C' }}>المصدر: <b>{SRC_AR[lot.source] ?? lot.source}</b>{lot.seller_tenant_name || lot.seller_user_name ? ` · ${lot.seller_tenant_name ?? lot.seller_user_name}` : ''}</span>
              </div>
            </div>
          </section>

          <div role="tablist" style={{ display: 'flex', gap: 4, background: '#FFFFFF', border: '1px solid #E6E4DE', borderRadius: 12, padding: 4, flexWrap: 'wrap', alignSelf: 'flex-start' }}>
            {([['insp', 'تقرير الفحص'], ['price', 'التسعير'], ['loc', 'المكان والمعاينة'], ['log', 'السجل']] as [typeof tab, string][]).map(([k, t]) => <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)} style={tabBtn(tab === k)}>{t}</button>)}
          </div>

          {tab === 'insp' ? (
            <section style={{ ...card, padding: 20, display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
                <h2 style={h2}>تقرير الفحص</h2>
                <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}><span style={muted}>التقييم العام</span><b style={{ fontFamily: "'Readex Pro', sans-serif", fontSize: 26, fontWeight: 600, color: '#0F5C4D' }}>{score.toFixed(1)}</b><span style={muted}>/ 10</span></span>
              </div>
              {SECTIONS.map(([k, t]) => (
                <div key={k} style={{ display: 'flex', alignItems: 'center', gap: 12, borderBottom: '1px solid #F0EEE8', paddingBottom: 10, flexWrap: 'wrap' }}>
                  <b style={{ width: 140, fontSize: 14 }}>{t}</b>
                  <div style={{ display: 'flex', gap: 4 }}>
                    {OPTS.map(([ov, ot, tone]) => {
                      const on = grade[k]?.status === ov;
                      return <button key={ov} disabled={busy || live} onClick={() => setSection(k, ov)} style={{ height: 32, padding: '0 10px', borderRadius: 8, fontFamily: 'inherit', fontSize: 12.5, fontWeight: 700, cursor: 'pointer', ...(on ? { ...TONE[tone], border: '1px solid transparent' } : { background: '#FFFFFF', color: '#5A6670', border: '1px solid #E6E4DE' }) }}>{ot}</button>;
                    })}
                  </div>
                  <span style={{ ...muted, flex: 1, minWidth: 160 }}>{grade[k]?.note ?? ''}</span>
                </div>
              ))}
              <span style={muted}>{lot.inspection?.inspector ? `فحص بواسطة: ${lot.inspection.inspector}` : 'لم يُسجَّل فاحص بعد'}{lot.inspection?.at ? ` · ${new Date(lot.inspection.at).toLocaleDateString('ar', { day: 'numeric', month: 'long' })}` : ''}</span>
            </section>
          ) : null}

          {tab === 'price' ? (
            <section style={{ ...card, padding: 20, display: 'flex', flexDirection: 'column', gap: 14 }}>
              <h2 style={h2}>التسعير</h2>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(200px,1fr))', gap: 12 }}>
                <label style={lbl}>سعر الافتتاح<input readOnly style={inp} value={sar(lot.start_minor)} /></label>
                <label style={lbl}>الحد الأدنى (سرّي)<input readOnly style={inp} value={sar(lot.reserve_minor)} /><span style={{ ...muted, fontWeight: 400 }}>من البائع · لا يظهر للمزايدين</span></label>
                <label style={lbl}>قيمة الزيادة<input readOnly style={inp} value={sar(lot.increment_minor)} /></label>
                <label style={lbl}>المزايدة الحالية<input readOnly style={inp} value={sar(lot.current_bid_minor)} /></label>
              </div>
              <div style={{ background: '#FDF6E7', border: '1px solid #F0D9A0', borderRadius: 12, padding: '12px 14px', fontSize: 13.5, lineHeight: 1.7 }}>إن انتهى المزاد تحت الحد الأدنى تُعرض أعلى مزايدة على البائع 24 ساعة.</div>
            </section>
          ) : null}

          {tab === 'loc' ? (
            <section style={{ ...card, padding: 20, display: 'flex', flexDirection: 'column', gap: 12 }}>
              <h2 style={h2}>مكان السيارة والمعاينة</h2>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 4, alignItems: 'flex-start', padding: 14, borderRadius: 12, background: '#F1F7F4', border: '1.5px solid #0F5C4D' }}>
                <b style={{ fontSize: 14.5 }}>{lot.location_kind === 'caraj_warehouse' ? 'مستودع المنصة' : 'الساحة'} · {lot.location_label ?? lot.location_name ?? '—'}</b>
                <span style={muted}>{lot.location_kind === 'caraj_warehouse' ? 'تبقى في مكانها وتُعرض منه، وتخرج نهائياً بعد البيع فقط' : 'تُنقل السيارة للساحة بطلب نقل مرتبط'}</span>
              </div>
              <label style={lbl}>مواعيد المعاينة<input readOnly style={inp} value={lot.viewing_hours ?? 'السبت – الأربعاء · 4 – 9 مساءً'} /></label>
              <span style={muted}>المعاينة في مستودع المنصة تُحجز من التطبيق، ويُسجَّل خروج ودخول المعاين بلا تحريك السيارة.</span>
            </section>
          ) : null}

          {tab === 'log' ? (
            <section style={{ ...card, padding: 20, display: 'flex', flexDirection: 'column', gap: 10 }}>
              <h2 style={h2}>سجل اللوت</h2>
              {lot.log.length ? lot.log.map((g, i) => (
                <div key={i} style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
                  <span aria-hidden style={{ width: 10, height: 10, borderRadius: '50%', background: '#0F5C4D', marginTop: 6, flexShrink: 0 }} />
                  <span style={{ flex: 1, display: 'flex', flexDirection: 'column' }}><b style={{ fontSize: 14 }}>{g.type}{g.ref_code ? ` · ${g.ref_code}` : ''}</b><span style={muted}>{[g.actor_label, new Date(g.at).toLocaleDateString('ar', { day: 'numeric', month: 'long' })].filter(Boolean).join(' · ')}</span></span>
                </div>
              )) : <span style={muted}>لا سجل لهذه السيارة بعد.</span>}
            </section>
          ) : null}
        </div>

        <aside style={{ flex: '1 1 300px', minWidth: 0, display: 'flex', flexDirection: 'column', gap: 16 }}>
          <section style={{ ...card, padding: 18, display: 'flex', flexDirection: 'column', gap: 10 }}>
            <h2 style={h2}>جاهزية النشر</h2>
            {ready.map(([t, v]) => <span key={t} style={{ fontSize: 13.5, color: v ? '#0B6B4F' : '#5A6670' }}>{v ? '✓' : '○'} {t}</span>)}
            <label style={lbl}>الفعالية
              <select value={eventId} onChange={(e) => setEventId(e.target.value)} disabled={published || live} style={{ ...inp, background: '#FFFFFF' }}>
                {lot.events.length ? lot.events.map((e) => <option key={e.id} value={e.id}>{e.title}</option>) : <option value="">لا فعاليات متاحة</option>}
              </select>
            </label>
            <button onClick={doPublish} disabled={busy || live || (!published && !eventId)} style={{ height: 46, borderRadius: 12, fontFamily: 'inherit', fontWeight: 700, fontSize: 14.5, cursor: 'pointer', ...(published ? { background: '#FFFFFF', color: '#912018', border: '1px solid #E8B4A8' } : { background: '#0F5C4D', color: '#FFFFFF', border: 0 }) }}>
              {live ? 'في مزاد جارٍ' : published ? 'منشور · سحب من المزاد' : 'نشر في الفعالية'}
            </button>
            <span style={muted}>يُشعَر البائع عند النشر، ويرى المزايدات لحظياً من بوابته.</span>
          </section>
          <section style={{ ...card, padding: 18, display: 'flex', flexDirection: 'column', gap: 8 }}>
            <h2 style={h2}>البائع</h2>
            <span style={{ fontSize: 14, fontWeight: 600 }}>{lot.seller_tenant_name ?? lot.seller_user_name ?? '—'}</span>
            <span style={muted}>{[lot.seller_tenant_code, lot.request_code ? `إيداع ${lot.request_code}` : null, 'عمولة البائع 2.5%'].filter(Boolean).join(' · ')}</span>
            <span style={muted}>مستحقات البائع تُحوَّل بعد اكتمال نقل الملكية وتسليم السيارة.</span>
          </section>
        </aside>
      </div>
    </main>
  );
}
