'use client';

import { useState } from 'react';

interface ProviderRow { code: string; name: string; fee_model: string; status: string; modules: string[]; month_orders: number | string }
interface Pending { id: string; modules: string[]; fee_model: string; org_name: string; tenant_code: string }
export interface Overview {
  kpis: { ordersMonth: number; byService: Record<string, number>; providersActive: number; providersPending: number; companies: number; individuals: number; revenueMonth: number };
  providers: ProviderRow[];
  pending: Pending[];
}

const sar = (m: number) => `${Math.round(m / 100).toLocaleString('en-US')} ر.س`;
const MODULE_AR: Record<string, string> = { transport: 'نقل', storage: 'تخزين', auction: 'مزادات', ownership: 'نقل ملكية', assessment: 'تقدير' };
const FEE_AR: Record<string, string> = { per_order: 'لكل طلب', monthly: 'شهري', both: 'لكل طلب + شهري' };
const th: React.CSSProperties = { textAlign: 'right', fontSize: 13, color: '#5A6670', fontWeight: 600, padding: '12px 16px', borderBottom: '1px solid #E6E4DE', whiteSpace: 'nowrap' };
const td: React.CSSProperties = { padding: '14px 16px', borderBottom: '1px solid #EEECE6', fontSize: 14, whiteSpace: 'nowrap' };
const chip: React.CSSProperties = { display: 'inline-block', fontSize: 12, fontWeight: 600, padding: '4px 9px', borderRadius: 999, background: '#F0EEE8', color: '#34424C', marginInlineStart: 4 };

export function AdminOverviewBoard({ data }: { data: Overview }) {
  const [q, setQ] = useState('');
  const k = data.kpis;
  const by = k.byService;
  const providers = data.providers.filter((p) => !q || p.name.includes(q) || p.code.toLowerCase().includes(q.toLowerCase()));

  const card: React.CSSProperties = { background: '#FFFFFF', border: '1px solid #E6E4DE', borderRadius: 16, padding: 20, display: 'flex', flexDirection: 'column', gap: 8 };
  const num: React.CSSProperties = { fontFamily: "'Readex Pro', sans-serif", fontSize: 32, fontWeight: 700 };

  return (
    <main style={{ padding: '28px 32px', display: 'flex', flexDirection: 'column', gap: 24 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 style={{ margin: 0, fontFamily: "'Readex Pro', sans-serif", fontSize: 28, fontWeight: 600 }}>نظرة عامة على المنصة</h1>
          <p style={{ margin: '6px 0 0', color: '#5A6670' }}>هذا الشهر · كل المستأجرين</p>
        </div>
        <a href="/admin/providers" style={{ height: 44, padding: '0 16px', borderRadius: 10, background: '#0F5C4D', color: '#FFFFFF', fontWeight: 600, textDecoration: 'none', display: 'inline-flex', alignItems: 'center' }}>+ إضافة مزوّد</a>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(200px,1fr))', gap: 16 }}>
        <div style={card}><span style={{ color: '#5A6670', fontSize: 14 }}>طلبات هذا الشهر</span><span style={num}>{k.ordersMonth.toLocaleString('en-US')}</span><span style={{ color: '#0F5C4D', fontSize: 13, fontWeight: 600 }}>نقل {by.transport} · تخزين {by.storage} · مزاد {by.auction} · ملكية {by.ownership}</span></div>
        <div style={card}><span style={{ color: '#5A6670', fontSize: 14 }}>مزوّدون نشطون</span><span style={num}>{k.providersActive}</span><span style={{ color: '#5A6670', fontSize: 13 }}>{k.providersPending} بانتظار التفعيل</span></div>
        <div style={card}><span style={{ color: '#5A6670', fontSize: 14 }}>شركات عميلة</span><span style={num}>{k.companies}</span><span style={{ color: '#5A6670', fontSize: 13 }}>و {k.individuals.toLocaleString('en-US')} فرداً عبر التطبيق</span></div>
        <div style={{ ...card, background: '#0E1B24', color: '#FFFFFF', border: 0 }}><span style={{ color: '#A9B6BF', fontSize: 14 }}>إيرادات المنصة من المزوّدين</span><span style={{ ...num, color: '#F2B33D' }}>{sar(k.revenueMonth)}</span><span style={{ color: '#A9B6BF', fontSize: 13 }}>رسوم لكل طلب هذا الشهر</span></div>
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 20, alignItems: 'flex-start' }}>
        <section style={{ flex: '999 1 560px', minWidth: 0, background: '#FFFFFF', border: '1px solid #E6E4DE', borderRadius: 16, overflow: 'hidden' }}>
          <div style={{ padding: '18px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
            <h2 style={{ margin: 0, fontSize: 18 }}>المزوّدون والوحدات المفعّلة</h2>
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, border: '1px solid #CFCBC0', borderRadius: 10, padding: '0 12px', height: 40 }}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#5A6670" strokeWidth={2} aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" /></svg>
              <input aria-label="بحث" value={q} onChange={(e) => setQ(e.target.value)} placeholder="ابحث باسم المزوّد أو المعرّف" style={{ border: 0, outline: 'none', fontFamily: 'inherit', fontSize: 14, width: 200, background: 'transparent' }} />
            </label>
          </div>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead><tr>{['المعرّف', 'المزوّد', 'الوحدات', 'نموذج الرسوم', 'طلبات الشهر', 'الحالة'].map((h) => <th key={h} style={th}>{h}</th>)}</tr></thead>
              <tbody>
                {providers.map((p) => (
                  <tr key={p.code}>
                    <td style={{ ...td, textAlign: 'right', fontFamily: "'Readex Pro', sans-serif" }} dir="ltr">{p.code}</td>
                    <td style={{ ...td, fontWeight: 600 }}>{p.name}</td>
                    <td style={td}>{p.modules.length ? p.modules.map((m) => <span key={m} style={chip}>{MODULE_AR[m] ?? m}</span>) : <span style={{ color: '#9A5B00' }}>—</span>}</td>
                    <td style={td}>{p.status === 'active' ? (FEE_AR[p.fee_model] ?? p.fee_model) : '—'}</td>
                    <td style={td}>{Number(p.month_orders) || '—'}</td>
                    <td style={td}>{p.status === 'active' ? <span style={{ color: '#0B6B4F', fontWeight: 600 }}>● نشط</span> : <span style={{ color: '#9A5B00', fontWeight: 600 }}>● بانتظار التفعيل</span>}</td>
                  </tr>
                ))}
                {!providers.length ? <tr><td style={{ ...td, textAlign: 'center', color: '#6A747C' }} colSpan={6}>لا مزوّدين مطابقين.</td></tr> : null}
              </tbody>
            </table>
          </div>
        </section>

        <section style={{ flex: '1 1 300px', minWidth: 0, background: '#FFFFFF', border: '1px solid #E6E4DE', borderRadius: 16, padding: 20, display: 'flex', flexDirection: 'column', gap: 14 }}>
          <h2 style={{ margin: 0, fontSize: 18 }}>طلبات تسجيل بانتظارك</h2>
          {data.pending.length ? data.pending.map((p) => (
            <div key={p.id} style={{ display: 'flex', flexDirection: 'column', gap: 6, padding: 14, border: '1px solid #EEECE6', borderRadius: 12 }}>
              <span style={{ fontWeight: 600 }}>{p.org_name}</span>
              <span style={{ color: '#5A6670', fontSize: 13 }}>{p.modules.map((m) => MODULE_AR[m] ?? m).join(' + ')} · {FEE_AR[p.fee_model] ?? p.fee_model}</span>
              <div style={{ display: 'flex', gap: 8, marginTop: 6 }}>
                <a href="/admin/providers" style={{ height: 36, padding: '0 14px', borderRadius: 8, border: 0, background: '#0F5C4D', color: '#FFFFFF', fontFamily: 'inherit', fontWeight: 600, display: 'inline-flex', alignItems: 'center', textDecoration: 'none' }}>مراجعة</a>
              </div>
            </div>
          )) : <div style={{ color: '#6A747C', fontSize: 13.5 }}>لا طلبات تسجيل بانتظارك.</div>}
          <a href="/admin/providers" style={{ fontWeight: 600, fontSize: 14, color: '#0F5C4D', textDecoration: 'none' }}>عرض كل الطلبات ←</a>
        </section>
      </div>

      <section style={{ background: '#FFFFFF', border: '1px solid #E6E4DE', borderRadius: 16, padding: 20, display: 'flex', flexDirection: 'column', gap: 14 }}>
        <h2 style={{ margin: 0, fontSize: 18 }}>عزل بيانات المستأجرين</h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(220px,1fr))', gap: 12, color: '#34424C', fontSize: 14, lineHeight: 1.7 }}>
          <div style={{ background: '#F4F3EF', borderRadius: 12, padding: 14 }}><b>كل منشأة مستأجر مستقل</b><br />بياناتها وفريقها وفواتيرها معزولة بمعرّف المستأجر.</div>
          <div style={{ background: '#F4F3EF', borderRadius: 12, padding: 14 }}><b>المشاركة بالطلب فقط</b><br />يرى المزوّد بيانات المركبة والعميل الخاصة بالطلب المسند إليه فقط.</div>
          <div style={{ background: '#F4F3EF', borderRadius: 12, padding: 14 }}><b>الدخول المؤقت للدعم</b><br />دخول المشرف لحساب مستأجر يُسجَّل في سجل التدقيق.</div>
        </div>
      </section>
    </main>
  );
}
