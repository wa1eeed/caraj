import { Topbar } from '@caraj/ui';
import { apiGet } from '@/lib/api';
import { hrefFor } from '@/lib/routes';
import { AuctionRequestsBoard } from '@/components/provider/AuctionRequestsBoard';

interface Req { code: string; source: string; status: string; reserve_minor?: string | number; km?: number; condition_note?: string; needs_transport?: boolean; decline_reason?: string; vehicle_code?: string; make_text?: string; year?: number; plate_letters?: string; plate_digits?: string; plate_type?: string; seller_name?: string }
// the events endpoint returns the event id as `code` (ae.id as code)
interface EventRow { code: string; title: string; status: string }

export default async function AuctionRequestsPage() {
  let requests: Req[] = [];
  let eventRows: EventRow[] = [];
  try {
    [requests, eventRows] = await Promise.all([apiGet<Req[]>('/provider/auctions/requests'), apiGet<EventRow[]>('/auctions/events')]);
  } catch {
    /* empty */
  }
  const events = eventRows.filter((e) => e.status !== 'closed').map((e) => ({ id: e.code, title: e.title, status: e.status }));
  return (
    <>
      <Topbar section="المزادات" page="طلبات الأفراد والشركات" resolveHref={hrefFor} />
      <AuctionRequestsBoard initial={requests} events={events} />
    </>
  );
}
