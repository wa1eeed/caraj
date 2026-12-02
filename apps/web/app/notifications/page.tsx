import { AppNav } from '@caraj/ui';
import { apiGet } from '@/lib/api';
import { hrefFor } from '@/lib/routes';
import { NotificationsInbox } from '@/components/notifications/NotificationsInbox';

interface Inbox { unread: number; items: { id: string; event: string; title: string; body: string; link?: string | null; ref_code?: string | null; read_at?: string | null; created_at: string }[] }

export default async function AppNotificationsPage() {
  let data: Inbox = { unread: 0, items: [] };
  try { data = await apiGet<Inbox>('/notifications'); } catch { /* empty */ }
  return (
    <div dir="rtl" style={{ fontFamily: "'IBM Plex Sans Arabic', sans-serif", background: '#F6F4EF', minHeight: '100vh', color: '#0E1B24' }}>
      <div style={{ maxWidth: 420, margin: '0 auto', padding: '24px 18px 110px', display: 'flex', flexDirection: 'column', gap: 16 }}>
        <NotificationsInbox items={data.items} unread={data.unread} />
      </div>
      <div style={{ position: 'fixed', bottom: 16, left: '50%', transform: 'translateX(-50%)' }}>
        <AppNav active="home" resolveHref={hrefFor} />
      </div>
    </div>
  );
}
