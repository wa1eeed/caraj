import { Topbar } from '@caraj/ui';
import { apiGet } from '@/lib/api';
import { hrefFor } from '@/lib/routes';
import { ErrorBox } from '@/components/admin/AdminShell';

interface Stored {
  code: string; status: string; make: string; model?: string | null; year?: number | null;
  plate_letters?: string | null; plate_digits?: string | null; km?: number | null;
  bay?: string | null; zone?: string | null; covered?: boolean | null; customer_name?: string | null;
  start_date?: string | null; end_date?: string | null; auto_renew?: boolean | null;
}
const veh = (s: Stored) => [s.make, s.model, s.year].filter(Boolean).join(' ');
const STAT: Record<string, { t: string; bg: string; fg: string }> = {
  in_progress: { t: 'مخزّنة', bg: '#E3EFEA', fg: '#0B4539' }, accepted: { t: 'بانتظار الاستلام', bg: '#FDF1D6', fg: '#6B4700' },
  completed: { t: 'خرجت', bg: '#F0EEE8', fg: '#34424C' },
};

const CARD = { background: '#FFFFFF', border: '1px solid #E6E4DE', borderRadius: 16 } as const;
const TH = { textAlign: 'right' as const, fontSize: 13, color: '#5A6670', fontWeight: 600, padding: '12px 16px', borderBottom: '1px solid #E6E4DE', whiteSpace: 'nowrap' as const };
const TD = { padding: '12px 16px', borderBottom: '1px solid #EEECE6', fontSize: 14, whiteSpace: 'nowrap' as const };
const CODE = { fontFamily: "'Readex Pro', sans-serif", fontWeight: 600 } as const;

export default async function WarehouseStoredPage() {
  let rows: Stored[] = [];
  let error: string | null = null;
  try {
    rows = await apiGet<Stored[]>('/storage/stored');
  } catch (e) {
    error = (e as Error).message;
  }
  const inside = rows.filter((r) => r.status === 'in_progress' || r.status === 'accepted');

  return (
    <>
      <Topbar section="التخزين" page="المركبات المخزّنة" resolveHref={hrefFor} />
      {error ? (
        <main style={{ padding: '28px 32px' }}><ErrorBox message={error} /></main>
      ) : (
        <main style={{ padding: '28px 32px', display: 'flex', flexDirection: 'column', gap: 18 }}>
          <div>
            <h1 style={{ margin: 0, fontFamily: "'Readex Pro', sans-serif", fontSize: 28, fontWeight: 600 }}>المركبات المخزّنة</h1>
            <p style={{ margin: '6px 0 0', color: '#5A6670', fontSize: 14 }}>المركبات الموجودة حالياً في مستودعك، مواقعها وعملاؤها وتجديدها.</p>
          </div>

          <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap' }}>
            <div style={{ ...CARD, padding: '16px 18px', flex: '1 1 160px' }}><div style={{ fontFamily: "'Readex Pro', sans-serif", fontSize: 24, fontWeight: 700 }}>{inside.length}</div><div style={{ fontSize: 13, color: '#5A6670' }}>مركبة في المستودع</div></div>
            <div style={{ ...CARD, padding: '16px 18px', flex: '1 1 160px' }}><div style={{ fontFamily: "'Readex Pro', sans-serif", fontSize: 24, fontWeight: 700 }}>{rows.filter((r) => r.auto_renew).length}</div><div style={{ fontSize: 13, color: '#5A6670' }}>تجديد شهري تلقائي</div></div>
          </div>

          <section style={{ ...CARD, padding: 0, overflow: 'hidden' }}>
            <div style={{ padding: '16px 20px', borderBottom: '1px solid #EEECE6', fontWeight: 700, fontSize: 15 }}>المركبات</div>
            {rows.length === 0 ? (
              <div style={{ padding: '26px 20px', textAlign: 'center', color: '#6A747C', fontSize: 14 }}>لا توجد مركبات مخزّنة حالياً.</div>
            ) : (
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                  <thead><tr><th style={TH}>الطلب</th><th style={TH}>المركبة</th><th style={TH}>اللوحة</th><th style={TH}>الموقع</th><th style={TH}>العميل</th><th style={TH}>التجديد</th><th style={TH}>الحالة</th></tr></thead>
                  <tbody>
                    {rows.map((s) => {
                      const st = STAT[s.status] ?? { t: s.status, bg: '#F0EEE8', fg: '#34424C' };
                      return (
                        <tr key={s.code}>
                          <td style={{ ...TD, ...CODE }} dir="ltr">{s.code}</td>
                          <td style={{ ...TD, fontWeight: 600 }}>{veh(s)}{s.km ? <span style={{ color: '#6A747C', fontWeight: 400, fontSize: 12.5 }}> · {Number(s.km).toLocaleString('en-US')} كم</span> : null}</td>
                          <td style={{ ...TD, ...CODE }} dir="ltr">{s.plate_letters && s.plate_digits ? `${s.plate_letters} ${s.plate_digits}` : '—'}</td>
                          <td style={TD}>{s.bay ? `${s.bay} · الصف ${s.zone}` : '—'}</td>
                          <td style={TD}>{s.customer_name ?? '—'}</td>
                          <td style={TD}>{s.auto_renew ? <span style={{ color: '#0B4539' }}>شهري تلقائي</span> : 'بالأيام'}</td>
                          <td style={TD}><span style={{ background: st.bg, color: st.fg, borderRadius: 999, padding: '4px 12px', fontSize: 12.5, fontWeight: 600 }}>{st.t}</span></td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </main>
      )}
    </>
  );
}
