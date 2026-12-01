import { Topbar } from '@caraj/ui';
import { hrefFor } from '@/lib/routes';
import { CatalogBrowser } from '@/components/admin/CatalogBrowser';

export default function AdminCatalogPage() {
  return (
    <>
      <Topbar section="المرجعيات" page="كتالوج المركبات" resolveHref={hrefFor} />
      <main style={{ padding: '28px 32px', display: 'flex', flexDirection: 'column', gap: 20 }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <h1 style={{ margin: 0, fontFamily: "'Readex Pro', sans-serif", fontSize: 28, fontWeight: 600 }}>كتالوج المركبات</h1>
          <span style={{ color: '#5A6670', fontSize: 14 }}>البراند ← الطراز ← الفئة والمواصفات. ما يُربط هنا يُعبّأ تلقائياً في نماذج كل المستخدمين.</span>
        </div>
        <CatalogBrowser />
      </main>
    </>
  );
}
