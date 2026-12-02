import { Topbar } from '@caraj/ui';
import { apiGet } from '@/lib/api';
import { hrefFor } from '@/lib/routes';
import { ErrorBox } from '@/components/admin/AdminShell';
import { BidApprovals } from '@/components/client/BidApprovals';

interface Pending { id: string; amount_minor: string | number; at: string; lot_code: string; current_bid_minor?: string | number; lot_status: string; make_text?: string; year?: number; placed_by_name?: string }

export default async function ClientAuctionsPage() {
  let pending: Pending[] = [];
  let error: string | null = null;
  try { pending = await apiGet<Pending[]>('/auctions/bid-approvals'); } catch (e) { error = (e as Error).message; }
  return (
    <>
      <Topbar section="المزادات" page="اعتماد المزايدات" resolveHref={hrefFor} />
      <main style={{ padding: '28px 32px', display: 'flex', flexDirection: 'column', gap: 20 }}>
        <div>
          <h1 style={{ margin: 0, fontFamily: "'Readex Pro', sans-serif", fontSize: 28, fontWeight: 600 }}>اعتماد المزايدات</h1>
          <p style={{ margin: '6px 0 0', color: '#5A6670' }}>المزايدات التي تتجاوز حدّ الاعتماد تنتظر موافقة معتمد الشركة قبل أن تُحتسب في المزاد.</p>
        </div>
        {error ? <ErrorBox message={error} /> : <BidApprovals initial={pending} />}
      </main>
    </>
  );
}
