import { Topbar } from '@caraj/ui';
import { apiGet } from '@/lib/api';
import { hrefFor } from '@/lib/routes';
import { ErrorBox } from '@/components/admin/AdminShell';
import { AddBay } from '@/components/storage/AddBay';

interface Bay { id: string; code: string; zone: string; covered: boolean; status: string; suits: string[] }
const STATUS: Record<string, { t: string; bg: string; fg: string; border: string }> = {
  free: { t: 'متاح', bg: '#E3EFEA', fg: '#0B4539', border: '#B9D9CC' },
  occupied: { t: 'مشغول', bg: '#FDF1D6', fg: '#6B4700', border: '#EAD9A8' },
  reserved: { t: 'محجوز', bg: '#E7EEFA', fg: '#1D4A8C', border: '#C4D5F0' },
  out_temporarily: { t: 'خارج مؤقتاً', bg: '#F3E8F7', fg: '#6B2C85', border: '#DBC2E6' },
  maintenance: { t: 'صيانة', bg: '#F0EEE8', fg: '#5A6670', border: '#D9D5CB' },
};

export default async function WarehouseBaysPage() {
  let bays: Bay[] = [];
  let error: string | null = null;
  try {
    bays = await apiGet<Bay[]>('/storage/bays');
  } catch (e) {
    error = (e as Error).message;
  }
  const zones = [...new Set(bays.map((b) => b.zone))].sort();
  const free = bays.filter((b) => b.status === 'free').length;

  return (
    <>
      <Topbar section="التخزين" page="خريطة المواقع" resolveHref={hrefFor} />
      <main style={{ padding: '28px 32px', display: 'flex', flexDirection: 'column', gap: 20 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
          <h1 style={{ margin: 0, fontFamily: "'Readex Pro', sans-serif", fontSize: 28, fontWeight: 600 }}>خريطة المواقع</h1>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
            {!error ? <span style={{ color: '#5A6670', fontSize: 14 }}>{free} متاح من {bays.length}</span> : null}
            <AddBay />
          </div>
        </div>
        {error ? (
          <ErrorBox message={error} />
        ) : (
          zones.map((z) => (
            <section key={z} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <b style={{ fontSize: 15, color: '#34424C' }}>النطاق {z}</b>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(120px, 1fr))', gap: 12 }}>
                {bays.filter((b) => b.zone === z).map((b) => {
                  const st = STATUS[b.status] ?? STATUS.maintenance;
                  return (
                    <div key={b.id} style={{ background: st.bg, border: `1px solid ${st.border}`, borderRadius: 14, padding: 16, display: 'flex', flexDirection: 'column', gap: 6, minHeight: 92 }}>
                      <b dir="ltr" style={{ fontFamily: "'Readex Pro', sans-serif", fontSize: 18, color: st.fg }}>{b.code}</b>
                      <span style={{ fontSize: 12, fontWeight: 700, color: st.fg }}>{st.t}</span>
                      <span style={{ fontSize: 11, color: st.fg, opacity: 0.75 }}>{b.covered ? 'مغطّى' : 'مكشوف'}</span>
                    </div>
                  );
                })}
              </div>
            </section>
          ))
        )}
      </main>
    </>
  );
}
