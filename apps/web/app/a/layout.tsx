import type { ReactNode } from 'react';
import { Sidebar } from '@caraj/ui';
import { hrefFor } from '@/lib/routes';

/** Assessment-centre portal chrome (wf-05). */
export default function AssessmentLayout({ children }: { children: ReactNode }) {
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', minHeight: '100vh', background: 'var(--caraj-ground)' }}>
      <div style={{ flex: '1 1 264px', maxWidth: 264 }}>
        <Sidebar portal="assess" active="today" resolveHref={hrefFor} />
      </div>
      <div style={{ flex: '999 1 560px', display: 'flex', flexDirection: 'column', minWidth: 0 }}>{children}</div>
    </div>
  );
}
