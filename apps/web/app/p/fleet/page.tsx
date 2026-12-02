import { Topbar } from '@caraj/ui';
import { apiGet } from '@/lib/api';
import { hrefFor } from '@/lib/routes';
import { FleetBoard } from '@/components/provider/FleetBoard';

interface Driver { user_code: string; name: string; phone?: string; status: string; online?: boolean; licence_expires_on?: string }
interface Truck { id: string; plate_letters: string; plate_digits: string; kind: string; capacity: number; status: string }
interface Invite { id: string; name: string; phone: string; status: string; expires_at?: string }

export default async function ProviderFleetPage() {
  let drivers: Driver[] = [];
  let trucks: Truck[] = [];
  let invites: Invite[] = [];
  try {
    [drivers, trucks, invites] = await Promise.all([
      apiGet<Driver[]>('/provider/fleet/drivers'),
      apiGet<Truck[]>('/orders/fleet/trucks'),
      apiGet<Invite[]>('/provider/fleet/invites'),
    ]);
  } catch {
    /* empty */
  }
  return (
    <>
      <Topbar section="النقل" page="السائقون والشاحنات" resolveHref={hrefFor} />
      <FleetBoard drivers={drivers} trucks={trucks} invites={invites} />
    </>
  );
}
