import { AppNav } from '@caraj/ui';
import { apiGet } from '@/lib/api';
import { hrefFor } from '@/lib/routes';
import { ServicesLauncher, type Vehicle } from '@/components/app/ServicesLauncher';

export default async function AppServicesPage() {
  let vehicles: Vehicle[] = [];
  try {
    vehicles = await apiGet<Vehicle[]>('/vehicles');
  } catch {
    /* empty */
  }
  return (
    <div dir="rtl" style={{ fontFamily: "'IBM Plex Sans Arabic', sans-serif", background: '#F6F4EF', minHeight: '100vh', color: '#0B1620' }}>
      <div style={{ maxWidth: 420, margin: '0 auto', padding: '22px 18px 110px' }}>
        <ServicesLauncher vehicles={vehicles} />
      </div>
      <div style={{ position: 'fixed', bottom: 16, left: '50%', transform: 'translateX(-50%)' }}>
        <AppNav active="services" resolveHref={hrefFor} />
      </div>
    </div>
  );
}
