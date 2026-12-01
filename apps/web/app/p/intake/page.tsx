import { Topbar, Plate, type PlateType } from '@caraj/ui';
import { apiGet } from '@/lib/api';
import { hrefFor } from '@/lib/routes';
import { ErrorBox } from '@/components/admin/AdminShell';

interface Pending {
  code: string;
  vehicle_code: string;
  plate_letters?: string;
  plate_digits?: string;
  plate_type?: string;
  vin?: string;
  make?: string;
  model?: string;
  year?: number;
  package?: string;
  unit?: string;
  qty?: number;
}
const plateType = (t?: string): PlateType => (t === 'transport' ? 'transport' : t === 'truck' ? 'truck' : 'private');

export default async function WarehouseIntakePage() {
  let rows: Pending[] = [];
  let error: string | null = null;
  try {
    rows = await apiGet<Pending[]>('/storage/intake/pending');
  } catch (e) {
    error = (e as Error).message;
  }
  return (
    <>
      <Topbar section="التخزين" page="بانتظار الاستلام" resolveHref={hrefFor} />
      <main style={{ padding: '28px 32px', display: 'flex', flexDirection: 'column', gap: 20 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
          <h1 style={{ margin: 0, fontFamily: "'Readex Pro', sans-serif", fontSize: 28, fontWeight: 600 }}>بانتظار الاستلام</h1>
          {!error ? <span style={{ color: '#5A6670', fontSize: 14 }}>{rows.length} مركبة</span> : null}
        </div>
        {error ? (
          <ErrorBox message={error} />
        ) : rows.length === 0 ? (
          <div style={{ background: '#FFFFFF', border: '1px solid #E6E4DE', borderRadius: 16, padding: 28, textAlign: 'center', color: '#6A747C' }}>لا مركبات بانتظار الإدخال.</div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {rows.map((r) => (
              <a key={r.code} href={`/p/intake/${r.code}`} style={{ textDecoration: 'none', color: '#0E1B24' }}>
                <div style={{ background: '#FFFFFF', border: '1px solid #E6E4DE', borderRadius: 16, padding: 18, display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
                  {r.plate_letters ? <Plate letters={r.plate_letters} digits={r.plate_digits ?? ''} type={plateType(r.plate_type)} width={96} /> : null}
                  <div style={{ flex: '999 1 200px', display: 'flex', flexDirection: 'column', gap: 3 }}>
                    <b style={{ fontSize: 15 }}>{[r.make, r.model, r.year].filter(Boolean).join(' ')}</b>
                    <span style={{ fontSize: 12.5, color: '#6A747C' }}>
                      <span dir="ltr" style={{ fontFamily: "'Readex Pro', sans-serif", letterSpacing: 1 }}>{r.code}</span>
                      {r.package ? ` · باقة ${r.package}` : ''} · {r.qty} {r.unit === 'month' ? 'شهر' : 'يوم'}
                    </span>
                  </div>
                  <span style={{ height: 40, padding: '0 16px', borderRadius: 10, background: '#0F5C4D', color: '#FFFFFF', display: 'inline-flex', alignItems: 'center', fontWeight: 700, fontSize: 13.5 }}>بدء الإدخال</span>
                </div>
              </a>
            ))}
          </div>
        )}
      </main>
    </>
  );
}
