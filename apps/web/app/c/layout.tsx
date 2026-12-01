import type { ReactNode } from 'react';
import { ClientSidebar } from '@/components/client/ClientSidebar';

export default function ClientLayout({ children }: { children: ReactNode }) {
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', minHeight: '100vh', background: 'var(--caraj-ground)' }}>
      <div style={{ flex: '1 1 264px', maxWidth: 264 }}>
        <ClientSidebar />
      </div>
      <div style={{ flex: '999 1 560px', display: 'flex', flexDirection: 'column', minWidth: 0 }}>{children}</div>
    </div>
  );
}
