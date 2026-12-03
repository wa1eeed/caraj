'use client';

import { useState } from 'react';

export interface Company { code: string; name: string; status: string; users: number | string; vehicles: number | string; spend_minor: string | number; credit_limit_minor?: string | number | null }
export interface Provider { code: string; name: string; status: string; fee_model: string; modules: string[]; open_claims: number | string }
export interface Individual { code: string; name: string; phone?: string | null; status: string; created_at: string; cars: number | string; orders: number | string; spend_minor: string | number }

const sar = (m?: string | number | null) => (m != null && Number(m) > 0 ? `${Math.round(Number(m) / 100).toLocaleString('en-US')} ر.س` : '—');
const thousandsK = (m?: string | number | null) => (m != null && Number(m) > 0 ? `${Math.round(Number(m) / 100 / 1000).toLocaleString('en-US')} ألف` : null);
const MODULE_AR: Record<string, string> = { transport: 'نقل', storage: 'تخزين', auction: 'مزادات', ownership: 'نقل ملكية', assessment: 'تقدير' };
const FEE_AR: Record<string, string> = { per_order: 'لكل طلب', monthly: 'شهري', both: 'لكل طلب + شهري' };
const AR_MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
const joined = (iso: string) => { const d = new Date(iso); return `${AR_MONTHS[d.getMonth()]} ${d.getFullYear()}`; };
const statusDot = (status: string, kind: 'tenant' | 'user'): [string, string] => {
  if (status === 'active') return ['نشط', '#0B6B4F'];
  if (status === 'pending') return [kind === 'user' ? 'بانتظار التحقق' : 'مراجعة المستندات', '#9A5B00'];
  if (status === 'suspended' || status === 'blocked') return [kind === 'user' ? 'موقوف · تحقق الهوية' : 'موقوف', '#912018'];
  if (status === 'not_started') return ['لم يبدأ', '#5A6670'];
  return [status, '#5A6670'];
};

const th: React.CSSProperties = { textAlign: 'right', fontSize: 12, color: '#5A6670', fontWeight: 600, padding: '12px 14px', borderBottom: '1px solid #E6E4DE', background: '#FAFAF8', whiteSpace: 'nowrap' };
const td: React.CSSProperties = { padding: '13px 14px', borderBottom: '1px solid #F0EEE8', fontSize: 14, whiteSpace: 'nowrap' };
const codeStyle: React.CSSProperties = { ...td, textAlign: 'right', fontFamily: "'Readex Pro', sans-serif" };
const chip: React.CSSProperties = { display: 'inline-block', fontSize: 12, fontWeight: 600, padding: '3px 9px', borderRadius: 999, background: '#F0EEE8', color: '#34424C', marginInlineStart: 4 };
const Status = ({ status, kind }: { status: string; kind: 'tenant' | 'user' }) => { const [l, c] = statusDot(status, kind); return <span style={{ color: c, fontWeight: 600 }}>● {l}</span>; };

export function AdminTenantsBoard({ companies, providers, individuals }: { companies: Company[]; providers: Provider[]; individuals: Individual[] }) {
  const [tab, setTab] = useState<'co' | 'pv' | 'ind'>('co');
  const [q, setQ] = useState('');
  const match = (name: string, code: string, phone?: string | null) => !q || name.includes(q) || code.toLowerCase().includes(q.toLowerCase()) || (phone ?? '').includes(q);

  const TABS: [typeof tab, string, number][] = [['co', 'الشركات العميلة', companies.length], ['pv', 'مزوّدو الخدمة', providers.length], ['ind', 'الأفراد', individuals.length]];
  const SUBS: Record<typeof tab, string> = { co: 'حسابات الشركات وحدودها الائتمانية ومستخدموها.', pv: 'المزوّدون ووحداتهم ومؤشرات جودتهم.', ind: 'مستخدمو التطبيق وسياراتهم وطلباتهم.' };
  const tabBtn = (on: boolean): React.CSSProperties => ({ height: 36, padding: '0 14px', borderRadius: 8, border: 0, fontFamily: 'inherit', fontSize: 13.5, fontWeight: 600, cursor: 'pointer', ...(on ? { background: '#0E1B24', color: '#FFFFFF' } : { background: 'transparent', color: '#34424C' }) });

  const Head = ({ cols }: { cols: string[] }) => <thead><tr>{cols.map((h) => <th key={h} style={th}>{h}</th>)}</tr></thead>;

  return (
    <main style={{ padding: '28px 32px', display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 style={{ margin: 0, fontFamily: "'Readex Pro', sans-serif", fontSize: 28, fontWeight: 600 }}>المستأجرون</h1>
          <p style={{ margin: '6px 0 0', color: '#5A6670' }}>{SUBS[tab]}</p>
        </div>
        <div role="tablist" style={{ display: 'flex', gap: 4, background: '#FFFFFF', border: '1px solid #E6E4DE', borderRadius: 12, padding: 4 }}>
          {TABS.map(([k, t, nn]) => <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)} style={tabBtn(tab === k)}>{t} <span style={{ opacity: 0.7 }}>{nn}</span></button>)}
        </div>
      </div>

      <section style={{ background: '#FFFFFF', border: '1px solid #E6E4DE', borderRadius: 16, overflow: 'hidden' }}>
        <div style={{ padding: '12px 16px', borderBottom: '1px solid #F0EEE8', display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
          <label style={{ display: 'flex', alignItems: 'center', gap: 8, border: '1px solid #DAD7CE', borderRadius: 10, padding: '0 12px', height: 40, flex: '1 1 240px', maxWidth: 360 }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#5A6670" strokeWidth={2} aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" /></svg>
            <input aria-label="بحث" value={q} onChange={(e) => setQ(e.target.value)} placeholder="الاسم أو المعرّف أو الجوال" style={{ border: 0, outline: 'none', fontFamily: 'inherit', fontSize: 14, flex: 1, minWidth: 0, background: 'transparent' }} />
          </label>
          <span style={{ flex: 1 }} />
          <button style={{ height: 40, padding: '0 14px', border: '1px solid #DAD7CE', borderRadius: 10, background: '#FFFFFF', fontFamily: 'inherit', fontWeight: 600, cursor: 'pointer' }}>تصدير</button>
        </div>
        <div style={{ overflowX: 'auto' }}>
          {tab === 'co' ? (
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <Head cols={['المعرّف', 'الشركة', 'المستخدمون', 'المركبات', 'الحساب', 'إنفاق الشهر', 'الحالة']} />
              <tbody>
                {companies.filter((c) => match(c.name, c.code)).map((c) => (
                  <tr key={c.code}>
                    <td style={codeStyle} dir="ltr">{c.code}</td>
                    <td style={{ ...td, fontWeight: 600 }}>{c.name}</td>
                    <td style={td}>{c.users}</td>
                    <td style={td}>{c.vehicles}</td>
                    <td style={td}>{thousandsK(c.credit_limit_minor) ? `آجل · ${thousandsK(c.credit_limit_minor)}` : 'دفع مسبق'}</td>
                    <td style={td}>{sar(c.spend_minor)}</td>
                    <td style={td}><Status status={c.status} kind="tenant" /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : tab === 'pv' ? (
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <Head cols={['المعرّف', 'المزوّد', 'الوحدات', 'مطالبات مفتوحة', 'نموذج الرسوم', 'الحالة']} />
              <tbody>
                {providers.filter((p) => match(p.name, p.code)).map((p) => (
                  <tr key={p.code}>
                    <td style={codeStyle} dir="ltr">{p.code}</td>
                    <td style={{ ...td, fontWeight: 600 }}>{p.name}</td>
                    <td style={td}>{p.modules.length ? p.modules.map((m) => <span key={m} style={chip}>{MODULE_AR[m] ?? m}</span>) : <span style={{ color: '#9A5B00' }}>—</span>}</td>
                    <td style={td}>{Number(p.open_claims) || 0}</td>
                    <td style={td}>{p.status === 'active' ? (FEE_AR[p.fee_model] ?? p.fee_model) : '—'}</td>
                    <td style={td}><Status status={p.status} kind="tenant" /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <Head cols={['المعرّف', 'الاسم', 'الجوال', 'السيارات', 'الطلبات', 'الإنفاق', 'انضم', 'الحالة']} />
              <tbody>
                {individuals.filter((u) => match(u.name, u.code, u.phone)).map((u) => (
                  <tr key={u.code}>
                    <td style={codeStyle} dir="ltr">{u.code}</td>
                    <td style={{ ...td, fontWeight: 600 }}>{u.name}</td>
                    <td style={{ ...td, textAlign: 'right' }} dir="ltr">{u.phone ?? '—'}</td>
                    <td style={td}>{u.cars}</td>
                    <td style={td}>{u.orders}</td>
                    <td style={td}>{sar(u.spend_minor)}</td>
                    <td style={td}>{joined(u.created_at)}</td>
                    <td style={td}><Status status={u.status} kind="user" /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          {((tab === 'co' && !companies.length) || (tab === 'pv' && !providers.length) || (tab === 'ind' && !individuals.length)) ? <div style={{ padding: 28, textAlign: 'center', color: '#6A747C' }}>لا مستأجرين.</div> : null}
        </div>
      </section>
    </main>
  );
}
