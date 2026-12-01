import type { ReactNode } from 'react';
import { apiGet } from '@/lib/api';
import { ProviderSidebar } from '@/components/provider/ProviderSidebar';

interface ModuleRow {
  module: string;
  state: string;
}

/** Provider dashboard chrome — the sidebar is built from the tenant's active modules. */
export default async function ProviderLayout({ children }: { children: ReactNode }) {
  let modules = 't,s';
  try {
    const data = await apiGet<{ modules: ModuleRow[] }>('/provider/services');
    const on = data.modules.filter((m) => m.state === 'on').map((m) => m.module[0]);
    if (on.length) modules = on.join(',');
  } catch {
    // fall back to transport+storage if the API/session is unavailable
  }
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', minHeight: '100vh', background: 'var(--caraj-ground)' }}>
      <div style={{ flex: '1 1 264px', maxWidth: 264 }}>
        <ProviderSidebar modules={modules} />
      </div>
      <div style={{ flex: '999 1 560px', display: 'flex', flexDirection: 'column', minWidth: 0 }}>{children}</div>
    </div>
  );
}
