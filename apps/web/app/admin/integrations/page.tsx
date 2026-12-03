import { Topbar } from '@caraj/ui';
import { apiGet } from '@/lib/api';
import { hrefFor } from '@/lib/routes';
import { ErrorBox } from '@/components/admin/AdminShell';
import { AdminIntegrationsBoard, type IntegrationsData } from '@/components/admin/AdminIntegrationsBoard';

export default async function AdminIntegrationsPage() {
  let data: IntegrationsData | null = null;
  let error: string | null = null;
  try {
    const [connectors, policies, webhooks, logs, summary] = await Promise.all([
      apiGet<IntegrationsData['connectors']>('/admin/integrations/connectors'),
      apiGet<IntegrationsData['policies']>('/admin/integrations/route-policies'),
      apiGet<IntegrationsData['webhooks']>('/admin/integrations/webhooks'),
      apiGet<IntegrationsData['logs']>('/admin/integrations/call-logs?limit=25'),
      apiGet<IntegrationsData['summary']>('/admin/integrations/summary'),
    ]);
    data = { connectors, policies, webhooks, logs, summary };
  } catch (e) {
    error = (e as Error).message;
  }
  return (
    <>
      <Topbar section="إعدادات المنصة" page="بوابة التكاملات" resolveHref={hrefFor} />
      {error || !data ? <main style={{ padding: '28px 32px' }}><ErrorBox message={error ?? 'تعذّر تحميل التكاملات'} /></main> : <AdminIntegrationsBoard data={data} />}
    </>
  );
}
