import { Topbar } from '@caraj/ui';
import { apiGet } from '@/lib/api';
import { hrefFor } from '@/lib/routes';
import { ErrorBox } from '@/components/admin/AdminShell';
import { WarehouseExitsView } from '@/components/storage/WarehouseExitsView';

export default async function WarehouseExitsPage() {
  let exits: unknown[] = [];
  let billing: unknown[] = [];
  let error: string | null = null;
  try {
    [exits, billing] = await Promise.all([apiGet<unknown[]>('/storage/exits'), apiGet<unknown[]>('/storage/billing')]);
  } catch (e) {
    error = (e as Error).message;
  }
  return (
    <>
      <Topbar section="التخزين" page="الخروج والفوترة الشهرية" resolveHref={hrefFor} />
      <main style={{ padding: '28px 32px', display: 'flex', flexDirection: 'column', gap: 20 }}>
        <h1 style={{ margin: 0, fontFamily: "'Readex Pro', sans-serif", fontSize: 28, fontWeight: 600 }}>الخروج والفوترة الشهرية</h1>
        {error ? <ErrorBox message={error} /> : <WarehouseExitsView exits={exits as never[]} billing={billing as never[]} />}
      </main>
    </>
  );
}
