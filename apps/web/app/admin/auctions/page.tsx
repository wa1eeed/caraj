import { Topbar } from '@caraj/ui';
import { apiGet } from '@/lib/api';
import { hrefFor } from '@/lib/routes';
import { AdminAuctionsBoard } from '@/components/admin/AdminAuctionsBoard';
import type { Kpis, EventRow, Dispute, ActivationReq } from '@/components/admin/AdminAuctionsBoard';

export default async function AdminAuctionsPage() {
  let kpis: Kpis | null = null;
  let events: EventRow[] = [];
  let disputes: Dispute[] = [];
  let requests: ActivationReq[] = [];
  let error: string | null = null;
  try {
    [kpis, events, disputes, requests] = await Promise.all([
      apiGet<Kpis>('/admin/auctions/kpis'),
      apiGet<EventRow[]>('/admin/auctions/events'),
      apiGet<Dispute[]>('/admin/auctions/disputes'),
      apiGet<ActivationReq[]>('/admin/activation/requests'),
    ]);
  } catch (e) {
    error = (e as Error).message;
  }
  return (
    <>
      <Topbar section="العمليات" page="المزادات" resolveHref={hrefFor} />
      <AdminAuctionsBoard kpis={kpis} events={events} disputes={disputes} requests={requests} error={error} />
    </>
  );
}
