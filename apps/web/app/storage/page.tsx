import { AppNav } from '@caraj/ui';
import { apiGet } from '@/lib/api';
import { hrefFor } from '@/lib/routes';
import { AppStorageForm, type Pkg } from '@/components/storage/AppStorageForm';
import type { Vehicle } from '@/components/orders/ClientRequestForm';

export default async function AppStoragePage() {
  let vehicles: Vehicle[] = [];
  let packages: Pkg[] = [];
  try {
    [vehicles, packages] = await Promise.all([apiGet<Vehicle[]>('/vehicles'), apiGet<Pkg[]>('/storage/packages')]);
  } catch {
    // leave empty
  }
  return (
    <div dir="rtl" style={{ fontFamily: "'IBM Plex Sans Arabic', sans-serif", background: '#F6F4EF', minHeight: '100vh', color: '#0E1B24' }}>
      <div style={{ maxWidth: 420, margin: '0 auto', padding: '24px 18px 120px', display: 'flex', flexDirection: 'column', gap: 16 }}>
        <h1 style={{ margin: 0, fontFamily: "'Readex Pro', sans-serif", fontSize: 26, fontWeight: 600 }}>تخزين سيارة</h1>
        <AppStorageForm vehicles={vehicles} packages={packages} />
      </div>
      <div style={{ position: 'fixed', bottom: 16, left: '50%', transform: 'translateX(-50%)' }}>
        <AppNav active="services" resolveHref={hrefFor} />
      </div>
    </div>
  );
}
