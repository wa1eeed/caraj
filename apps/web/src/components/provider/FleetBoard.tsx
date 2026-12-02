'use client';

import { useState } from 'react';
import { Plate, type PlateType } from '@caraj/ui';

interface Driver { user_code: string; name: string; phone?: string; status: string; online?: boolean; licence_expires_on?: string }
interface Truck { id: string; plate_letters: string; plate_digits: string; kind: string; capacity: number; status: string }
interface Invite { id: string; name: string; phone: string; status: string; expires_at?: string }

const DSTATUS: Record<string, [string, string, string]> = {
  active: ['نشط', '#E3EFEA', '#0B4539'], pending_review: ['بانتظار الاعتماد', '#FDF1D6', '#6B4700'],
  invited: ['مدعو', '#E7EEFA', '#1D4A8C'], suspended: ['موقوف', '#FBE4DD', '#912018'], left: ['غادر', '#F0EEE8', '#34424C'],
};
const TSTATUS: Record<string, [string, string]> = { available: ['متاحة', '#F0EEE8'], on_trip: ['في رحلة', '#E3EFEA'], maintenance: ['صيانة', '#FBE4DD'] };
const KIND_AR: Record<string, string> = { hydraulic_flatbed: 'سطحة هيدروليك', enclosed_flatbed: 'سطحة مغلقة', double_deck_carrier: 'ناقلة طابقين', car_carrier: 'ناقلة سيارات', wheel_lift: 'ونش رفع', crane: 'ونش رفع', tow_truck: 'سطحة' };
const kindAr = (k: string) => KIND_AR[k] ?? k;
const th: React.CSSProperties = { textAlign: 'right', fontSize: 12, color: '#5A6670', fontWeight: 600, padding: '12px 14px', borderBottom: '1px solid #E6E4DE', background: '#FAFAF8', whiteSpace: 'nowrap' };
const td: React.CSSProperties = { padding: '12px 14px', borderBottom: '1px solid #F0EEE8', fontSize: 14 };
const plateType = (k: string): PlateType => (k?.includes('ناقلة') || k?.includes('سطحة') || k?.includes('ونش') ? 'truck' : 'truck');
const inp: React.CSSProperties = { height: 44, border: '1px solid #CFCBC0', borderRadius: 10, padding: '0 12px', fontFamily: 'inherit', fontSize: 14 };

export function FleetBoard({ drivers: initialDrivers, trucks, invites: initialInvites }: { drivers: Driver[]; trucks: Truck[]; invites: Invite[] }) {
  const [drivers, setDrivers] = useState(initialDrivers);
  const [invites, setInvites] = useState(initialInvites);
  const [form, setForm] = useState({ name: '', phone: '', nationalIdLast4: '' });
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [open, setOpen] = useState(false);

  const invite = async () => {
    setBusy(true); setMsg(null);
    try {
      const r = await fetch('/api/provider/fleet/invites', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(form) });
      const d = await r.json();
      if (r.ok) { setInvites((i) => [{ id: d.id, name: form.name, phone: form.phone, status: 'sent' }, ...i]); setForm({ name: '', phone: '', nationalIdLast4: '' }); setOpen(false); setMsg(`أُرسلت الدعوة لـ${form.name} (صالحة ${d.expiresInHours} ساعة)`); }
      else setMsg(d.error ?? 'تعذّر إرسال الدعوة');
    } finally { setBusy(false); }
  };
  const approve = async (userCode: string) => {
    setBusy(true); setMsg(null);
    try {
      const r = await fetch(`/api/provider/fleet/drivers/${userCode}/approve`, { method: 'POST' });
      const d = await r.json();
      if (r.ok) { setDrivers((ds) => ds.map((x) => (x.user_code === userCode ? { ...x, status: 'active' } : x))); setMsg('اعتُمد السائق ✓'); }
      else setMsg(d.error ?? 'تعذّر الاعتماد');
    } finally { setBusy(false); }
  };

  const expiringSoon = drivers.filter((d) => d.licence_expires_on && new Date(d.licence_expires_on).getTime() - Date.now() < 30 * 864e5).length;
  const kpis = [
    { t: 'الشاحنات', v: String(trucks.length), tone: false },
    { t: 'في رحلة الآن', v: String(trucks.filter((t) => t.status === 'on_trip').length), tone: false },
    { t: 'السائقون', v: String(drivers.filter((d) => d.status === 'active').length), tone: false },
    { t: 'رخص تنتهي خلال 30 يوماً', v: String(expiringSoon), tone: true },
  ];

  return (
    <div style={{ padding: '28px 32px', display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <div><h1 style={{ margin: 0, fontFamily: "'Readex Pro', sans-serif", fontSize: 28, fontWeight: 600 }}>السائقون والشاحنات</h1><p style={{ margin: '6px 0 0', color: '#5A6670' }}>الشاحنة المتاحة ونوعها يحددان الطلبات التي يمكن إسنادها لها.</p></div>
        <button onClick={() => setOpen((o) => !o)} style={{ height: 44, padding: '0 16px', borderRadius: 10, border: '1px solid #CFCBC0', background: '#FFFFFF', fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit' }}>+ دعوة سائق</button>
      </div>

      {msg ? <div style={{ fontSize: 13.5, color: '#0B4539', fontWeight: 600 }}>{msg}</div> : null}

      {open ? (
        <section style={{ background: '#FFFFFF', border: '1px solid #E6E4DE', borderRadius: 16, padding: 20, display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'flex-end' }}>
          <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 13, fontWeight: 600, color: '#34424C' }}>الاسم<input style={inp} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></label>
          <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 13, fontWeight: 600, color: '#34424C' }}>الجوال<input style={{ ...inp, textAlign: 'right' }} dir="ltr" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></label>
          <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 13, fontWeight: 600, color: '#34424C' }}>آخر 4 من الهوية<input style={{ ...inp, textAlign: 'right', width: 120 }} dir="ltr" value={form.nationalIdLast4} onChange={(e) => setForm({ ...form, nationalIdLast4: e.target.value })} /></label>
          <button onClick={invite} disabled={busy || !form.name || !form.phone} style={{ height: 44, padding: '0 18px', borderRadius: 10, border: 0, background: '#0F5C4D', color: '#FFFFFF', fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit', opacity: !form.name || !form.phone ? 0.6 : 1 }}>إرسال الدعوة</button>
        </section>
      ) : null}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(170px,1fr))', gap: 14 }}>
        {kpis.map((k) => (
          <div key={k.t} style={{ background: k.tone ? '#FDF1D6' : '#FFFFFF', border: `1px solid ${k.tone ? '#F0D9A0' : '#E6E4DE'}`, borderRadius: 14, padding: 16 }}>
            <span style={{ color: k.tone ? '#6B4700' : '#5A6670', fontSize: 13 }}>{k.t}</span>
            <div style={{ fontFamily: "'Readex Pro', sans-serif", fontSize: 28, fontWeight: 700, color: k.tone ? '#6B4700' : '#0E1B24' }}>{k.v}</div>
          </div>
        ))}
      </div>

      {invites.filter((i) => i.status === 'sent').length ? (
        <section style={{ background: '#FFFFFF', border: '1px solid #E6E4DE', borderRadius: 16, padding: 20, display: 'flex', flexDirection: 'column', gap: 10 }}>
          <h2 style={{ margin: 0, fontSize: 18 }}>دعوات معلّقة</h2>
          {invites.filter((i) => i.status === 'sent').map((i) => (
            <div key={i.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 14 }}><b>{i.name}</b><span dir="ltr" style={{ color: '#5A6670' }}>{i.phone}</span><span style={{ fontSize: 12, fontWeight: 700, borderRadius: 999, padding: '3px 10px', background: '#E7EEFA', color: '#1D4A8C' }}>دعوة مُرسلة</span></div>
          ))}
        </section>
      ) : null}

      <section style={{ background: '#FFFFFF', border: '1px solid #E6E4DE', borderRadius: 16, overflow: 'hidden' }}>
        <div style={{ padding: '18px 20px' }}><h2 style={{ margin: 0, fontSize: 18 }}>الشاحنات</h2></div>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead><tr>{['اللوحة', 'النوع', 'السعة', 'الحالة'].map((h) => <th key={h} style={th}>{h}</th>)}</tr></thead>
            <tbody>
              {trucks.map((t) => {
                const s = TSTATUS[t.status] ?? [t.status, '#F0EEE8'];
                return (
                  <tr key={t.id}>
                    <td style={td}><Plate letters={t.plate_letters} digits={t.plate_digits} type={plateType(t.kind)} width={120} /></td>
                    <td style={{ ...td, fontWeight: 600 }}>{kindAr(t.kind)}</td>
                    <td style={td}>{t.capacity > 1 ? `${t.capacity} مركبات` : 'مركبة واحدة'}</td>
                    <td style={td}><span style={{ fontSize: 12, fontWeight: 700, borderRadius: 999, padding: '3px 10px', background: s[1], color: '#34424C' }}>{s[0]}</span></td>
                  </tr>
                );
              })}
              {!trucks.length ? <tr><td style={td} colSpan={4}>لا شاحنات.</td></tr> : null}
            </tbody>
          </table>
        </div>
      </section>

      <section style={{ background: '#FFFFFF', border: '1px solid #E6E4DE', borderRadius: 16, overflow: 'hidden' }}>
        <div style={{ padding: '18px 20px' }}><h2 style={{ margin: 0, fontSize: 18 }}>السائقون</h2></div>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead><tr>{['المعرّف', 'الاسم', 'انتهاء الرخصة', 'الجوال', 'الحالة', ''].map((h, i) => <th key={i} style={th}>{h}</th>)}</tr></thead>
            <tbody>
              {drivers.map((d) => {
                const s = DSTATUS[d.status] ?? [d.status, '#F0EEE8', '#34424C'];
                return (
                  <tr key={d.user_code}>
                    <td style={{ ...td, fontFamily: "'Readex Pro', sans-serif" }} dir="ltr">{d.user_code}</td>
                    <td style={{ ...td, fontWeight: 600 }}>{d.name}</td>
                    <td style={td}>{d.licence_expires_on ?? '—'}</td>
                    <td style={td} dir="ltr">{d.phone ?? '—'}</td>
                    <td style={td}><span style={{ fontSize: 12, fontWeight: 700, borderRadius: 999, padding: '3px 10px', background: s[1], color: s[2] }}>{s[0]}{d.status === 'active' && d.online ? ' · متصل' : ''}</span></td>
                    <td style={td}>{d.status === 'pending_review' ? <button onClick={() => approve(d.user_code)} disabled={busy} style={{ height: 34, padding: '0 14px', borderRadius: 9, border: 0, background: '#0F5C4D', color: '#FFFFFF', fontWeight: 700, fontSize: 13, cursor: 'pointer', fontFamily: 'inherit' }}>اعتماد</button> : null}</td>
                  </tr>
                );
              })}
              {!drivers.length ? <tr><td style={td} colSpan={6}>لا سائقين بعد.</td></tr> : null}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
