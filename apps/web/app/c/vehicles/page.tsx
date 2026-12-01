import { Topbar } from '@caraj/ui';
import { apiGet } from '@/lib/api';
import { hrefFor } from '@/lib/routes';
import { ErrorBox } from '@/components/admin/AdminShell';
import { VehiclesTable, type Vehicle } from '@/components/vehicles/VehiclesTable';

export default async function ClientVehiclesPage() {
  let rows: Vehicle[] = [];
  let error: string | null = null;
  try {
    rows = await apiGet<Vehicle[]>('/vehicles');
  } catch (e) {
    error = (e as Error).message;
  }
  return (
    <>
      <Topbar section="الأسطول" page="مركباتي" action="إضافة مركبة" actionHref="/c/vehicles/new" resolveHref={hrefFor} />
      <main style={{ padding: '28px 32px', display: 'flex', flexDirection: 'column', gap: 20 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
          <h1 style={{ margin: 0, fontFamily: "'Readex Pro', sans-serif", fontSize: 28, fontWeight: 600 }}>مركباتي</h1>
          {!error ? <span style={{ color: '#5A6670', fontSize: 14 }}>{rows.length} مركبة</span> : null}
        </div>
        {error ? <ErrorBox message={error} /> : <VehiclesTable rows={rows} />}
      </main>
    </>
  );
}
