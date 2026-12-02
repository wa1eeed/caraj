import { Topbar } from '@caraj/ui';
import { apiGet } from '@/lib/api';
import { hrefFor } from '@/lib/routes';
import { ErrorBox } from '@/components/admin/AdminShell';
import { BiddersBoard } from '@/components/provider/BiddersBoard';
import type { Bidder, BidderKpis } from '@/components/provider/BiddersBoard';

export default async function AuctionBiddersPage() {
  let bidders: Bidder[] = [];
  let kpis: BidderKpis = { verified: 0, depositsMinor: 0, pending: 0, unpaid: 0 };
  let error: string | null = null;
  try {
    const data = await apiGet<{ bidders: Bidder[]; kpis: BidderKpis }>('/provider/auctions/bidders');
    bidders = data.bidders;
    kpis = data.kpis;
  } catch (e) {
    error = (e as Error).message;
  }
  return (
    <>
      <Topbar section="المزادات" page="المزايدون" resolveHref={hrefFor} />
      {error ? <main style={{ padding: '28px 32px' }}><ErrorBox message={error} /></main> : <BiddersBoard initial={bidders} kpis={kpis} />}
    </>
  );
}
