'use client';

import { useState } from 'react';

interface Connector { key: string; name: string; capability?: string; environment: string; status: string; key_suffix?: string | null; calls: number | string; ok_rate?: number | string | null; avg_ms?: number | string | null; routes?: string | null }
interface Policy { route: string; connector_key: string; rate_limit?: string | null; timeout_ms?: number | string; retries?: number | string; backoff?: string | null; fallback?: string | null; idempotency?: string | null }
interface Hook { id: string; vendor: string; type: string; signature_ok: boolean; received_at: string; processed_at?: string | null; error?: string | null }
interface Log { id: string; route: string; connector_key: string; status_code?: number | string; ok: boolean; duration_ms?: number | string | null; attempt?: number | string; created_at: string; tenant_name?: string | null }
interface Summary { callsToday: number; successRate: number | null; queued: number; awaitingSetup: number; connectors: number }
export interface IntegrationsData { connectors: Connector[]; policies: Policy[]; webhooks: Hook[]; logs: Log[]; summary: Summary }

const ENV_AR: Record<string, string> = { mock: 'وهمي', sandbox: 'اختبار', production: 'إنتاج' };
const statusBadge = (c: Connector): [string, string, string] => {
  if (c.status === 'disconnected') return ['بانتظار المفاتيح', '#FDF1D6', '#6B4700'];
  if (c.status === 'degraded') return ['متدهور', '#FBE4DD', '#912018'];
  if (c.environment === 'production') return ['متصل', '#E3EFEA', '#0B4539'];
  if (c.environment === 'sandbox') return ['تجريبي', '#E7EEFA', '#1D4A8C'];
  return ['وهمي', '#F0EEE8', '#34424C'];
};
const codeBadge = (code?: number | string): [string, string] => {
  const n = Number(code);
  if (n >= 200 && n < 300) return ['#E3EFEA', '#0B4539'];
  if (n === 429) return ['#FDF1D6', '#6B4700'];
  return ['#FBE4DD', '#912018'];
};
const ms = (v?: number | string | null) => (v == null ? '—' : Number(v) >= 1000 ? `${(Number(v) / 1000).toFixed(1)}s` : `${v}ms`);
const ago = (iso: string) => { const s = Math.floor((Date.now() - new Date(iso).getTime()) / 1000); return s < 60 ? `قبل ${Math.max(1, s)} ث` : s < 3600 ? `قبل ${Math.floor(s / 60)} د` : `قبل ${Math.floor(s / 3600)} س`; };
const clock = (iso: string) => new Date(iso).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit' });

const th: React.CSSProperties = { textAlign: 'right', fontSize: 12, color: '#5A6670', fontWeight: 600, padding: '12px 14px', borderBottom: '1px solid #E6E4DE', background: '#FAFAF8', whiteSpace: 'nowrap' };
const td: React.CSSProperties = { padding: '12px 14px', borderBottom: '1px solid #F0EEE8', fontSize: 14, whiteSpace: 'nowrap' };
const mono: React.CSSProperties = { fontFamily: "'Readex Pro', sans-serif", fontSize: 12.5 };
const card: React.CSSProperties = { background: '#FFFFFF', border: '1px solid #E6E4DE', borderRadius: 16, overflow: 'hidden' };

export function AdminIntegrationsBoard({ data }: { data: IntegrationsData }) {
  const [tab, setTab] = useState<'conn' | 'policy' | 'hooks' | 'log'>('conn');
  const s = data.summary;
  const TABS: [typeof tab, string][] = [['conn', 'الموصّلات'], ['policy', 'سياسات المسارات'], ['hooks', 'الويب هوك'], ['log', 'سجل الاستدعاءات']];
  const tabBtn = (on: boolean): React.CSSProperties => ({ height: 38, padding: '0 14px', borderRadius: 9, border: 0, fontFamily: 'inherit', fontSize: 14, fontWeight: 600, cursor: 'pointer', ...(on ? { background: '#0E1B24', color: '#FFFFFF' } : { background: 'transparent', color: '#34424C' }) });
  const KPIS: [string, string, string, string][] = [
    ['استدعاءات اليوم', s.callsToday.toLocaleString('en-US'), `عبر ${s.connectors} موصّلات`, '#5A6670'],
    ['نسبة النجاح', s.successRate != null ? `${s.successRate}%` : '—', 'الهدف 99%', '#0B6B4F'],
    ['في قائمة الانتظار', String(s.queued), 'ويب هوك تنتظر المعالجة', '#9A5B00'],
    ['بانتظار الإعداد', String(s.awaitingSetup), 'موصّلات تحتاج مفاتيح', '#9A5B00'],
  ];

  return (
    <main style={{ padding: '28px 32px', display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 style={{ margin: 0, fontFamily: "'Readex Pro', sans-serif", fontSize: 28, fontWeight: 600 }}>بوابة التكاملات (API Gateway)</h1>
          <p style={{ margin: '6px 0 0', color: '#5A6670' }}>نقطة عبور واحدة لكل الخدمات الخارجية: المفاتيح، وحدود المعدّل، وإعادة المحاولة، والسجل. تبديل أي مزوّد لا يمس منطق المنصة.</p>
        </div>
        <div role="tablist" style={{ display: 'flex', gap: 4, background: '#FFFFFF', border: '1px solid #E6E4DE', borderRadius: 12, padding: 4, flexWrap: 'wrap' }}>
          {TABS.map(([k, t]) => <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)} style={tabBtn(tab === k)}>{t}</button>)}
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(200px,1fr))', gap: 12 }}>
        {KPIS.map(([t, v, sub, col]) => (
          <div key={t} style={{ background: '#FFFFFF', border: '1px solid #E6E4DE', borderRadius: 16, padding: 16, display: 'flex', flexDirection: 'column', gap: 4 }}>
            <span style={{ color: '#5A6670', fontSize: 13 }}>{t}</span>
            <b style={{ fontFamily: "'Readex Pro', sans-serif", fontSize: 24, fontWeight: 600 }}>{v}</b>
            <span style={{ fontSize: 12.5, color: col }}>{sub}</span>
          </div>
        ))}
      </div>

      {tab === 'conn' ? (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(300px,1fr))', gap: 14 }}>
          {data.connectors.map((c) => {
            const [label, bg, fg] = statusBadge(c);
            const ab = c.name.replace(/[^A-Za-z]/g, '').slice(0, 2).toUpperCase() || c.key.slice(0, 2).toUpperCase();
            return (
              <section key={c.key} style={{ background: '#FFFFFF', border: '1px solid #E6E4DE', borderRadius: 16, padding: 18, display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <span style={{ width: 42, height: 42, borderRadius: 12, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: "'Readex Pro', sans-serif", fontWeight: 700, fontSize: 14, flexShrink: 0, background: '#0B1620', color: '#FFFFFF' }}>{ab}</span>
                  <span style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}><b style={{ fontSize: 15 }}>{c.name}</b><span style={{ color: '#5A6670', fontSize: 13, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{c.capability}</span></span>
                  <span style={{ fontSize: 12, fontWeight: 700, borderRadius: 999, padding: '3px 10px', background: bg, color: fg }}>{label}</span>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,minmax(0,1fr))', gap: 6, fontSize: 12.5 }}>
                  {[['النجاح', c.ok_rate != null ? `${c.ok_rate}%` : '—'], ['الاستجابة', ms(c.avg_ms)], ['طلبات/يوم', String(c.calls ?? 0)]].map(([t, v]) => (
                    <span key={t} style={{ display: 'flex', flexDirection: 'column', background: '#FAFAF8', borderRadius: 8, padding: '6px 8px' }}><span style={{ color: '#5A6670', fontSize: 11.5 }}>{t}</span><b dir="ltr" style={{ textAlign: 'right' }}>{v}</b></span>
                  ))}
                </div>
                {c.routes ? <span dir="ltr" style={{ ...mono, textAlign: 'right', color: '#34424C', background: '#F4F3EF', borderRadius: 8, padding: '6px 8px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{c.routes}</span> : null}
                <div style={{ display: 'flex', gap: 8 }}><button style={{ height: 38, flex: 1, borderRadius: 10, border: '1px solid #CFCBC0', background: '#FFFFFF', fontFamily: 'inherit', fontWeight: 600, fontSize: 13.5, cursor: 'pointer' }}>الإعدادات والمفاتيح</button><button style={{ height: 38, padding: '0 16px', borderRadius: 10, border: '1px solid #CFCBC0', background: '#FFFFFF', fontFamily: 'inherit', fontWeight: 600, fontSize: 13.5, cursor: 'pointer' }}>اختبار</button></div>
              </section>
            );
          })}
        </div>
      ) : null}

      {tab === 'policy' ? (
        <section style={card}>
          <div style={{ padding: '16px 18px' }}><h2 style={{ margin: 0, fontSize: 17 }}>سياسات البوابة لكل مسار</h2><p style={{ margin: '4px 0 0', color: '#5A6670', fontSize: 13 }}>كل استدعاء خارجي يمر عبر البوابة: مصادقة، وحد معدّل، وإعادة محاولة، ومفتاح منع التكرار، وتسجيل.</p></div>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead><tr>{['المسار الداخلي', 'المزوّد', 'حد المعدّل', 'مهلة', 'إعادة المحاولة', 'بديل عند التعطّل', 'منع التكرار'].map((h) => <th key={h} style={th}>{h}</th>)}</tr></thead>
              <tbody>
                {data.policies.map((p) => (
                  <tr key={p.route}>
                    <td style={{ ...td, ...mono, textAlign: 'right' }} dir="ltr">{p.route}</td>
                    <td style={td}>{p.connector_key}</td>
                    <td style={td}>{p.rate_limit ?? '—'}</td>
                    <td style={td}>{p.timeout_ms ? `${Math.round(Number(p.timeout_ms) / 1000)} ث` : '—'}</td>
                    <td style={td}>{Number(p.retries) > 0 ? `${p.retries}${p.backoff ? ` (${p.backoff})` : ''}` : 'لا'}</td>
                    <td style={td}>{p.fallback || '—'}</td>
                    <td style={td}>{p.idempotency ?? '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ) : null}

      {tab === 'hooks' ? (
        <section style={card}>
          <div style={{ padding: '16px 18px', display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}><h2 style={{ margin: 0, fontSize: 17 }}>الويب هوك الواردة</h2><span style={{ color: '#5A6670', fontSize: 13 }}>موقّعة ومتحقق منها، وتُعالج مرة واحدة</span></div>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead><tr>{['الحدث', 'المصدر', 'آخر استلام', 'الحالة'].map((h) => <th key={h} style={th}>{h}</th>)}</tr></thead>
              <tbody>
                {data.webhooks.map((h) => {
                  const [st, bg, fg] = !h.signature_ok ? ['توقيع غير صالح', '#FBE4DD', '#912018'] : h.processed_at ? ['تمت المعالجة', '#E3EFEA', '#0B4539'] : ['بانتظار المعالجة', '#FDF1D6', '#6B4700'];
                  return (
                    <tr key={h.id}>
                      <td style={{ ...td, ...mono, textAlign: 'right' }} dir="ltr">{h.type}</td>
                      <td style={td}>{h.vendor}</td>
                      <td style={td}>{ago(h.received_at)}</td>
                      <td style={td}><span style={{ fontSize: 12, fontWeight: 700, borderRadius: 999, padding: '3px 10px', background: bg, color: fg }}>{st}</span></td>
                    </tr>
                  );
                })}
                {!data.webhooks.length ? <tr><td style={{ ...td, textAlign: 'center', color: '#6A747C' }} colSpan={4}>لا ويب هوك بعد.</td></tr> : null}
              </tbody>
            </table>
          </div>
        </section>
      ) : null}

      {tab === 'log' ? (
        <section style={card}>
          <div style={{ padding: '16px 18px' }}><h2 style={{ margin: 0, fontSize: 17 }}>سجل الاستدعاءات</h2></div>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead><tr>{['الوقت', 'المعرّف', 'المسار', 'المزوّد', 'المستأجر', 'الحالة', 'المدة', 'محاولات'].map((h) => <th key={h} style={th}>{h}</th>)}</tr></thead>
              <tbody>
                {data.logs.map((l, i) => {
                  const [bg, fg] = codeBadge(l.status_code);
                  return (
                    <tr key={`${l.id}-${i}`}>
                      <td style={{ ...td, textAlign: 'right' }} dir="ltr">{clock(l.created_at)}</td>
                      <td style={{ ...td, ...mono, textAlign: 'right' }} dir="ltr">{l.id}</td>
                      <td style={{ ...td, textAlign: 'right', fontSize: 12.5 }} dir="ltr">{l.route}</td>
                      <td style={td}>{l.connector_key}</td>
                      <td style={td}>{l.tenant_name ?? '—'}</td>
                      <td style={td}><span style={{ fontSize: 12, fontWeight: 700, borderRadius: 999, padding: '3px 10px', background: bg, color: fg }}>{l.status_code}</span></td>
                      <td style={{ ...td, textAlign: 'right' }} dir="ltr">{ms(l.duration_ms)}</td>
                      <td style={td}>{l.attempt ?? 1}</td>
                    </tr>
                  );
                })}
                {!data.logs.length ? <tr><td style={{ ...td, textAlign: 'center', color: '#6A747C' }} colSpan={8}>لا استدعاءات بعد.</td></tr> : null}
              </tbody>
            </table>
          </div>
        </section>
      ) : null}
    </main>
  );
}
