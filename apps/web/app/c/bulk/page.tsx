import { Topbar, StatusPill, type PillTone } from '@caraj/ui';
import { apiGet } from '@/lib/api';
import { hrefFor } from '@/lib/routes';
import { ErrorBox } from '@/components/admin/AdminShell';

interface Batch { id: string; title?: string; service: string; rows_total: number; rows_valid: number; status: string; created_at: string }
interface Appr { id: string; subject: string; subject_code?: string; amount_minor?: string | number; steps: { seq: number; role: string; decision: string }[] }
const sar = (m?: string | number) => (m ? (Number(m) / 100).toLocaleString('en-US') : '—');
const BSTATUS: Record<string, { t: string; tone: PillTone }> = { validating: { t: 'تحقق', tone: 'warning' }, ready: { t: 'جاهزة', tone: 'success' }, awaiting_approval: { t: 'بانتظار الاعتماد', tone: 'warning' }, submitted: { t: 'مُرسلة', tone: 'info' }, partially_failed: { t: 'فشل جزئي', tone: 'danger' }, done: { t: 'مكتملة', tone: 'success' }, cancelled: { t: 'ملغاة', tone: 'neutral' } };
const ROLE_AR: Record<string, string> = { branch_manager: 'مدير الفرع', finance: 'المالية', cfo: 'المدير المالي' };
const TH = { textAlign: 'right' as const, fontSize: 13, color: '#5A6670', fontWeight: 600, padding: '12px 16px', borderBottom: '1px solid #E6E4DE' };
const TD = { padding: '12px 16px', borderBottom: '1px solid #EEECE6', fontSize: 14 } as const;

export default async function ClientBulkPage() {
  let batches: Batch[] = [];
  let approvals: Appr[] = [];
  let error: string | null = null;
  try { [batches, approvals] = await Promise.all([apiGet<Batch[]>('/company/bulk'), apiGet<Appr[]>('/company/approvals')]); } catch (e) { error = (e as Error).message; }
  return (
    <>
      <Topbar section="الطلبات" page="الطلبات الجماعية والاعتمادات" action="رفع ملف" resolveHref={hrefFor} />
      <main style={{ padding: '28px 32px', display: 'flex', flexDirection: 'column', gap: 20 }}>
        <h1 style={{ margin: 0, fontFamily: "'Readex Pro', sans-serif", fontSize: 28, fontWeight: 600 }}>الطلبات الجماعية والاعتمادات</h1>
        {error ? <ErrorBox message={error} /> : (
          <>
            {approvals.length ? (
              <section style={{ background: '#FFFFFF', border: '1px solid #E6E4DE', borderRadius: 16, overflow: 'hidden' }}>
                <div style={{ padding: '14px 20px', borderBottom: '1px solid #EEECE6', fontWeight: 700 }}>بانتظار اعتمادك</div>
                {approvals.map((a) => (
                  <div key={a.id} style={{ padding: '16px 20px', borderBottom: '1px solid #EEECE6', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                      <b style={{ fontSize: 14.5 }}>{a.subject_code ?? a.subject} · {sar(a.amount_minor)} ر.س</b>
                      <div style={{ display: 'flex', gap: 8 }}>{a.steps?.map((s) => <span key={s.seq} style={{ fontSize: 11.5, fontWeight: 700, borderRadius: 999, padding: '2px 9px', background: s.decision === 'approved' ? '#E3EFEA' : s.decision === 'rejected' ? '#FBE4E2' : '#FDF1D6', color: s.decision === 'approved' ? '#0B4539' : s.decision === 'rejected' ? '#912018' : '#6B4700' }}>{s.seq}. {ROLE_AR[s.role] ?? s.role}</span>)}</div>
                    </div>
                  </div>
                ))}
              </section>
            ) : null}
            <section style={{ background: '#FFFFFF', border: '1px solid #E6E4DE', borderRadius: 16, overflow: 'hidden' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead><tr>{['الدفعة', 'الخدمة', 'الصفوف', 'صالحة', 'الحالة'].map((h) => <th key={h} style={TH}>{h}</th>)}</tr></thead>
                <tbody>{batches.length === 0 ? <tr><td colSpan={5} style={{ ...TD, textAlign: 'center', color: '#6A747C' }}>لا دفعات بعد — ارفع ملفاً لإنشاء طلبات جماعية.</td></tr> : batches.map((b) => { const st = BSTATUS[b.status] ?? BSTATUS.validating; return (
                  <tr key={b.id}>
                    <td style={{ ...TD, fontWeight: 600 }}>{b.title ?? '—'}</td>
                    <td style={TD}>{b.service === 'transport' ? 'نقل' : b.service}</td>
                    <td style={TD} dir="ltr">{b.rows_total}</td>
                    <td style={TD} dir="ltr">{b.rows_valid}</td>
                    <td style={TD}><StatusPill toneName={st.tone}>{st.t}</StatusPill></td>
                  </tr>
                ); })}</tbody>
              </table>
            </section>
          </>
        )}
      </main>
    </>
  );
}
