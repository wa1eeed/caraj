import { Topbar } from '@caraj/ui';
import { hrefFor } from '@/lib/routes';
import { ManualOrderWizard } from '@/components/provider/ManualOrderWizard';

export default function ProviderNewOrderPage() {
  return (
    <>
      <Topbar section="الطلبات" page="طلب يدوي جديد" resolveHref={hrefFor} />
      <ManualOrderWizard />
    </>
  );
}
