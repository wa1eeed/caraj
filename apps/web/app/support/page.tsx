import { Topbar } from '@caraj/ui';
import { hrefFor } from '@/lib/routes';
import { SupportCenterBoard } from '@/components/support/SupportCenterBoard';

export default function SupportCenterPage() {
  return (
    <>
      <Topbar section="المساعدة" page="مركز المساعدة" resolveHref={hrefFor} />
      <SupportCenterBoard />
    </>
  );
}
