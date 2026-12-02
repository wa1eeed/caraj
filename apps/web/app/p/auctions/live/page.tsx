import { Topbar } from '@caraj/ui';
import { apiGet } from '@/lib/api';
import { hrefFor } from '@/lib/routes';
import { ErrorBox } from '@/components/admin/AdminShell';
import { AuctionLiveConsole } from '@/components/provider/AuctionLiveConsole';

interface Lot { code: string; lot_no: number; current_bid_minor?: string | number; reserve_minor?: string | number; start_minor?: string | number; bid_count?: number; closes_at?: string; make_text?: string; year?: number; reserve_met?: boolean }
interface Board { lots: Lot[]; kpis: { live: number; overReserve: number; closed: number; salesMinor: number } }

export default async function AuctionLivePage() {
  let board: Board = { lots: [], kpis: { live: 0, overReserve: 0, closed: 0, salesMinor: 0 } };
  let error: string | null = null;
  try { board = await apiGet<Board>('/provider/auctions/live'); } catch (e) { error = (e as Error).message; }
  return (
    <>
      <Topbar section="المزادات" page="التشغيل المباشر" resolveHref={hrefFor} />
      {error ? <main style={{ padding: '28px 32px' }}><ErrorBox message={error} /></main> : <AuctionLiveConsole initialLots={board.lots} kpis={board.kpis} />}
    </>
  );
}
