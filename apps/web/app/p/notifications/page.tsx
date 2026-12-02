import { Topbar } from '@caraj/ui';
import { apiGet } from '@/lib/api';
import { hrefFor } from '@/lib/routes';
import { DashboardNotifications, type NItem } from '@/components/notifications/DashboardNotifications';

interface Inbox { unread: number; items: NItem[] }

export default async function ProviderNotificationsPage() {
  let data: Inbox = { unread: 0, items: [] };
  try {
    data = await apiGet<Inbox>('/notifications');
  } catch {
    /* empty */
  }
  return (
    <>
      <Topbar section="الحساب" page="الإشعارات" resolveHref={hrefFor} />
      <DashboardNotifications items={data.items} />
    </>
  );
}
