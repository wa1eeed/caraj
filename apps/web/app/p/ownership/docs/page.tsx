import { Topbar } from '@caraj/ui';
import { hrefFor } from '@/lib/routes';
import { OwnershipDocsBoard } from '@/components/provider/OwnershipDocsBoard';

export default function OwnershipDocsPage() {
  return (
    <>
      <Topbar section="نقل الملكية" page="المستندات والأتعاب" resolveHref={hrefFor} />
      <OwnershipDocsBoard />
    </>
  );
}
