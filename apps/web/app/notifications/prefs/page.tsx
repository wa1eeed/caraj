import { AppNav } from '@caraj/ui';
import { apiGet } from '@/lib/api';
import { hrefFor } from '@/lib/routes';
import { NotificationPrefs } from '@/components/notifications/NotificationPrefs';

export default async function NotificationPrefsPage() {
  let prefs: { event: string; channels: Record<string, boolean> }[] = [];
  try { prefs = await apiGet('/notifications/prefs'); } catch { /* empty */ }
  return (
    <div dir="rtl" style={{ fontFamily: "'IBM Plex Sans Arabic', sans-serif", background: '#F6F4EF', minHeight: '100vh', color: '#0E1B24' }}>
      <div style={{ maxWidth: 420, margin: '0 auto', padding: '24px 18px 110px', display: 'flex', flexDirection: 'column', gap: 16 }}>
        <a href="/notifications" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: '#5A6670', textDecoration: 'none', fontSize: 14 }}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden="true"><path d="M9 6l6 6-6 6" /></svg>
          التنبيهات
        </a>
        <h1 style={{ margin: 0, fontFamily: "'Readex Pro', sans-serif", fontSize: 24, fontWeight: 600 }}>تفضيلات التنبيهات</h1>
        <NotificationPrefs prefs={prefs} />
      </div>
      <div style={{ position: 'fixed', bottom: 16, left: '50%', transform: 'translateX(-50%)' }}>
        <AppNav active="home" resolveHref={hrefFor} />
      </div>
    </div>
  );
}
