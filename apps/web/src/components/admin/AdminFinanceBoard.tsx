'use client';
import { useState } from 'react';

export interface Transfer { order_code: string; amount_minor: string | number; service: string; payer_name: string | null; provider_name: string | null; created_at: string }
export interface Settlement { code?: string; provider_name?: string; net_minor?: string | number; status?: string; period_start?: string; period_end?: string }

const sar = (m: string | number) => (Number(m) / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const SERVICE_AR: Record<string, string> = { transport: 'نقل', storage: 'تخزين', assessment: 'تقدير', auction: 'مزاد', ownership: 'نقل ملكية' };
const DATE_AR = (iso: string) => new Date(iso).toLocaleDateString('ar-SA-u-nu-latn', { day: 'numeric', month: 'long' });

const CARD = { background: '#FFFFFF', border: '1px solid #E6E4DE', borderRadius: 16 } as const;
const TH = { textAlign: 'right' as const, fontSize: 13, color: '#5A6670', fontWeight: 600, padding: '12px 16px', borderBottom: '1px solid #E6E4DE', whiteSpace: 'nowrap' as const };
const TD = { padding: '12px 16px', borderBottom: '1px solid #EEECE6', fontSize: 14 } as const;
const CODE = { fontFamily: "'Readex Pro', sans-serif", letterSpacing: 0.5, fontWeight: 600 } as const;

export function AdminFinanceBoard({ transfers, settlements }: { transfers: Transfer[]; settlements: Settlement[] }) {
  const [rows, setRows] = useState(transfers);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function confirm(code: string) {
    if (busy) return;
    setBusy(code); setError(null);
    try {
      const res = await fetch(`/api/admin/money/payments/${code}/confirm-transfer`, { method: 'POST', headers: { 'content-type': 'application/json' }, credentials: 'include', body: '{}' });
      if (!res.ok) throw new Error((await res.json().catch(() => ({})))?.error ?? `HTTP ${res.status}`);
      setRows((r) => r.filter((t) => t.order_code !== code));
    } catch (e) { setError((e as Error).message); } finally { setBusy(null); }
  }

  const pendingTotal = rows.reduce((s, t) => s + Number(t.amount_minor), 0);

  return (
    <main style={{ padding: '28px 32px', display: 'flex', flexDirection: 'column', gap: 24 }}>
      <div>
        <h1 style={{ margin: 0, fontFamily: "'Readex Pro', sans-serif", fontSize: 28, fontWeight: 600 }}>المالية والتسويات</h1>
        <p style={{ margin: '6px 0 0', color: '#5A6670', fontSize: 14 }}>يدفع العميل للمنصة، ويبقى المبلغ معلّقاً حتى يؤكد المستلم التسليم، ثم يُحوَّل للمزوّد في التسوية الأسبوعية بعد خصم رسوم المنصة.</p>
      </div>

      {/* Bank transfers awaiting manual confirmation (interim payment method) */}
      <section style={{ ...CARD, padding: 0, overflow: 'hidden' }}>
        <div style={{ padding: '16px 20px', borderBottom: '1px solid #EEECE6', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            <b style={{ fontSize: 16 }}>تحويلات بنكية بانتظار التأكيد</b>
            <span style={{ fontSize: 12.5, color: '#6A747C' }}>طلبات اختارت الدفع بالتحويل البنكي. أكّدها بعد استلام المبلغ في حساب المنصة ليُحجز في الضمان ويستمر الطلب.</span>
          </div>
          {rows.length > 0 ? <span style={{ ...CODE, fontSize: 15, background: '#FDF1D6', color: '#6B4700', borderRadius: 999, padding: '6px 14px' }}>{sar(pendingTotal)} ر.س · {rows.length}</span> : null}
        </div>
        {error ? <div style={{ padding: '10px 20px', color: '#912018', fontSize: 13 }}>تعذّر التأكيد: {error}</div> : null}
        {rows.length === 0 ? (
          <div style={{ padding: '26px 20px', textAlign: 'center', color: '#6A747C', fontSize: 14 }}>لا تحويلات بانتظار التأكيد.</div>
        ) : (
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead><tr><th style={TH}>الطلب</th><th style={TH}>العميل</th><th style={TH}>الخدمة</th><th style={TH}>المزوّد</th><th style={TH}>المبلغ</th><th style={TH}>التاريخ</th><th style={TH} /></tr></thead>
            <tbody>
              {rows.map((t) => (
                <tr key={t.order_code}>
                  <td style={{ ...TD, ...CODE }} dir="ltr">{t.order_code}</td>
                  <td style={TD}>{t.payer_name ?? '—'}</td>
                  <td style={TD}>{SERVICE_AR[t.service] ?? t.service}</td>
                  <td style={TD}>{t.provider_name ?? '—'}</td>
                  <td style={{ ...TD, ...CODE }} dir="ltr">{sar(t.amount_minor)} ر.س</td>
                  <td style={{ ...TD, color: '#6A747C', fontSize: 13 }}>{DATE_AR(t.created_at)}</td>
                  <td style={{ ...TD, textAlign: 'left' }}>
                    <button onClick={() => confirm(t.order_code)} disabled={busy === t.order_code}
                      style={{ height: 36, padding: '0 16px', borderRadius: 10, border: 0, background: '#0F5C4D', color: '#FFFFFF', fontFamily: 'inherit', fontWeight: 600, fontSize: 13.5, cursor: busy ? 'default' : 'pointer', opacity: busy === t.order_code ? 0.6 : 1 }}>
                      {busy === t.order_code ? '…' : 'تأكيد استلام التحويل'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      {/* Weekly provider settlements */}
      <section style={{ ...CARD, padding: 0, overflow: 'hidden' }}>
        <div style={{ padding: '16px 20px', borderBottom: '1px solid #EEECE6', fontWeight: 700, fontSize: 16 }}>التسويات الأسبوعية للمزوّدين</div>
        {settlements.length === 0 ? (
          <div style={{ padding: '26px 20px', textAlign: 'center', color: '#6A747C', fontSize: 14 }}>لا تسويات بعد. تُبنى التسوية كل أحد من الطلبات المكتملة.</div>
        ) : (
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead><tr><th style={TH}>التسوية</th><th style={TH}>المزوّد</th><th style={TH}>الفترة</th><th style={TH}>الصافي المحوَّل</th><th style={TH}>الحالة</th></tr></thead>
            <tbody>
              {settlements.map((s, i) => (
                <tr key={s.code ?? i}>
                  <td style={{ ...TD, ...CODE }} dir="ltr">{s.code ?? '—'}</td>
                  <td style={TD}>{s.provider_name ?? '—'}</td>
                  <td style={{ ...TD, fontSize: 13, color: '#6A747C' }}>{s.period_start ? `${DATE_AR(String(s.period_start))} – ${DATE_AR(String(s.period_end))}` : '—'}</td>
                  <td style={{ ...TD, ...CODE }} dir="ltr">{s.net_minor != null ? `${sar(s.net_minor)} ر.س` : '—'}</td>
                  <td style={TD}>{s.status ?? '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </main>
  );
}
