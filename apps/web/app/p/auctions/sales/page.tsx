import { Topbar } from '@caraj/ui';
import { apiGet } from '@/lib/api';
import { hrefFor } from '@/lib/routes';
import { ErrorBox } from '@/components/admin/AdminShell';
import { AfterSaleBoard } from '@/components/provider/AfterSaleBoard';

interface Sale { lot_code: string; lot_no: number; stage: string; hammer_minor: string | number; buyer_commission_minor?: string | number; seller_commission_minor?: string | number; due_at?: string; make_text?: string; year?: number; buyer_name?: string; seller_name?: string }

export default async function AuctionSalesPage() {
  let rows: Sale[] = [];
  let error: string | null = null;
  try { rows = await apiGet<Sale[]>('/provider/auctions/sales'); } catch (e) { error = (e as Error).message; }
  return (
    <>
      <Topbar section="المزادات" page="ما بعد البيع" resolveHref={hrefFor} />
      {error ? <main style={{ padding: '28px 32px' }}><ErrorBox message={error} /></main> : <AfterSaleBoard initial={rows} />}
    </>
  );
}
