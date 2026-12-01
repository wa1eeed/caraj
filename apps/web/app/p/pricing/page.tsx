import { Topbar } from '@caraj/ui';
import { apiGet } from '@/lib/api';
import { hrefFor } from '@/lib/routes';
import { ErrorBox } from '@/components/admin/AdminShell';
import { PricingTables, type TransportRate, type StorageRate } from '@/components/provider/PricingTables';

export default async function ProviderPricingPage() {
  let transport: TransportRate[] = [];
  let storage: StorageRate[] = [];
  let error: string | null = null;
  try {
    [transport, storage] = await Promise.all([apiGet<TransportRate[]>('/pricing/transport-rates'), apiGet<StorageRate[]>('/pricing/storage-rates')]);
  } catch (e) {
    error = (e as Error).message;
  }
  return (
    <>
      <Topbar section="التسعير" page="إعدادات التسعير" action="حفظ التغييرات" resolveHref={hrefFor} />
      <main style={{ padding: '28px 32px', display: 'flex', flexDirection: 'column', gap: 20 }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <h1 style={{ margin: 0, fontFamily: "'Readex Pro', sans-serif", fontSize: 28, fontWeight: 600 }}>إعدادات التسعير</h1>
          <span style={{ color: '#5A6670', fontSize: 14 }}>أسعارك تظهر للعميل عند الطلب، وفي تفاصيل المركبة لديك ولدى العميل ومشرف المنصة.</span>
        </div>
        {error ? <ErrorBox message={error} /> : <PricingTables transport={transport} storage={storage} />}
      </main>
    </>
  );
}
