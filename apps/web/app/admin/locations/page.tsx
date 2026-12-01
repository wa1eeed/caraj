import { Topbar, StatusPill, type PillTone } from '@caraj/ui';
import { apiGet } from '@/lib/api';
import { hrefFor } from '@/lib/routes';
import { ErrorBox } from '@/components/admin/AdminShell';

interface Loc {
  id: string;
  type: string;
  name: string;
  district?: string | null;
  city?: string | null;
  owner?: string | null;
  hours?: Record<string, [string, string]> | null;
  capacity?: number | null;
  status: string;
}
const TYPE_AR: Record<string, string> = { warehouse: 'مستودع', assessment_centre: 'مركز تقدير أضرار', workshop: 'ورشة', auction_yard: 'ساحة مزاد', other: 'أخرى' };
const STATUS: Record<string, { t: string; tone: PillTone }> = { active: { t: 'نشط', tone: 'success' }, pending: { t: 'بانتظار', tone: 'warning' }, inactive: { t: 'غير نشط', tone: 'neutral' } };
const TH = { textAlign: 'right' as const, fontSize: 13, color: '#5A6670', fontWeight: 600, padding: '12px 16px', borderBottom: '1px solid #E6E4DE', whiteSpace: 'nowrap' as const };
const TD = { padding: '12px 16px', borderBottom: '1px solid #EEECE6', fontSize: 14 } as const;

function hoursText(h?: Record<string, [string, string]> | null): string {
  if (!h) return '—';
  const first = Object.values(h)[0];
  return Array.isArray(first) ? `${first[0]}–${first[1]}` : '—';
}

export default async function AdminLocationsPage() {
  let rows: Loc[] = [];
  let error: string | null = null;
  try {
    rows = await apiGet<Loc[]>('/catalog/locations-admin');
  } catch (e) {
    error = (e as Error).message;
  }
  return (
    <>
      <Topbar section="المرجعيات" page="المدن والمواقع المعتمدة" action="إضافة موقع معتمد" resolveHref={hrefFor} />
      <main style={{ padding: '28px 32px', display: 'flex', flexDirection: 'column', gap: 20 }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <h1 style={{ margin: 0, fontFamily: "'Readex Pro', sans-serif", fontSize: 28, fontWeight: 600 }}>المدن والمواقع المعتمدة</h1>
          <span style={{ color: '#5A6670', fontSize: 14 }}>الوجهات التي يختارها العميل في نموذج الطلب: المستودعات، ومراكز تقدير الأضرار، والورش، وساحات المزادات.</span>
        </div>
        {error ? (
          <ErrorBox message={error} />
        ) : (
          <div style={{ background: '#FFFFFF', border: '1px solid #E6E4DE', borderRadius: 16, overflow: 'hidden' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr>{['الموقع', 'النوع', 'المدينة · الحي', 'المالك', 'ساعات العمل', 'السعة', 'الحالة'].map((h) => <th key={h} style={TH}>{h}</th>)}</tr>
              </thead>
              <tbody>
                {rows.map((l) => (
                  <tr key={l.id}>
                    <td style={{ ...TD, fontWeight: 600 }}>{l.name}</td>
                    <td style={TD}>{TYPE_AR[l.type] ?? l.type}</td>
                    <td style={TD}>{[l.city, l.district].filter(Boolean).join(' · ') || '—'}</td>
                    <td style={TD}>{l.owner ?? 'موقع عام'}</td>
                    <td style={TD} dir="ltr">{hoursText(l.hours)}</td>
                    <td style={TD} dir="ltr">{l.capacity ?? '—'}</td>
                    <td style={TD}><StatusPill toneName={STATUS[l.status]?.tone ?? 'neutral'}>{STATUS[l.status]?.t ?? l.status}</StatusPill></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <span style={{ fontSize: 12.5, color: '#6A747C' }}>المدن نفسها تُدار في التبويب «المدن»، وتستخدمها جداول تسعير النقل لدى الناقلين.</span>
      </main>
    </>
  );
}
