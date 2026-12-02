'use client';

import { useState } from 'react';

export interface Customer {
  ref: string;
  kind: 'registered_company' | 'external_company' | 'individual' | 'app_individual';
  name: string;
  contact_name?: string;
  phone?: string;
  notes?: string;
  cr_verified: boolean;
  phone_verified: boolean;
  invite_status: 'none' | 'sent' | 'joined';
  cars: string | number;
  due_minor: string | number;
}

type Tone = 'ok' | 'warn' | 'bad' | 'info' | 'pur' | 'neu';
const TONE: Record<Tone, [string, string]> = {
  ok: ['#E3EFEA', '#0B4539'], warn: ['#FDF1D6', '#6B4700'], bad: ['#FBE4DD', '#912018'],
  info: ['#E7EEFA', '#1D4A8C'], pur: ['#F3E8F7', '#6B2C85'], neu: ['#F0EEE8', '#34424C'],
};
const pill = (t: Tone): React.CSSProperties => ({ fontSize: 12, fontWeight: 700, borderRadius: 999, padding: '3px 10px', whiteSpace: 'nowrap', background: TONE[t][0], color: TONE[t][1] });
const TY: Record<Customer['kind'], [string, Tone]> = {
  registered_company: ['شركة مسجّلة', 'ok'], external_company: ['شركة غير مسجّلة', 'warn'],
  individual: ['فرد (يدوي)', 'pur'], app_individual: ['فرد · التطبيق', 'info'],
};
const J: Record<string, [string, Tone]> = { joined: ['مسجّل', 'ok'], sent: ['دعوة مُرسلة', 'info'], none: ['لم يُدعَ', 'neu'] };
const sar = (m: string | number) => (Number(m) / 100 > 0 ? `${(Number(m) / 100).toLocaleString('en-US')} ر.س` : '—');
const ver = (c: Customer) => (c.cr_verified ? 'واثق ✓' : c.phone_verified ? 'رمز تحقق ✓' : 'لم يُتحقق');

const FILTERS: [string, string][] = [['all', 'الكل'], ['registered_company', 'الشركات المسجّلة'], ['external_company', 'غير المسجّلة'], ['individual', 'الأفراد']];

export function CustomerDirectory({ customers }: { customers: Customer[] }) {
  const [f, setF] = useState('all');
  const [selRef, setSelRef] = useState(customers[0]?.ref);
  const [invited, setInvited] = useState<Record<string, boolean>>({});
  const [busy, setBusy] = useState(false);

  const vis = customers.filter((c) => f === 'all' || c.kind === f || (f === 'individual' && c.kind === 'app_individual'));
  const sel = customers.find((c) => c.ref === selRef) ?? vis[0];
  const effStatus = (c: Customer) => (invited[c.ref] && c.invite_status === 'none' ? 'sent' : c.invite_status);

  const invite = async () => {
    if (!sel) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/provider/customers/${sel.ref}/invite`, { method: 'POST' });
      if (res.ok) setInvited((p) => ({ ...p, [sel.ref]: true }));
    } finally {
      setBusy(false);
    }
  };

  const canInvite = sel && effStatus(sel) === 'none' && (sel.kind === 'external_company' || sel.kind === 'individual');
  const sentNow = sel ? invited[sel.ref] : false;

  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 20, alignItems: 'flex-start' }}>
      <section style={{ flex: '999 1 560px', minWidth: 0, overflow: 'hidden', background: '#FFFFFF', border: '1px solid #E6E4DE', borderRadius: 16 }}>
        <div style={{ padding: '14px 18px', display: 'flex', gap: 6, flexWrap: 'wrap', borderBottom: '1px solid #F0EEE8' }}>
          {FILTERS.map(([k, t]) => (
            <button key={k} onClick={() => setF(k)} style={{ height: 34, padding: '0 12px', borderRadius: 999, fontFamily: 'inherit', fontSize: 13, fontWeight: 600, cursor: 'pointer', ...(f === k ? { background: '#0E1B24', color: '#FFFFFF', border: '1px solid #0E1B24' } : { background: '#FFFFFF', color: '#34424C', border: '1px solid #CFCBC0' }) }}>{t}</button>
          ))}
        </div>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead><tr>{['العميل', 'النوع', 'التحقق', 'مركبات لديك', 'مستحق', 'في كراج'].map((h) => (
              <th key={h} style={{ textAlign: 'right', fontSize: 12, color: '#5A6670', fontWeight: 600, padding: '12px 14px', borderBottom: '1px solid #E6E4DE', background: '#FAFAF8', whiteSpace: 'nowrap' }}>{h}</th>
            ))}</tr></thead>
            <tbody>
              {vis.map((c) => {
                const js = effStatus(c);
                return (
                  <tr key={c.ref} onClick={() => setSelRef(c.ref)} style={{ cursor: 'pointer', ...(c.ref === selRef ? { background: '#F1F7F4' } : {}) }}>
                    <td style={td}><b>{c.name}</b><br /><span style={{ color: '#5A6670', fontSize: 13 }} dir="ltr">{c.ref}</span></td>
                    <td style={td}><span style={pill(TY[c.kind][1])}>{TY[c.kind][0]}</span></td>
                    <td style={td}>{ver(c)}</td>
                    <td style={td}>{String(c.cars)}</td>
                    <td style={td}>{sar(c.due_minor)}</td>
                    <td style={td}><span style={pill(J[js][1])}>{J[js][0]}</span></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {sel ? (
        <aside style={{ flex: '1 1 320px', minWidth: 0, padding: 20, display: 'flex', flexDirection: 'column', gap: 10, background: '#FFFFFF', border: '1px solid #E6E4DE', borderRadius: 16 }}>
          <b style={{ fontFamily: "'Readex Pro', sans-serif", fontSize: 18, fontWeight: 600 }}>{sel.name}</b>
          <span style={{ color: '#5A6670', fontSize: 13 }}>{[sel.contact_name, sel.phone].filter(Boolean).join(' · ')}</span>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2,minmax(0,1fr))', gap: 8 }}>
            <div style={{ background: '#FAFAF8', borderRadius: 10, padding: 10 }}><span style={{ color: '#5A6670', fontSize: 13 }}>مركبات لديك</span><br /><b>{String(sel.cars)}</b></div>
            <div style={{ background: '#FAFAF8', borderRadius: 10, padding: 10 }}><span style={{ color: '#5A6670', fontSize: 13 }}>مستحق</span><br /><b>{sar(sel.due_minor)}</b></div>
          </div>
          {sel.notes ? <span style={{ color: '#5A6670', fontSize: 13, lineHeight: 1.7 }}>{sel.notes}</span> : null}
          <a href={`/p/transport/new?customer=${sel.ref}`} style={{ height: 44, padding: '0 18px', borderRadius: 10, background: '#0F5C4D', color: '#FFFFFF', fontWeight: 700, fontSize: 14, display: 'flex', alignItems: 'center', justifyContent: 'center', textDecoration: 'none' }}>طلب جديد لهذا العميل</a>
          {canInvite || sentNow ? (
            <button onClick={invite} disabled={busy || sentNow} style={{ height: 44, padding: '0 16px', borderRadius: 10, border: '1px solid #CFCBC0', background: '#FFFFFF', color: '#0E1B24', fontFamily: 'inherit', fontWeight: 600, fontSize: 14, cursor: sentNow ? 'default' : 'pointer' }}>{sentNow ? '✓ أُرسلت الدعوة' : 'إرسال دعوة للانضمام إلى كراج'}</button>
          ) : null}
        </aside>
      ) : null}
    </div>
  );
}

const td: React.CSSProperties = { padding: '12px 14px', borderBottom: '1px solid #F0EEE8', fontSize: 14, whiteSpace: 'nowrap' };
