import { Topbar } from '@caraj/ui';
import { apiGet } from '@/lib/api';
import { hrefFor } from '@/lib/routes';
import { ErrorBox } from '@/components/admin/AdminShell';

interface Bay { id: string; code: string; zone: string; covered: boolean; status: string }

const CARD = { background: '#FFFFFF', border: '1px solid #E6E4DE', borderRadius: 16 } as const;

export default async function WarehouseStoredPage() {
  let bays: Bay[] = [];
  let error: string | null = null;
  try {
    bays = await apiGet<Bay[]>('/storage/bays');
  } catch (e) {
    error = (e as Error).message;
  }
  const occupied = bays.filter((b) => b.status === 'occupied');

  return (
    <>
      <Topbar section="التخزين" page="المركبات المخزّنة" resolveHref={hrefFor} />
      {error ? (
        <main style={{ padding: '28px 32px' }}><ErrorBox message={error} /></main>
      ) : (
        <main style={{ padding: '28px 32px', display: 'flex', flexDirection: 'column', gap: 18 }}>
          <div>
            <h1 style={{ margin: 0, fontFamily: "'Readex Pro', sans-serif", fontSize: 28, fontWeight: 600 }}>المركبات المخزّنة</h1>
            <p style={{ margin: '6px 0 0', color: '#5A6670', fontSize: 14 }}>المركبات الموجودة حالياً في مستودعك ومواقعها. اختر مركبة لعرض ملفها وجرد الدخول وخطّها الزمني.</p>
          </div>

          <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap' }}>
            <div style={{ ...CARD, padding: '16px 18px', flex: '1 1 160px' }}><div style={{ fontFamily: "'Readex Pro', sans-serif", fontSize: 24, fontWeight: 700 }}>{occupied.length}</div><div style={{ fontSize: 13, color: '#5A6670' }}>مركبة مخزّنة</div></div>
            <div style={{ ...CARD, padding: '16px 18px', flex: '1 1 160px' }}><div style={{ fontFamily: "'Readex Pro', sans-serif", fontSize: 24, fontWeight: 700 }}>{bays.length - occupied.length}</div><div style={{ fontSize: 13, color: '#5A6670' }}>موقع متاح</div></div>
            <div style={{ ...CARD, padding: '16px 18px', flex: '1 1 160px' }}><div style={{ fontFamily: "'Readex Pro', sans-serif", fontSize: 24, fontWeight: 700 }}>{bays.length}</div><div style={{ fontSize: 13, color: '#5A6670' }}>إجمالي المواقع</div></div>
          </div>

          <section style={{ ...CARD, padding: 20 }}>
            <b style={{ fontSize: 15 }}>المواقع المشغولة</b>
            {occupied.length === 0 ? (
              <div style={{ padding: '22px 0 6px', textAlign: 'center', color: '#6A747C', fontSize: 14 }}>لا توجد مركبات مخزّنة حالياً.</div>
            ) : (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(150px,1fr))', gap: 10, marginTop: 14 }}>
                {occupied.map((b) => (
                  <a key={b.id} href={hrefFor('WarehouseBays')} style={{ border: '1px solid #E6E4DE', borderRadius: 12, padding: 14, textDecoration: 'none', color: '#0E1B24', display: 'flex', flexDirection: 'column', gap: 4 }}>
                    <span style={{ fontFamily: "'Readex Pro', sans-serif", fontWeight: 700, fontSize: 16 }} dir="ltr">{b.code}</span>
                    <span style={{ fontSize: 12, color: '#6A747C' }}>الصف {b.zone} · {b.covered ? 'مظلّل' : 'مكشوف'}</span>
                    <span style={{ fontSize: 11.5, fontWeight: 700, color: '#6B4700', background: '#FDF1D6', borderRadius: 999, padding: '2px 8px', alignSelf: 'flex-start', marginTop: 2 }}>مشغولة</span>
                  </a>
                ))}
              </div>
            )}
          </section>
        </main>
      )}
    </>
  );
}
