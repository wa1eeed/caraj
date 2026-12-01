import type { ReactNode } from 'react';
import { AdminSidebar } from '@/components/admin/AdminSidebar';

/** Dashboard chrome (docs/09): dark 264px sidebar + content, flex-wrap reflow. */
export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', minHeight: '100vh', background: 'var(--caraj-ground)' }}>
      <div style={{ flex: '1 1 264px', maxWidth: 264 }}>
        <AdminSidebar />
      </div>
      <div style={{ flex: '999 1 560px', display: 'flex', flexDirection: 'column', minWidth: 0 }}>
        {children}
      </div>
    </div>
  );
}
