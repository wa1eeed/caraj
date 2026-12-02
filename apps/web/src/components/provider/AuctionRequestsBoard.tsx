'use client';

import { useState } from 'react';
import { Plate, type PlateType } from '@caraj/ui';

interface Req { code: string; source: string; status: string; reserve_minor?: string | number; km?: number; condition_note?: string; needs_transport?: boolean; decline_reason?: string; vehicle_code?: string; make_text?: string; year?: number; plate_letters?: string; plate_digits?: string; plate_type?: string; seller_name?: string }
interface Event { id: string; title: string; status: string }

const STATUS: Record<string, [string, string, string]> = {
  new: ['جديد', '#FBE4E2', '#912018'], inspection_booked: ['موعد فحص مؤكد', '#E3EFEA', '#0B4539'],
  need_more_photos: ['بانتظار صور', '#FDF1D6', '#6B4700'], accepted: ['مقبول · جاهز للإدراج', '#E3EFEA', '#0B4539'],
  declined: ['تم الاعتذار', '#F0EEE8', '#5A6670'], listed: ['أُدرج', '#F3E8F7', '#6B2C85'], withdrawn: ['مسحوب', '#F0EEE8', '#5A6670'],
};
const SRC: Record<string, string> = { individual_app: 'فرد · التطبيق', company_consignment: 'شركة', provider_stock: 'مخزون المزوّد' };
const plateType = (t?: string): PlateType => (t === 'transport' ? 'transport' : t === 'truck' ? 'truck' : 'private');
const sar = (m?: string | number) => (m ? `${(Number(m) / 100).toLocaleString('en-US')} ر.س` : '—');

export function AuctionRequestsBoard({ initial, events }: { initial: Req[]; events: Event[] }) {
  const [reqs, setReqs] = useState(initial);
  const [sel, setSel] = useState<string | null>(initial[0]?.code ?? null);
  const [when, setWhen] = useState('السبت · 9:00 ص');
  const [reason, setReason] = useState('');
  const [eventId, setEventId] = useState(events.find((e) => e.status === 'scheduled')?.id ?? events[0]?.id ?? '');
  const [startSar, setStartSar] = useState('30000');
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const cur = reqs.find((r) => r.code === sel);

  const act = async (path: string, body?: unknown, patch?: Partial<Req>) => {
    if (!cur) return;
    setBusy(true); setMsg(null);
    try {
      const r = await fetch(`/api/provider/auctions/requests/${cur.code}/${path}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
      const d = await r.json();
      if (r.ok) { if (patch) setReqs((rs) => rs.map((x) => (x.code === cur.code ? { ...x, ...patch } : x))); setMsg(d.listingCode ? `أُدرج كلوت ${d.listingCode} (رقم ${d.lotNo})` : 'تم'); }
      else setMsg(d.error === 'reason_required' ? 'اكتب سبب الاعتذار' : d.error ?? 'تعذّر');
    } finally { setBusy(false); }
  };

  return (
    <div style={{ padding: '28px 32px', display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div><h1 style={{ margin: 0, fontFamily: "'Readex Pro', sans-serif", fontSize: 28, fontWeight: 600 }}>طلبات الأفراد والشركات</h1><p style={{ margin: '6px 0 0', color: '#5A6670' }}>راجع كل طلب إدراج: احجز موعد فحص، اطلب صوراً، اقبل ثم أدرجه كلوت في فعالية، أو اعتذر بسبب.</p></div>
      {msg ? <div style={{ fontSize: 13.5, color: '#0B4539', fontWeight: 600 }}>{msg}</div> : null}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 20, alignItems: 'flex-start' }}>
        <section style={{ flex: '1 1 380px', minWidth: 0, background: '#FFFFFF', border: '1px solid #E6E4DE', borderRadius: 16, overflow: 'hidden' }}>
          {reqs.map((r) => {
            const s = STATUS[r.status] ?? STATUS.new;
            return (
              <button key={r.code} onClick={() => { setSel(r.code); setMsg(null); }} style={{ width: '100%', border: 0, borderBottom: '1px solid #F0EEE8', fontFamily: 'inherit', color: '#0E1B24', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 14, padding: '16px 18px', background: r.code === sel ? '#F1F7F4' : '#FFFFFF', boxShadow: r.code === sel ? 'inset -3px 0 0 #0F5C4D' : 'none', textAlign: 'right' }}>
                <span style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 3, minWidth: 0 }}>
                  <b style={{ fontSize: 14 }}>{[r.make_text, r.year].filter(Boolean).join(' ') || r.vehicle_code}</b>
                  <span style={{ fontSize: 12, color: '#5A6670' }}>{r.seller_name} · {sar(r.reserve_minor)}</span>
                </span>
                <span style={{ fontSize: 12, fontWeight: 600, padding: '4px 10px', borderRadius: 999, whiteSpace: 'nowrap', background: s[1], color: s[2] }}>{s[0]}</span>
              </button>
            );
          })}
          {!reqs.length ? <div style={{ padding: 24, textAlign: 'center', color: '#6A747C' }}>لا طلبات.</div> : null}
        </section>

        {cur ? (
          <aside style={{ flex: '999 1 420px', minWidth: 0, background: '#FFFFFF', border: '1px solid #E6E4DE', borderRadius: 16, padding: 22, display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
              <div>
                <span dir="ltr" style={{ color: '#5A6670', fontFamily: "'Readex Pro', sans-serif" }}>{cur.code} · {cur.vehicle_code}</span>
                <h2 style={{ margin: '4px 0 0', fontSize: 20, fontFamily: "'Readex Pro', sans-serif", fontWeight: 600 }}>{[cur.make_text, cur.year].filter(Boolean).join(' ')}</h2>
                <span style={{ fontSize: 13.5, color: '#5A6670' }}>{cur.seller_name} · {SRC[cur.source] ?? cur.source}</span>
              </div>
              {cur.plate_letters ? <Plate letters={cur.plate_letters} digits={cur.plate_digits ?? ''} type={plateType(cur.plate_type)} width={110} /> : null}
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(130px,1fr))', gap: 10 }}>
              {[['السعر الاحتياطي', sar(cur.reserve_minor)], ['الحالة', cur.condition_note ?? '—'], ['العداد', cur.km ? `${cur.km.toLocaleString('en-US')} كم` : '—'], ['نقل', cur.needs_transport ? 'نعم' : 'لا']].map(([t, v]) => (
                <div key={t} style={{ background: '#FAFAF8', borderRadius: 10, padding: 10 }}><span style={{ color: '#5A6670', fontSize: 12.5 }}>{t}</span><br /><b style={{ fontSize: 14 }}>{v}</b></div>
              ))}
            </div>

            {cur.status === 'listed' ? (
              <div style={{ background: '#F3E8F7', color: '#6B2C85', borderRadius: 12, padding: 14, fontWeight: 600, fontSize: 14 }}>أُدرجت المركبة كلوت في المزاد.</div>
            ) : cur.status === 'declined' ? (
              <div style={{ background: '#F0EEE8', color: '#5A6670', borderRadius: 12, padding: 14, fontSize: 14 }}>تم الاعتذار{cur.decline_reason ? ` · ${cur.decline_reason}` : ''}.</div>
            ) : cur.status === 'accepted' ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10, borderTop: '1px solid #F0EEE8', paddingTop: 12 }}>
                <b style={{ fontSize: 14 }}>الإدراج كلوت</b>
                <select value={eventId} onChange={(e) => setEventId(e.target.value)} style={{ height: 42, border: '1px solid #CFCBC0', borderRadius: 10, padding: '0 10px', fontFamily: 'inherit', fontSize: 14 }}>
                  {events.map((e) => <option key={e.id} value={e.id}>{e.title}</option>)}
                </select>
                <label style={{ fontSize: 13, fontWeight: 600, color: '#34424C', display: 'flex', flexDirection: 'column', gap: 6 }}>سعر البداية (ر.س)<input value={startSar} onChange={(e) => setStartSar(e.target.value)} dir="ltr" style={{ height: 42, border: '1px solid #CFCBC0', borderRadius: 10, padding: '0 10px', fontFamily: 'inherit', fontSize: 14, textAlign: 'right' }} /></label>
                <button onClick={() => act('publish', { eventId, startMinor: Math.round(Number(startSar) * 100) }, { status: 'listed' })} disabled={busy || !eventId} style={{ height: 46, borderRadius: 10, border: 0, background: '#0F5C4D', color: '#FFFFFF', fontWeight: 700, fontSize: 14, cursor: 'pointer', fontFamily: 'inherit' }}>إدراج في الفعالية</button>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10, borderTop: '1px solid #F0EEE8', paddingTop: 12 }}>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                  <input value={when} onChange={(e) => setWhen(e.target.value)} style={{ height: 42, border: '1px solid #CFCBC0', borderRadius: 10, padding: '0 10px', fontFamily: 'inherit', fontSize: 13.5, flex: 1, minWidth: 180 }} />
                  <button onClick={() => act('inspect', { when }, { status: 'inspection_booked' })} disabled={busy} style={{ height: 42, padding: '0 14px', borderRadius: 10, border: 0, background: '#0B1620', color: '#FFFFFF', fontWeight: 700, fontSize: 13.5, cursor: 'pointer', fontFamily: 'inherit' }}>حجز موعد فحص</button>
                </div>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <button onClick={() => act('accept', undefined, { status: 'accepted' })} disabled={busy} style={{ height: 42, padding: '0 16px', borderRadius: 10, border: 0, background: '#0F5C4D', color: '#FFFFFF', fontWeight: 700, fontSize: 14, cursor: 'pointer', fontFamily: 'inherit' }}>قبول</button>
                  <button onClick={() => act('more-photos', undefined, { status: 'need_more_photos' })} disabled={busy} style={{ height: 42, padding: '0 14px', borderRadius: 10, border: '1px solid #CFCBC0', background: '#FFFFFF', color: '#34424C', fontWeight: 600, fontSize: 14, cursor: 'pointer', fontFamily: 'inherit' }}>طلب صور</button>
                </div>
                <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                  <input value={reason} onChange={(e) => setReason(e.target.value)} placeholder="سبب الاعتذار" style={{ height: 42, border: '1px solid #E8B4A8', borderRadius: 10, padding: '0 10px', fontFamily: 'inherit', fontSize: 13.5, flex: 1, minWidth: 180 }} />
                  <button onClick={() => act('decline', { reason }, { status: 'declined', decline_reason: reason })} disabled={busy} style={{ height: 42, padding: '0 14px', borderRadius: 10, border: '1px solid #E8B4A8', background: '#FFFFFF', color: '#912018', fontWeight: 700, fontSize: 14, cursor: 'pointer', fontFamily: 'inherit' }}>اعتذار</button>
                </div>
              </div>
            )}
          </aside>
        ) : null}
      </div>
    </div>
  );
}
