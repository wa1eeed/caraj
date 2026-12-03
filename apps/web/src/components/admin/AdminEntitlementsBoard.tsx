'use client';

import { useState } from 'react';

interface PlanCell { enabled: boolean; limit: number | null }
interface Feature { key: string; name: string; module: string; type: string; plans: Record<string, PlanCell | null> }
interface Plan { key: string; name: string; list_price_minor?: string | number | null; per_order_fee_minor?: string | number | null; billing_period: string; tenants: number | string }
interface Addon { key: string; name: string; price_minor?: string | number | null; period: string; plans: string[]; active: boolean; active_count: number | string }
interface Eff { module: string; type: string; allowed: boolean; max: number | null; reason: string }
export interface Catalog { features: Feature[]; plans: Plan[]; addons: Addon[]; kpis: { features: number; limits: number; plans: number; tenantsOnPlans: number; activeAddons: number } }

const MODULE_AR: Record<string, string> = { transport: 'النقل', storage: 'التخزين', auction: 'المزادات', ownership: 'نقل ملكية', general: 'عام' };
const TYPE_AR: Record<string, [string, string, string]> = { boolean: ['تشغيل/إيقاف', '#E7EEFA', '#1D4A8C'], limit: ['حدّ', '#FDF1D6', '#6B4700'], monthly_limit: ['حدّ شهري', '#FDF1D6', '#6B4700'], metered: ['استهلاك', '#F3E8F7', '#6B2C85'] };
const sar = (m?: string | number | null) => (m != null && Number(m) > 0 ? `${Math.round(Number(m) / 100).toLocaleString('en-US')} ر.س` : null);
const PLAN_KEYS = ['basic', 'professional', 'enterprise'] as const;
const PLAN_AR: Record<string, string> = { basic: 'أساسية', professional: 'احترافية', enterprise: 'مؤسسات' };

function cell(c: PlanCell | null, type: string): string {
  if (!c || !c.enabled) return '—';
  if (type === 'boolean') return '✓';
  return c.limit == null ? 'غير محدود' : c.limit.toLocaleString('en-US');
}
const reasonMap: Record<string, [string, string, string]> = { ok: ['متاح', '#E3EFEA', '#0B4539'], module_inactive: ['الوحدة غير مفعّلة', '#FDF1D6', '#6B4700'], not_in_plan: ['خارج الخطة', '#F0EEE8', '#5A6670'] };

const th: React.CSSProperties = { textAlign: 'right', fontSize: 12, color: '#5A6670', fontWeight: 600, padding: '12px 14px', borderBottom: '1px solid #E6E4DE', background: '#FAFAF8', whiteSpace: 'nowrap' };
const td: React.CSSProperties = { padding: '12px 14px', borderBottom: '1px solid #F0EEE8', fontSize: 14, whiteSpace: 'nowrap' };
const card: React.CSSProperties = { background: '#FFFFFF', border: '1px solid #E6E4DE', borderRadius: 16, overflow: 'hidden' };

export function AdminEntitlementsBoard({ catalog, tenants, initialTenant, initialEffective }: { catalog: Catalog; tenants: string[]; initialTenant: string; initialEffective: Record<string, Eff> }) {
  const [tab, setTab] = useState<'feat' | 'plans' | 'addons' | 'tenant'>('feat');
  const [tenant, setTenant] = useState(initialTenant);
  const [eff, setEff] = useState<Record<string, Eff>>(initialEffective);
  const k = catalog.kpis;

  const pickTenant = async (code: string) => {
    setTenant(code);
    const r = await fetch(`/api/admin/entitlements/${code}`);
    if (r.ok) setEff((await r.json()).effective);
  };

  const TABS: [typeof tab, string][] = [['feat', 'سجل الميزات'], ['plans', 'الخطط'], ['addons', 'الإضافات'], ['tenant', 'تخصيص مستأجر']];
  const tabBtn = (on: boolean): React.CSSProperties => ({ height: 38, padding: '0 14px', borderRadius: 9, border: 0, fontFamily: 'inherit', fontSize: 14, fontWeight: 600, cursor: 'pointer', ...(on ? { background: '#0E1B24', color: '#FFFFFF' } : { background: 'transparent', color: '#34424C' }) });
  const KPIS: [string, string, string][] = [
    ['ميزات مسجّلة', String(k.features), `${k.limits} منها حدود أو استهلاك`],
    ['خطط', String(k.plans), `${k.tenantsOnPlans} مستأجراً`],
    ['إضافات نشطة', String(k.activeAddons), 'عبر كل المستأجرين'],
    ['إضافات متاحة', String(catalog.addons.filter((a) => a.active).length), 'في الكتالوج'],
  ];
  const effRows = Object.entries(eff).sort((a, b) => a[0].localeCompare(b[0]));

  return (
    <main style={{ padding: '28px 32px', display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 style={{ margin: 0, fontFamily: "'Readex Pro', sans-serif", fontSize: 28, fontWeight: 600 }}>محرك الصلاحيات والإضافات</h1>
          <p style={{ margin: '6px 0 0', color: '#5A6670' }}>مصدر واحد يحدد ما يملكه كل مستأجر: الخطط، والإضافات، والحدود، والتخصيصات اليدوية.</p>
        </div>
        <div role="tablist" style={{ display: 'flex', gap: 4, background: '#FFFFFF', border: '1px solid #E6E4DE', borderRadius: 12, padding: 4, flexWrap: 'wrap' }}>
          {TABS.map(([key, t]) => <button key={key} role="tab" aria-selected={tab === key} onClick={() => setTab(key)} style={tabBtn(tab === key)}>{t}</button>)}
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(200px,1fr))', gap: 12 }}>
        {KPIS.map(([t, v, s]) => (
          <div key={t} style={{ background: '#FFFFFF', border: '1px solid #E6E4DE', borderRadius: 16, padding: 16, display: 'flex', flexDirection: 'column', gap: 4 }}>
            <span style={{ color: '#5A6670', fontSize: 13 }}>{t}</span>
            <b style={{ fontFamily: "'Readex Pro', sans-serif", fontSize: 24, fontWeight: 600 }}>{v}</b>
            <span style={{ fontSize: 12.5, color: '#0B6B4F' }}>{s}</span>
          </div>
        ))}
      </div>

      {tab === 'feat' ? (
        <section style={card}>
          <div style={{ padding: '16px 18px', borderBottom: '1px solid #F0EEE8' }}><h2 style={{ margin: 0, fontSize: 17 }}>سجل الميزات</h2></div>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead><tr>{['المفتاح', 'الميزة', 'الوحدة', 'النوع', 'أساسية', 'احترافية', 'مؤسسات'].map((h) => <th key={h} style={th}>{h}</th>)}</tr></thead>
              <tbody>
                {catalog.features.map((f) => {
                  const [tl, tbg, tfg] = TYPE_AR[f.type] ?? [f.type, '#F0EEE8', '#34424C'];
                  return (
                    <tr key={f.key}>
                      <td style={{ ...td, textAlign: 'right', fontFamily: "'Readex Pro', sans-serif", fontSize: 12.5, color: '#34424C' }} dir="ltr">{f.key}</td>
                      <td style={{ ...td, fontWeight: 600 }}>{f.name}</td>
                      <td style={td}>{MODULE_AR[f.module] ?? f.module}</td>
                      <td style={td}><span style={{ fontSize: 12, fontWeight: 700, borderRadius: 999, padding: '3px 10px', background: tbg, color: tfg }}>{tl}</span></td>
                      {PLAN_KEYS.map((pk) => <td key={pk} style={td}>{cell(f.plans[pk], f.type)}</td>)}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      ) : null}

      {tab === 'plans' ? (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(280px,1fr))', gap: 14 }}>
          {catalog.plans.map((p) => {
            const hi = p.key === 'professional';
            const price = sar(p.list_price_minor) ?? (p.billing_period === 'contract' ? 'حسب العقد' : '—');
            const per = p.per_order_fee_minor ? `+ ${sar(p.per_order_fee_minor)} لكل طلب` : p.billing_period === 'monthly' ? 'شهرياً' : '';
            const lines = catalog.features.filter((f) => f.plans[p.key]?.enabled).slice(0, 5).map((f) => f.name);
            return (
              <section key={p.key} style={{ background: '#FFFFFF', borderRadius: 16, padding: 20, display: 'flex', flexDirection: 'column', gap: 10, border: hi ? '2px solid #0F5C4D' : '1px solid #E6E4DE' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <b style={{ fontFamily: "'Readex Pro', sans-serif", fontSize: 20, fontWeight: 600 }}>{p.name}</b>
                  {hi ? <span style={{ fontSize: 12, fontWeight: 700, borderRadius: 999, padding: '3px 10px', background: '#0F5C4D', color: '#FFFFFF' }}>الأكثر استخداماً</span> : null}
                </div>
                <div><b style={{ fontFamily: "'Readex Pro', sans-serif", fontSize: 28, fontWeight: 600 }}>{price}</b> <span style={{ color: '#5A6670', fontSize: 13 }}>{per}</span></div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6, borderTop: '1px solid #F0EEE8', paddingTop: 10 }}>
                  {lines.map((l) => <span key={l} style={{ fontSize: 13.5, display: 'flex', gap: 8, alignItems: 'center' }}><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#0F5C4D" strokeWidth={3} aria-hidden="true"><path d="M5 12l4 4 10-10" /></svg>{l}</span>)}
                </div>
                <span style={{ color: '#5A6670', fontSize: 13 }}>{p.tenants} مستأجر على هذه الخطة</span>
              </section>
            );
          })}
        </div>
      ) : null}

      {tab === 'addons' ? (
        <section style={card}>
          <div style={{ padding: '16px 18px', borderBottom: '1px solid #F0EEE8' }}><h2 style={{ margin: 0, fontSize: 17 }}>الإضافات المدفوعة</h2></div>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead><tr>{['الإضافة', 'المفتاح', 'متاحة لـ', 'السعر', 'مفعّلة لدى', 'الحالة'].map((h) => <th key={h} style={th}>{h}</th>)}</tr></thead>
              <tbody>
                {catalog.addons.map((a) => (
                  <tr key={a.key}>
                    <td style={{ ...td, fontWeight: 600 }}>{a.name}</td>
                    <td style={{ ...td, textAlign: 'right', fontFamily: "'Readex Pro', sans-serif", fontSize: 12.5, color: '#34424C' }} dir="ltr">{a.key}</td>
                    <td style={td}>{(a.plans ?? []).map((p) => PLAN_AR[p] ?? p).join(' · ') || 'الجميع'}</td>
                    <td style={td}>{sar(a.price_minor) ?? '—'}{a.period === 'monthly' && sar(a.price_minor) ? ' / شهر' : ''}</td>
                    <td style={td}>{a.active_count}</td>
                    <td style={td}><span style={{ fontSize: 12, fontWeight: 700, borderRadius: 999, padding: '3px 10px', ...(a.active ? { background: '#E3EFEA', color: '#0B4539' } : { background: '#F0EEE8', color: '#5A6670' }) }}>{a.active ? 'نشطة' : 'بعد الإطلاق'}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ) : null}

      {tab === 'tenant' ? (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 20, alignItems: 'flex-start' }}>
          <section style={{ ...card, flex: '999 1 560px', minWidth: 0 }}>
            <div style={{ padding: '16px 18px', display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap', borderBottom: '1px solid #F0EEE8' }}>
              <label style={{ display: 'flex', flexDirection: 'column', gap: 6, flex: 1, minWidth: 220, fontSize: 13, fontWeight: 600, color: '#34424C' }}>المستأجر
                <select value={tenant} onChange={(e) => void pickTenant(e.target.value)} style={{ height: 44, border: '1px solid #CFCBC0', borderRadius: 10, padding: '0 12px', fontFamily: 'inherit', fontSize: 14, background: '#FFFFFF' }}>
                  {tenants.map((t) => <option key={t} value={t}>{t}</option>)}
                </select>
              </label>
            </div>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead><tr>{['الميزة', 'النوع', 'الحد الفعّال', 'الحالة'].map((h) => <th key={h} style={th}>{h}</th>)}</tr></thead>
                <tbody>
                  {effRows.map(([feature, e]) => {
                    const [rl, rbg, rfg] = reasonMap[e.reason] ?? [e.reason, '#F0EEE8', '#5A6670'];
                    return (
                      <tr key={feature}>
                        <td style={{ ...td, textAlign: 'right', fontFamily: "'Readex Pro', sans-serif", fontSize: 12.5 }} dir="ltr">{feature}</td>
                        <td style={td}>{(TYPE_AR[e.type]?.[0]) ?? e.type}</td>
                        <td style={td}>{e.max == null ? (e.allowed ? 'غير محدود' : '—') : e.max.toLocaleString('en-US')}</td>
                        <td style={td}><span style={{ fontSize: 12, fontWeight: 700, borderRadius: 999, padding: '3px 10px', background: rbg, color: rfg }}>{rl}</span></td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
          <aside style={{ ...card, flex: '1 1 300px', minWidth: 0, padding: 18, display: 'flex', flexDirection: 'column', gap: 12 }}>
            <h2 style={{ margin: 0, fontSize: 17 }}>ترتيب حساب الصلاحية</h2>
            {[['1', 'الخطة', 'الحدود الأساسية للمستأجر.'], ['2', 'الإضافات', 'تُجمع فوق الخطة (+10 سائقين).'], ['3', 'التخصيص اليدوي', 'يتغلّب على ما سبق، بتاريخ انتهاء.'], ['4', 'الوحدات المفعّلة', 'ميزة وحدة غير مفعّلة تبقى مقفلة.']].map(([n, t, d]) => (
              <div key={n} style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
                <span style={{ width: 26, height: 26, borderRadius: '50%', background: '#0E1B24', color: '#FFFFFF', fontSize: 12, fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>{n}</span>
                <span style={{ display: 'flex', flexDirection: 'column' }}><b style={{ fontSize: 14 }}>{t}</b><span style={{ color: '#5A6670', fontSize: 13 }}>{d}</span></span>
              </div>
            ))}
            <div style={{ background: '#FDF6E7', border: '1px solid #F0D9A0', borderRadius: 12, padding: 12, fontSize: 13, lineHeight: 1.7 }}>أي تخصيص يُسجَّل في سجل التدقيق مع سببه وتاريخ انتهائه. عند تجاوز الحد يُعرض على المستأجر خيار الترقية بدل رسالة خطأ.</div>
          </aside>
        </div>
      ) : null}
    </main>
  );
}
