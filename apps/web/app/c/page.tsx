import { Topbar, Plate, type PlateType } from '@caraj/ui';
import { apiGet } from '@/lib/api';
import { hrefFor } from '@/lib/routes';
import { ApprovalBanner, type Approval } from '@/components/client/ApprovalBanner';
import type { Order } from '@/lib/orders';

interface Reports { byService: { service: string; total_minor: string | number }[] }
interface Vehicle { code: string; status: string }
const sar = (m: number) => `${Math.round(m / 100).toLocaleString('en-US')} ر.س`;
const pt = (t?: string): PlateType => (t === 'transport' ? 'transport' : t === 'truck' ? 'truck' : 'private');
const ACTIVE = new Set(['pending_provider', 'awaiting_customer', 'awaiting_approval', 'accepted', 'assigned', 'in_progress', 'delivered']);

// service → 4 step labels; order status → current step index
const STEPS: Record<string, string[]> = {
  transport: ['قبول', 'استلام', 'في الطريق', 'تسليم'],
  assessment: ['خروج مؤقت', 'في المركز', 'تقدير', 'عودة'],
  storage: ['قبول', 'إدخال', 'تخزين', 'خروج'],
  ownership: ['قبول', 'مستندات', 'رفع للجهة', 'إتمام'],
};
const STEP_AT: Record<string, number> = { pending_provider: 0, awaiting_approval: 0, awaiting_customer: 0, accepted: 1, assigned: 1, in_progress: 2, delivered: 3, completed: 4 };
const SVC_AR: Record<string, string> = { transport: 'نقل', assessment: 'رحلة تقدير', storage: 'تخزين', auction: 'مزاد', ownership: 'نقل ملكية' };

// vehicle status → fleet-bar segment
const FLEET: { key: string; label: string; color: string }[] = [
  { key: 'with_owner', label: 'لدى الشركة', color: '#9AA5AD' },
  { key: 'in_warehouse', label: 'في المستودع', color: '#0F5C4D' },
  { key: 'in_transit', label: 'في الطريق', color: '#E0A526' },
  { key: 'in_auction', label: 'في مزاد', color: '#3F8EDB' },
  { key: 'sold', label: 'مباعة', color: '#7A4A9E' },
];
const QA: { href: string; label: string; sub: string; path: string; bg: string; fg: string }[] = [
  { href: '/c/new', label: 'نقل مركبة', sub: 'وجهة واحدة أو مسار متعدد', path: 'M3 7h11v9H3zM14 10h4l3 3v3h-7z', bg: '#E3EFEA', fg: '#0B4539' },
  { href: '/c/new', label: 'تخزين', sub: 'يومي أو شهري لدى مستودع معتمد', path: 'M3 10l9-6 9 6v10H3zM7 20v-6h10v6', bg: '#E7EEFA', fg: '#1D4A8C' },
  { href: '/c/auctions', label: 'إدراج في مزاد', sub: 'من ملف المركبة مباشرة', path: 'M14 4l6 6M11 7l6 6M14 10l-9 9M13 21h8', bg: '#FDF1D6', fg: '#6B4700' },
  { href: '/c/new', label: 'نقل ملكية', sub: 'إجراءات موثّقة لدى مزوّد معتمد', path: 'M7 3h7l5 5v13H7zM14 3v5h5M10 13h6M10 17h6', bg: '#F3E8F7', fg: '#6B2C85' },
];

export default async function ClientHomePage() {
  let orders: Order[] = [];
  let reports: Reports = { byService: [] };
  let approvals: Approval[] = [];
  let vehicles: Vehicle[] = [];
  try {
    [orders, reports, approvals, vehicles] = await Promise.all([
      apiGet<Order[]>('/orders'),
      apiGet<Reports>('/company/reports'),
      apiGet<Approval[]>('/company/approvals'),
      apiGet<Vehicle[]>('/vehicles'),
    ]);
  } catch {
    /* empty */
  }
  const open = orders.filter((o) => ACTIVE.has(o.status));
  const monthSpend = reports.byService.reduce((a, s) => a + Number(s.total_minor), 0);
  const counts = FLEET.map((f) => ({ ...f, n: vehicles.filter((v) => v.status === f.key).length }));
  const fleetTotal = counts.reduce((a, c) => a + c.n, 0);
  const live = open.slice(0, 4);

  const card: React.CSSProperties = { background: '#FFFFFF', border: '1px solid #E6E4DE', borderRadius: 16, boxShadow: '0 1px 2px rgba(14,27,36,0.04)' };

  return (
    <>
      <Topbar section="شركة الأفق" page="الرئيسية" action="طلب جديد" actionHref="/c/new" resolveHref={hrefFor} />
      <main style={{ padding: '28px 32px', display: 'flex', flexDirection: 'column', gap: 22 }}>
        <div>
          <h1 style={{ margin: 0, fontFamily: "'Readex Pro', sans-serif", fontSize: 28, fontWeight: 600 }}>مرحباً بك</h1>
          <p style={{ margin: '6px 0 0', color: '#5A6670' }}>أسطولك اليوم: {fleetTotal} مركبة · {open.length} {open.length === 1 ? 'طلباً مفتوحاً' : 'طلباً مفتوحاً'}{approvals.length ? ` · ${approvals.length} إجراء ينتظر موافقتك` : ''}.</p>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(200px,1fr))', gap: 14 }}>
          {QA.map((q, i) => (
            <a key={i} href={q.href} style={{ display: 'flex', gap: 12, padding: 18, borderRadius: 16, background: '#FFFFFF', border: '1px solid #E6E4DE', textDecoration: 'none', color: '#0E1B24', alignItems: 'center' }}>
              <span style={{ width: 44, height: 44, borderRadius: 12, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, background: q.bg, color: q.fg }}>
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden="true"><path d={q.path} /></svg>
              </span>
              <span><b style={{ fontSize: 16 }}>{q.label}</b><br /><span style={{ fontSize: 13, color: '#5A6670' }}>{q.sub}</span></span>
            </a>
          ))}
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 20, alignItems: 'flex-start' }}>
          <div style={{ flex: '999 1 520px', minWidth: 0, display: 'flex', flexDirection: 'column', gap: 20 }}>
            {approvals[0] ? <ApprovalBanner approval={approvals[0]} /> : null}
            <section style={{ ...card, overflow: 'hidden' }}>
              <div style={{ padding: '18px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #F0EEE8' }}>
                <h2 style={{ margin: 0, fontSize: 18 }}>طلبات جارية</h2>
                <a href="/c/orders" style={{ fontWeight: 600, fontSize: 14, color: '#0F5C4D', textDecoration: 'none' }}>كل الطلبات ←</a>
              </div>
              {live.length ? live.map((o) => {
                const steps = STEPS[o.service] ?? STEPS.transport;
                const at = STEP_AT[o.status] ?? 0;
                return (
                  <div key={o.code} style={{ padding: '16px 20px', borderBottom: '1px solid #F0EEE8', display: 'flex', flexWrap: 'wrap', gap: 16, alignItems: 'center' }}>
                    {o.plate_letters ? <Plate letters={o.plate_letters} digits={o.plate_digits ?? ''} type={pt(o.plate_type)} width={96} /> : null}
                    <div style={{ flex: '1 1 240px', minWidth: 0, display: 'flex', flexDirection: 'column', gap: 6 }}>
                      <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
                        <span style={{ fontFamily: "'Readex Pro', sans-serif", letterSpacing: 1, fontWeight: 600 }} dir="ltr">{o.code}</span>
                        <span style={{ fontSize: 13, color: '#5A6670' }}>{SVC_AR[o.service] ?? o.service} · {o.provider_name}</span>
                      </div>
                      <div style={{ display: 'flex', gap: 4 }}>
                        {steps.map((t, i) => (
                          <div key={i} style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 4 }}>
                            <span style={{ height: 5, borderRadius: 3, background: i < at ? '#0F5C4D' : i === at ? '#E0A526' : '#E6E4DE' }} />
                            <span style={{ fontSize: 11.5, color: '#5A6670' }}>{t}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                );
              }) : <div style={{ padding: 24, textAlign: 'center', color: '#6A747C' }}>لا طلبات جارية.</div>}
            </section>
          </div>

          <div style={{ flex: '1 1 300px', minWidth: 0, display: 'flex', flexDirection: 'column', gap: 20 }}>
            <section style={{ ...card, padding: 20, display: 'flex', flexDirection: 'column', gap: 14 }}>
              <h2 style={{ margin: 0, fontSize: 16 }}>أين أسطولك الآن</h2>
              <div style={{ display: 'flex', height: 14, borderRadius: 7, overflow: 'hidden' }} role="img" aria-label="توزيع الأسطول">
                {counts.filter((c) => c.n > 0).map((c) => <span key={c.key} style={{ width: `${fleetTotal ? (c.n / fleetTotal) * 100 : 0}%`, background: c.color }} />)}
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2,minmax(0,1fr))', gap: 8, fontSize: 13.5 }}>
                {counts.map((c) => (
                  <span key={c.key} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span style={{ width: 10, height: 10, borderRadius: 3, background: c.color }} />{c.label} <b style={{ marginInlineStart: 'auto' }}>{c.n}</b>
                  </span>
                ))}
              </div>
              <a href="/c/vehicles" style={{ fontWeight: 600, fontSize: 14, color: '#0F5C4D', textDecoration: 'none' }}>عرض مركباتي ←</a>
            </section>
            <section style={{ ...card, padding: 20, display: 'flex', flexDirection: 'column', gap: 10 }}>
              <h2 style={{ margin: 0, fontSize: 16 }}>المالية</h2>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14 }}><span style={{ color: '#5A6670' }}>إنفاق الفترة</span><b>{sar(monthSpend)}</b></div>
              <a href="/c/invoices" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: 42, borderRadius: 10, background: '#0E1B24', color: '#FFFFFF', textDecoration: 'none', fontWeight: 700, marginTop: 6 }}>عرض الفواتير</a>
            </section>
          </div>
        </div>
      </main>
    </>
  );
}
