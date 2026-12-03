'use client';

import { useState } from 'react';

interface DiffItem { field: string; before: string; after: string }
export interface AuditRow {
  seq: number; ref: string; at: string; actor_type: string; actor_label?: string | null; category: string; action: string;
  object_type?: string | null; object_ref?: string | null; result: string; reason?: string | null; details?: string | null;
  diff?: DiffItem[] | null; device?: string | null; hash_tail?: string | null; prev_hash_tail?: string | null; tenant_name?: string | null; tenant_code?: string | null;
}

const RESULT: Record<string, [string, string, string]> = {
  ok: ['نجح', '#E3EFEA', '#0B4539'], warn: ['تحذير', '#FDF1D6', '#6B4700'], denied: ['مرفوض', '#FBE4DD', '#912018'], error: ['خطأ', '#FBE4DD', '#912018'], info: ['نظام', '#E7EEFA', '#1D4A8C'],
};
const ACTION_AR: Record<string, string> = {
  'support.impersonate': 'دخول بصلاحية عرض نيابةً عن العميل', 'impersonation.start': 'دخول بصلاحية عرض نيابةً عن العميل',
  'claim.hold': 'حجز مبلغ مطالبة من المستحقات', 'role.change': 'تغيير صلاحية عضو', 'member.role_change': 'تغيير صلاحية عضو',
  'activation.approve': 'اعتماد تفعيل وحدة', 'module.approve': 'اعتماد تفعيل وحدة', 'auth.otp_wrong': 'رمز تحقق خاطئ', 'auth.otp_failed': 'رمز تحقق خاطئ',
  'auth.login_success': 'دخول ناجح', 'fee.update': 'تعديل رسوم المنصة', 'settlement.approve': 'اعتماد تسوية أسبوعية',
  'auth.rate_limited': 'حظر مؤقت بعد 5 محاولات', 'auth.lockout': 'حظر مؤقت بعد 5 محاولات', 'api_key.rotate': 'تدوير مفتاح API',
  'order.accept': 'قبول طلب نقل', 'order.decline': 'اعتذار عن طلب', 'bidder.block': 'إيقاف مزايد', 'bidder.unblock': 'إلغاء إيقاف مزايد',
  'lot.publish': 'نشر لوت في مزاد', 'lot.unpublish': 'سحب لوت من المزاد', 'auction.event.suspend': 'إيقاف فعالية مزاد', 'auction.event.reactivate': 'إعادة تفعيل فعالية',
};
const CATS: [string, string, string[]][] = [
  ['all', 'الكل', []], ['auth', 'الدخول', ['auth']], ['finance', 'المالية', ['finance', 'claims']],
  ['config', 'الإعدادات والصلاحيات', ['config', 'entitlement', 'role', 'api', 'data_export', 'privacy']], ['impersonation', 'الدخول النيابي', ['impersonation']],
];
const fmtTime = (iso: string) => new Date(iso).toLocaleString('en-GB', { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }).replace(',', '');
const splitActor = (label?: string | null): [string, string] => { const p = (label ?? '—').split(' · '); return [p[0] ?? '—', p.slice(1).join(' · ')]; };

const th: React.CSSProperties = { textAlign: 'right', fontSize: 12, color: '#5A6670', fontWeight: 600, padding: '12px 14px', borderBottom: '1px solid #E6E4DE', background: '#FAFAF8', whiteSpace: 'nowrap' };
const td: React.CSSProperties = { padding: '12px 14px', borderBottom: '1px solid #F0EEE8', fontSize: 14, whiteSpace: 'nowrap' };

export function AdminAuditLogBoard({ rows }: { rows: AuditRow[] }) {
  const [cat, setCat] = useState('all');
  const [sel, setSel] = useState(rows[0]?.seq ?? null);
  const group = CATS.find(([k]) => k === cat)?.[2] ?? [];
  const visible = cat === 'all' ? rows : rows.filter((r) => group.includes(r.category));
  const cur = rows.find((r) => r.seq === sel) ?? visible[0] ?? null;

  const tabBtn = (on: boolean): React.CSSProperties => ({ height: 38, padding: '0 14px', borderRadius: 9, border: 0, fontFamily: 'inherit', fontSize: 14, fontWeight: 600, cursor: 'pointer', ...(on ? { background: '#0E1B24', color: '#FFFFFF' } : { background: 'transparent', color: '#34424C' }) });

  return (
    <main style={{ padding: '28px 32px', display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div>
        <h1 style={{ margin: 0, fontFamily: "'Readex Pro', sans-serif", fontSize: 28, fontWeight: 600 }}>سجل التدقيق</h1>
        <p style={{ margin: '6px 0 0', color: '#5A6670' }}>كل إجراء حسّاس على المنصة: من، ماذا، متى، ومن أي جهاز.</p>
      </div>

      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
        <div role="tablist" style={{ display: 'flex', gap: 4, background: '#FFFFFF', border: '1px solid #E6E4DE', borderRadius: 12, padding: 4, flexWrap: 'wrap' }}>
          {CATS.map(([k, t]) => <button key={k} role="tab" aria-selected={cat === k} onClick={() => setCat(k)} style={tabBtn(cat === k)}>{t}</button>)}
        </div>
        <span style={{ flex: 1 }} />
        <button style={{ height: 40, padding: '0 14px', borderRadius: 10, border: '1px solid #DAD7CE', background: '#FFFFFF', fontFamily: 'inherit', fontWeight: 600, cursor: 'pointer' }}>تصدير CSV موقّع</button>
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 20, alignItems: 'flex-start' }}>
        <section style={{ flex: '999 1 620px', minWidth: 0, background: '#FFFFFF', border: '1px solid #E6E4DE', borderRadius: 16, overflow: 'hidden' }}>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead><tr>{['الوقت', 'المنفّذ', 'الإجراء', 'الكائن', 'المستأجر', 'النتيجة'].map((h) => <th key={h} style={th}>{h}</th>)}</tr></thead>
              <tbody>
                {visible.map((r) => {
                  const [who, role] = splitActor(r.actor_label);
                  const [rl, rbg, rfg] = RESULT[r.result] ?? [r.result, '#F0EEE8', '#34424C'];
                  return (
                    <tr key={r.seq} onClick={() => setSel(r.seq)} style={{ cursor: 'pointer', background: r.seq === sel ? '#F1F7F4' : undefined }}>
                      <td style={{ ...td }} dir="ltr">{fmtTime(r.at)}</td>
                      <td style={td}><span style={{ display: 'flex', flexDirection: 'column' }}><b style={{ fontSize: 13.5 }}>{who}</b><span style={{ color: '#5A6670', fontSize: 12 }}>{role}</span></span></td>
                      <td style={{ ...td, whiteSpace: 'normal', minWidth: 160 }}>{ACTION_AR[r.action] ?? r.action}</td>
                      <td style={{ ...td, fontWeight: 600 }} dir="ltr">{r.object_ref ?? '—'}</td>
                      <td style={td}>{r.tenant_name ?? '—'}</td>
                      <td style={td}><span style={{ fontSize: 12, fontWeight: 700, borderRadius: 999, padding: '3px 10px', background: rbg, color: rfg }}>{rl}</span></td>
                    </tr>
                  );
                })}
                {!visible.length ? <tr><td style={{ ...td, textAlign: 'center', color: '#6A747C' }} colSpan={6}>لا قيود في هذه الفئة.</td></tr> : null}
              </tbody>
            </table>
          </div>
        </section>

        {cur ? (
          <aside style={{ flex: '1 1 340px', minWidth: 0, background: '#FFFFFF', border: '1px solid #E6E4DE', borderRadius: 16, padding: 20, display: 'flex', flexDirection: 'column', gap: 12 }}>
            <span style={{ color: '#5A6670', fontSize: 13 }} dir="ltr">{cur.ref}</span>
            <h2 style={{ margin: 0, fontSize: 17 }}>{ACTION_AR[cur.action] ?? cur.action}</h2>
            {([['المنفّذ', cur.actor_label ?? '—'], ['الكائن', cur.object_ref ?? '—'], ['المستأجر', cur.tenant_name ?? '—'], ['الوقت', fmtTime(cur.at)], ['تفاصيل', cur.details ?? cur.reason ?? '—']] as [string, string][]).map(([t, v]) => (
              <div key={t} style={{ display: 'flex', justifyContent: 'space-between', gap: 10, fontSize: 13.5, borderBottom: '1px solid #F0EEE8', paddingBottom: 6 }}>
                <span style={{ color: '#5A6670' }}>{t}</span><b style={{ textAlign: 'left' }}>{v}</b>
              </div>
            ))}
            {cur.diff?.length ? (
              <>
                <b style={{ fontSize: 13.5 }}>التغيير</b>
                {cur.diff.map((x, i) => (
                  <div key={i} style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 13 }}>
                    <span style={{ color: '#5A6670' }}>{x.field}</span>
                    <span style={{ background: '#FBE4DD', color: '#912018', borderRadius: 8, padding: '6px 8px', textDecoration: 'line-through' }}>{x.before}</span>
                    <span style={{ background: '#E3EFEA', color: '#0B4539', borderRadius: 8, padding: '6px 8px' }}>{x.after}</span>
                  </div>
                ))}
              </>
            ) : null}
            <div style={{ background: '#F6F5F1', borderRadius: 12, padding: 12, fontSize: 12.5, lineHeight: 1.7, color: '#34424C' }}>السجل للإضافة فقط: لا يُعدَّل ولا يُحذف حتى من المشرف العام. كل قيد يحمل بصمة القيد السابق (سلسلة SHA-256) ويُحفظ 5 سنوات.</div>
            {cur.hash_tail ? <span style={{ color: '#5A6670', fontSize: 11.5 }} dir="ltr">hash …{cur.hash_tail} ← prev …{cur.prev_hash_tail ?? '0000'}</span> : null}
          </aside>
        ) : null}
      </div>
    </main>
  );
}
