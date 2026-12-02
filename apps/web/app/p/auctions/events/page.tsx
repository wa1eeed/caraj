import { Topbar } from '@caraj/ui';
import { apiGet } from '@/lib/api';
import { hrefFor } from '@/lib/routes';
import { AuctionEventsBoard } from '@/components/provider/AuctionEventsBoard';

interface Event { id: string; title: string; format: string; visibility: string; status: string; starts_at?: string; ends_at?: string; lots: string | number; live_lots: string | number; sold_lots: string | number }
interface ReadyLot { code: string; start_minor?: string | number; reserve_minor?: string | number; event_id?: string | null; make_text?: string; year?: number }

export default async function AuctionEventsPage() {
  let events: Event[] = [];
  let readyLots: ReadyLot[] = [];
  try {
    [events, readyLots] = await Promise.all([apiGet<Event[]>('/provider/auctions/events'), apiGet<ReadyLot[]>('/provider/auctions/events/ready-lots')]);
  } catch {
    /* empty */
  }
  return (
    <>
      <Topbar section="المزادات" page="إنشاء المزادات ونتائجها" resolveHref={hrefFor} />
      <AuctionEventsBoard initialEvents={events} readyLots={readyLots} />
    </>
  );
}
