import type { ReactNode } from 'react';
import { Topbar } from '@caraj/ui';
import { hrefFor } from '@/lib/routes';

export function AdminShell({ section, page, title, right, children }: { section: string; page: string; title: string; right?: ReactNode; children: ReactNode }) {
  return (
    <>
      <Topbar section={section} page={page} resolveHref={hrefFor} />
      <main style={{ padding: '28px 32px', display: 'flex', flexDirection: 'column', gap: 20 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
          <h1 style={{ margin: 0, fontFamily: "'Readex Pro', sans-serif", fontSize: 28, fontWeight: 600 }}>{title}</h1>
          {right}
        </div>
        {children}
      </main>
    </>
  );
}

export function ErrorBox({ message }: { message: string }) {
  return (
    <div style={{ padding: 24, border: '1px solid #FBE4DD', background: '#FBE4DD', color: '#912018', borderRadius: 16 }}>
      تعذّر التحميل — تأكّد من تشغيل الـAPI. ({message})
    </div>
  );
}
