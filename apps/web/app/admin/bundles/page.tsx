import { Topbar } from '@caraj/ui';
import { hrefFor } from '@/lib/routes';

export default function AdminBundlesPage() {
  return (
    <>
      <Topbar section="المرجعيات" page="الباقات المجمّعة" resolveHref={hrefFor} />
      <main style={{ padding: '28px 32px', display: 'flex', flexDirection: 'column', gap: 20 }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <h1 style={{ margin: 0, fontFamily: "'Readex Pro', sans-serif", fontSize: 28, fontWeight: 600 }}>الباقات المجمّعة</h1>
          <span style={{ color: '#5A6670', fontSize: 14 }}>رحلات من عدة خدمات تُطلب بضغطة واحدة. تظهر في صفحة الخدمات بالتطبيق وفي بوابة الشركات.</span>
        </div>
        <div style={{ background: '#FFFFFF', border: '1px solid #E6E4DE', borderRadius: 16, padding: '48px 28px', textAlign: 'center', display: 'flex', flexDirection: 'column', gap: 10, alignItems: 'center' }}>
          <div style={{ width: 52, height: 52, borderRadius: 16, background: '#F4F3EF', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#5A6670' }}>
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} aria-hidden="true"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" /><path d="M3.27 6.96L12 12.01l8.73-5.05M12 22.08V12" /></svg>
          </div>
          <b style={{ fontSize: 16 }}>لا باقات مجمّعة بعد</b>
          <span style={{ fontSize: 13.5, color: '#6A747C', maxWidth: 420 }}>تُبنى الباقات (خطوات الرحلة، الخصم، الفئات المستهدفة والمزوّدون المشاركون) مع وحدة الطلبات متعددة الخدمات في مرحلة لاحقة.</span>
        </div>
      </main>
    </>
  );
}
