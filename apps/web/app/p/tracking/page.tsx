import { Topbar } from '@caraj/ui';
import { apiGet } from '@/lib/api';
import { hrefFor } from '@/lib/routes';
import { ErrorBox } from '@/components/admin/AdminShell';

interface Order {
  code: string; status: string; customer_kind?: string; customer_name_snapshot?: string | null;
  scheduled_at?: string | null; route_label?: string | null; provider_name?: string | null;
}
const ACTIVE = new Set(['assigned', 'in_progress', 'accepted']);
const ST: Record<string, { t: string; bg: string; fg: string }> = {
  in_progress: { t: 'في الطريق', bg: '#FDF1D6', fg: '#6B4700' }, assigned: { t: 'مُسند', bg: '#E7EEFA', fg: '#1D4A8C' },
  accepted: { t: 'مقبول', bg: '#E3EFEA', fg: '#0B4539' }, pending_provider: { t: 'بانتظار الإسناد', bg: '#F0EEE8', fg: '#34424C' },
};
const when = (iso?: string | null) => (iso ? new Date(iso).toLocaleString('ar-SA-u-nu-latn', { day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit' }) : '—');

const CARD = { background: '#FFFFFF', border: '1px solid #E6E4DE', borderRadius: 16 } as const;

export default async function ProviderTrackingPage() {
  let orders: Order[] = [];
  let error: string | null = null;
  try {
    orders = await apiGet<Order[]>('/orders?service=transport');
  } catch (e) {
    error = (e as Error).message;
  }
  const active = orders.filter((o) => ACTIVE.has(o.status));

  return (
    <>
      <Topbar section="النقل" page="التتبّع المباشر" action="+ طلب نقل يدوي" actionHref={hrefFor('ProviderNewOrder')} resolveHref={hrefFor} />
      {error ? (
        <main style={{ padding: '28px 32px' }}><ErrorBox message={error} /></main>
      ) : (
        <main style={{ padding: '28px 32px', display: 'flex', flexDirection: 'column', gap: 18 }}>
          <div>
            <h1 style={{ margin: 0, fontFamily: "'Readex Pro', sans-serif", fontSize: 28, fontWeight: 600 }}>التتبّع المباشر</h1>
            <p style={{ margin: '6px 0 0', color: '#5A6670', fontSize: 14 }}>الرحلات الجارية لفريقك على الخريطة وفي القائمة.</p>
          </div>

          {/* live map placeholder — MapLibre + PMTiles land in the maps pass */}
          <div style={{ height: 240, borderRadius: 16, background: 'linear-gradient(135deg,#DDE7E3,#E9E4D8)', border: '1px solid #E6E4DE', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <span style={{ position: 'absolute', top: 14, insetInlineStart: 14, fontSize: 11.5, fontWeight: 700, background: '#0B1620', color: '#FFFFFF', borderRadius: 999, padding: '4px 10px' }}>مباشر · {active.length} رحلة</span>
            <div style={{ width: 44, height: 44, borderRadius: 14, background: '#0F5C4D', color: '#FFFFFF', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.9} aria-hidden="true"><path d="M3 16V7h11v9M14 10h4l3 3v3h-7M7 19a2 2 0 100-4 2 2 0 000 4zM17 19a2 2 0 100-4 2 2 0 000 4z" /></svg></div>
          </div>

          <section style={{ ...CARD, padding: 0, overflow: 'hidden' }}>
            <div style={{ padding: '16px 20px', borderBottom: '1px solid #EEECE6', fontWeight: 700, fontSize: 15 }}>الطلبات الجارية</div>
            {active.length === 0 ? (
              <div style={{ padding: '26px 20px', textAlign: 'center', color: '#6A747C', fontSize: 14 }}>لا توجد رحلات جارية الآن.</div>
            ) : (
              active.map((o, i) => {
                const st = ST[o.status] ?? { t: o.status, bg: '#F0EEE8', fg: '#34424C' };
                return (
                  <a key={o.code} href={`/p/transport/${o.code}`} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, padding: '14px 20px', borderBottom: i < active.length - 1 ? '1px solid #F0ECE3' : 0, textDecoration: 'none', color: '#0E1B24' }}>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                      <span style={{ fontFamily: "'Readex Pro', sans-serif", fontWeight: 600 }} dir="ltr">{o.code}</span>
                      <span style={{ fontSize: 12.5, color: '#6A747C' }}>{o.customer_name_snapshot ?? (o.customer_kind === 'individual' ? 'عميل فرد' : 'عميل')} · {when(o.scheduled_at)}</span>
                    </div>
                    <span style={{ background: st.bg, color: st.fg, borderRadius: 999, padding: '5px 12px', fontSize: 12.5, fontWeight: 600 }}>{st.t}</span>
                  </a>
                );
              })
            )}
          </section>
        </main>
      )}
    </>
  );
}
