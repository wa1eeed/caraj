import { Topbar } from '@caraj/ui';
import { apiGet } from '@/lib/api';
import { hrefFor } from '@/lib/routes';
import { ClientRequestForm, type Vehicle, type Loc } from '@/components/orders/ClientRequestForm';

export default async function ClientRequestPage() {
  let vehicles: Vehicle[] = [];
  let locs: Loc[] = [];
  try {
    [vehicles, locs] = await Promise.all([apiGet<Vehicle[]>('/vehicles'), apiGet<Loc[]>('/catalog/locations')]);
  } catch {
    // leave empty; the form still renders
  }
  return (
    <>
      <Topbar section="الطلبات" page="طلب نقل جديد" resolveHref={hrefFor} />
      <ClientRequestForm vehicles={vehicles} locs={locs} />
    </>
  );
}
