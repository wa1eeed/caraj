import { Topbar } from '@caraj/ui';
import { apiGet } from '@/lib/api';
import { hrefFor } from '@/lib/routes';
import { ErrorBox } from '@/components/admin/AdminShell';
import { AdminTenantsBoard, type Company, type Provider, type Individual } from '@/components/admin/AdminTenantsBoard';

export default async function AdminTenantsPage() {
  let companies: Company[] = [];
  let providers: Provider[] = [];
  let individuals: Individual[] = [];
  let error: string | null = null;
  try {
    [companies, providers, individuals] = await Promise.all([
      apiGet<Company[]>('/admin/tenants?type=co'),
      apiGet<Provider[]>('/admin/tenants?type=pv'),
      apiGet<Individual[]>('/admin/tenants?type=ind'),
    ]);
  } catch (e) {
    error = (e as Error).message;
  }
  return (
    <>
      <Topbar section="المستأجرون" page="الشركات العميلة" resolveHref={hrefFor} />
      {error ? <main style={{ padding: '28px 32px' }}><ErrorBox message={error} /></main> : <AdminTenantsBoard companies={companies} providers={providers} individuals={individuals} />}
    </>
  );
}
