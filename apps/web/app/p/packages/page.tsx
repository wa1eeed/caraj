import { Topbar } from '@caraj/ui';
import { apiGet } from '@/lib/api';
import { hrefFor } from '@/lib/routes';
import { ErrorBox } from '@/components/admin/AdminShell';

interface Pkg { id: string; name: string; price_day_minor: string | number; price_month_minor: string | number; features: string[]; active: boolean }
const sar = (m: string | number) => (Number(m) / 100).toLocaleString('en-US');

export default async function ProviderStoragePackagesPage() {
  let pkgs: Pkg[] = [];
  let features: string[] = [];
  let error: string | null = null;
  try {
    [pkgs, features] = await Promise.all([apiGet<Pkg[]>('/storage/my-packages'), apiGet<string[]>('/storage/features')]);
  } catch (e) {
    error = (e as Error).message;
  }
  return (
    <>
      <Topbar section="التخزين" page="باقات التخزين" action="باقة جديدة" resolveHref={hrefFor} />
      <main style={{ padding: '28px 32px', display: 'flex', flexDirection: 'column', gap: 20 }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <h1 style={{ margin: 0, fontFamily: "'Readex Pro', sans-serif", fontSize: 28, fontWeight: 600 }}>باقات التخزين</h1>
          <span style={{ color: '#5A6670', fontSize: 14 }}>عرّف باقاتك من قائمة المزايا الاثنتي عشرة المعتمدة، وسعرها اليومي والشهري. المميّزات تظهر للعميل عند الاختيار.</span>
        </div>
        {error ? (
          <ErrorBox message={error} />
        ) : (
          <div style={{ display: 'flex', gap: 24, flexWrap: 'wrap', alignItems: 'flex-start' }}>
            <div style={{ flex: '999 1 440px', display: 'flex', flexDirection: 'column', gap: 14 }}>
              {pkgs.map((p) => (
                <section key={p.id} style={{ background: '#FFFFFF', border: '1px solid #E6E4DE', borderRadius: 16, padding: 20, display: 'flex', flexDirection: 'column', gap: 12 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <b style={{ fontSize: 17 }}>{p.name}</b>
                      <span style={{ fontSize: 11.5, fontWeight: 700, borderRadius: 999, padding: '3px 10px', background: p.active ? '#E3EFEA' : '#F0EEE8', color: p.active ? '#0B4539' : '#5A6670' }}>{p.active ? 'ظاهرة' : 'مخفية'}</span>
                    </div>
                    <div style={{ display: 'flex', gap: 14, fontFamily: "'Readex Pro', sans-serif", fontSize: 14 }}>
                      <span>{sar(p.price_day_minor)} <span style={{ fontSize: 11.5, color: '#6A747C' }}>ر.س/يوم</span></span>
                      <span style={{ fontWeight: 700 }}>{sar(p.price_month_minor)} <span style={{ fontSize: 11.5, color: '#6A747C' }}>ر.س/شهر</span></span>
                    </div>
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                    {p.features.map((f) => (
                      <span key={f} style={{ fontSize: 12.5, color: '#0B4539', background: '#E3EFEA', borderRadius: 999, padding: '4px 11px' }}>{f}</span>
                    ))}
                  </div>
                </section>
              ))}
            </div>
            <aside style={{ flex: '1 1 260px', background: '#FFFFFF', border: '1px solid #E6E4DE', borderRadius: 16, padding: 20 }}>
              <b style={{ fontSize: 15 }}>قائمة المزايا المعتمدة</b>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 12 }}>
                {features.map((f) => (
                  <div key={f} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13 }}>
                    <span style={{ width: 18, height: 18, borderRadius: 6, background: '#F4F3EF', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#5A6670" strokeWidth={2.4} aria-hidden="true"><path d="M5 12l4 4 10-10" /></svg>
                    </span>
                    {f}
                  </div>
                ))}
              </div>
            </aside>
          </div>
        )}
      </main>
    </>
  );
}
