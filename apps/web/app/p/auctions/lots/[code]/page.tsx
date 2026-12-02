import { Topbar } from '@caraj/ui';
import { apiGet } from '@/lib/api';
import { hrefFor } from '@/lib/routes';
import { ErrorBox } from '@/components/admin/AdminShell';
import { AuctionLotFile } from '@/components/provider/AuctionLotFile';
import type { LotFile } from '@/components/provider/AuctionLotFile';

export default async function AuctionLotPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  let lot: LotFile | null = null;
  let error: string | null = null;
  try {
    lot = await apiGet<LotFile>(`/provider/auctions/lots/${code}`);
  } catch (e) {
    error = (e as Error).message;
  }
  return (
    <>
      <Topbar section="المزادات" page="ملف اللوت" resolveHref={hrefFor} />
      {error || !lot ? <main style={{ padding: '28px 32px' }}><ErrorBox message={error ?? 'لم يُعثر على اللوت'} /></main> : <AuctionLotFile initial={lot} />}
    </>
  );
}
