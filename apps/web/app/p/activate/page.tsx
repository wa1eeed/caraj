import { Topbar } from '@caraj/ui';
import { apiGet } from '@/lib/api';
import { hrefFor } from '@/lib/routes';
import { ActivationWizard } from '@/components/provider/ActivationWizard';

interface Activation { module: 'auction' | 'ownership'; state: string; required: string[]; items: Record<string, boolean>; done: number; status: string; reviewNote?: string | null }
const FALLBACK = (m: 'auction' | 'ownership'): Activation => ({ module: m, state: 'off', required: m === 'auction' ? ['lic', 'yard', 'iban', 'terms', 'price', 'team'] : ['lic', 'link', 'iban', 'terms', 'price', 'team'], items: {}, done: 0, status: 'draft', reviewNote: null });

export default async function AuctionActivationPage() {
  let auction = FALLBACK('auction');
  let ownership = FALLBACK('ownership');
  try {
    [auction, ownership] = await Promise.all([apiGet<Activation>('/activation?module=auction'), apiGet<Activation>('/activation?module=ownership')]);
  } catch {
    /* empty */
  }
  return (
    <>
      <Topbar section="المنشأة" page="تفعيل الوحدات" resolveHref={hrefFor} />
      <ActivationWizard auction={auction} ownership={ownership} />
    </>
  );
}
