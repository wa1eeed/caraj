import { Topbar } from '@caraj/ui';
import { apiGet } from '@/lib/api';
import { hrefFor } from '@/lib/routes';
import { ServiceRequestBoard, type Veh } from '@/components/client/ServiceRequestBoard';

export default async function ClientServiceRequestPage() {
  let vehicle: Veh | null = null;
  try {
    const vs = await apiGet<Veh[]>('/vehicles');
    vehicle = vs?.[0] ?? null;
  } catch {
    /* no vehicle yet */
  }
  return (
    <>
      <Topbar section="شركة الأفق" page="طلب خدمة" resolveHref={hrefFor} />
      <ServiceRequestBoard vehicle={vehicle} />
    </>
  );
}
