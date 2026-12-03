import { Topbar } from '@caraj/ui';
import { apiGet } from '@/lib/api';
import { hrefFor } from '@/lib/routes';
import { ErrorBox } from '@/components/admin/AdminShell';
import { AdminEntitlementsBoard, type Catalog } from '@/components/admin/AdminEntitlementsBoard';

interface Eff { module: string; type: string; allowed: boolean; max: number | null; reason: string }
const TENANTS = ['PV26AA03', 'PV26AA07', 'PV26AA12', 'CO26AB02'];

export default async function AdminEntitlementsPage() {
  let catalog: Catalog | null = null;
  let effective: Record<string, Eff> = {};
  let error: string | null = null;
  const tenant = TENANTS[0]!;
  try {
    const [cat, eff] = await Promise.all([
      apiGet<Catalog>('/admin/entitlements/catalog'),
      apiGet<{ effective: Record<string, Eff> }>(`/admin/entitlements/${tenant}`),
    ]);
    catalog = cat;
    effective = eff.effective;
  } catch (e) {
    error = (e as Error).message;
  }
  return (
    <>
      <Topbar section="إعدادات المنصة" page="الخطط والإضافات" resolveHref={hrefFor} />
      {error || !catalog ? <main style={{ padding: '28px 32px' }}><ErrorBox message={error ?? 'تعذّر تحميل الكتالوج'} /></main> : <AdminEntitlementsBoard catalog={catalog} tenants={TENANTS} initialTenant={tenant} initialEffective={effective} />}
    </>
  );
}
