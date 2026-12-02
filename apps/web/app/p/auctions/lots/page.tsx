import { Topbar } from '@caraj/ui';
import { apiGet } from '@/lib/api';
import { hrefFor } from '@/lib/routes';
import { ErrorBox } from '@/components/admin/AdminShell';
import { AuctionLotsBoard } from '@/components/provider/AuctionLotsBoard';
import type { Lot, LotKpis } from '@/components/provider/AuctionLotsBoard';

export default async function AuctionLotsPage() {
  let lots: Lot[] = [];
  let kpis: LotKpis = {};
  let error: string | null = null;
  try {
    const data = await apiGet<{ lots: Lot[]; kpis: LotKpis }>('/provider/auctions/lots');
    lots = data.lots;
    kpis = data.kpis;
  } catch (e) {
    error = (e as Error).message;
  }
  return (
    <>
      <Topbar section="المزادات" page="السيارات (اللوتات)" resolveHref={hrefFor} />
      {error ? <main style={{ padding: '28px 32px' }}><ErrorBox message={error} /></main> : <AuctionLotsBoard lots={lots} kpis={kpis} />}
    </>
  );
}
