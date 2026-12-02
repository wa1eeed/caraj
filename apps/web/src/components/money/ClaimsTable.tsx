import { StatusPill, type PillTone } from '@caraj/ui';

export interface Claim {
  code: string;
  type: string;
  description: string;
  requested_minor: string | number;
  status: string;
  provider_response?: string | null;
  opened_at: string;
  deadline_at?: string | null;
  order_code: string;
  make?: string;
  model?: string;
  year?: number;
}
const sar = (m: string | number) => (Number(m) / 100).toLocaleString('en-US', { minimumFractionDigits: 2 });
const TYPE_AR: Record<string, string> = { damage: 'ضرر', delay: 'تأخير', loss: 'فقدان', other: 'أخرى' };
const STATUS: Record<string, { t: string; tone: PillTone }> = {
  new: { t: 'جديدة', tone: 'info' },
  awaiting_provider: { t: 'بانتظار المزوّد', tone: 'warning' },
  awaiting_decision: { t: 'بانتظار القرار', tone: 'warning' },
  decided: { t: 'صدر قرار', tone: 'info' },
  appealed: { t: 'استئناف', tone: 'purple' },
  closed: { t: 'مغلقة', tone: 'success' },
  rejected: { t: 'مرفوضة', tone: 'danger' },
  withdrawn: { t: 'مسحوبة', tone: 'neutral' },
};
const TH = { textAlign: 'right' as const, fontSize: 13, color: '#5A6670', fontWeight: 600, padding: '12px 16px', borderBottom: '1px solid #E6E4DE' };
const TD = { padding: '12px 16px', borderBottom: '1px solid #EEECE6', fontSize: 14 } as const;

export function ClaimsTable({ rows, hrefBase }: { rows: Claim[]; hrefBase: string }) {
  if (rows.length === 0) return <div style={{ background: '#FFFFFF', border: '1px solid #E6E4DE', borderRadius: 16, padding: 28, textAlign: 'center', color: '#6A747C' }}>لا مطالبات.</div>;
  return (
    <div style={{ background: '#FFFFFF', border: '1px solid #E6E4DE', borderRadius: 16, overflow: 'hidden' }}>
      <table style={{ width: '100%', borderCollapse: 'collapse' }}>
        <thead><tr>{['المطالبة', 'الطلب', 'المركبة', 'النوع', 'المبلغ', 'الحالة'].map((h) => <th key={h} style={TH}>{h}</th>)}</tr></thead>
        <tbody>
          {rows.map((c) => {
            const st = STATUS[c.status] ?? STATUS.new;
            return (
              <tr key={c.code}>
                <td style={TD}><a href={`${hrefBase}/${c.code}`} dir="ltr" style={{ fontFamily: "'Readex Pro', sans-serif", letterSpacing: 1, color: '#0F5C4D', textDecoration: 'none' }}>{c.code}</a></td>
                <td style={TD}><span dir="ltr" style={{ fontFamily: "'Readex Pro', sans-serif" }}>{c.order_code}</span></td>
                <td style={TD}>{[c.make, c.model, c.year].filter(Boolean).join(' ')}</td>
                <td style={TD}>{TYPE_AR[c.type] ?? c.type}</td>
                <td style={{ ...TD, fontFamily: "'Readex Pro', sans-serif" }}>{sar(c.requested_minor)} ر.س</td>
                <td style={TD}><StatusPill toneName={st.tone}>{st.t}</StatusPill></td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
