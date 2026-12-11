import { Topbar } from '@caraj/ui';
import { apiGet } from '@/lib/api';
import { hrefFor } from '@/lib/routes';
import { TransportOrdersList } from '@/components/orders/TransportOrdersList';
import { IncomingOrders } from '@/components/provider/IncomingOrders';
import type { Incoming } from '@/components/provider/IncomingOrders';
import type { Order } from '@/lib/orders';

interface Settlement { net_minor: string | number; status: string }
interface Lot { code: string; make: string; model?: string | null; year?: number | null; current_bid_minor?: string | number | null; bid_count?: number | null; status: string; event_title?: string | null }
interface LotKpis { active?: string; live?: string; bidders?: string; top_bids_minor?: string }
interface OT { code: string; type?: string; status: string; buyer_name?: string | null; make?: string | null; model?: string | null }
const sar = (m: string | number) => (Number(m) / 100).toLocaleString('en-US');

const CARD = { background: '#FFFFFF', border: '1px solid #E6E4DE', borderRadius: 16 } as const;
const Kpi = ({ label, value, sub, tone }: { label: string; value: string; sub?: string; tone?: string }) => (
  <div style={{ flex: '1 1 180px', background: tone ?? '#FFFFFF', border: '1px solid #E6E4DE', borderRadius: 16, padding: 20, display: 'flex', flexDirection: 'column', gap: 4, color: tone ? '#FFFFFF' : '#0E1B24' }}>
    <span style={{ fontSize: 13, color: tone ? '#C3CDD4' : '#6A747C' }}>{label}</span>
    <b style={{ fontFamily: "'Readex Pro', sans-serif", fontSize: 26, fontWeight: 700 }}>{value}</b>
    {sub ? <span style={{ fontSize: 12, color: tone ? '#8FA1AD' : '#8696A1' }}>{sub}</span> : null}
  </div>
);
const OT_ST: Record<string, string> = { documents: 'بانتظار المستندات', verifying: 'قيد التحقّق', submitted: 'رُفع للجهة', transferred: 'اكتمل', rejected: 'مرفوض', cancelled: 'ملغى' };

export default async function ProviderHomePage() {
  // Which modules this provider has activated — the home adapts to them.
  const mods = new Set<string>();
  try {
    const s = await apiGet<{ modules: { module: string; state: string }[] }>('/provider/services');
    s.modules.filter((m) => m.state === 'on').forEach((m) => mods.add(m.module));
  } catch {
    mods.add('transport');
    mods.add('storage');
  }
  const has = (m: string) => mods.has(m);
  const hasOps = has('transport') || has('storage');

  let orders: Order[] = [], settlements: Settlement[] = [], incoming: Incoming[] = [], lots: Lot[] = [], transfers: OT[] = [];
  let lotKpis: LotKpis = {};
  const jobs: Promise<unknown>[] = [apiGet<Settlement[]>('/money/settlements').then((d) => (settlements = d)).catch(() => {})];
  if (hasOps) {
    jobs.push(apiGet<Order[]>('/orders?service=transport').then((d) => (orders = d)).catch(() => {}));
    jobs.push(apiGet<Incoming[]>('/orders/incoming').then((d) => (incoming = d)).catch(() => {}));
  }
  if (has('auction')) jobs.push(apiGet<{ lots: Lot[]; kpis: LotKpis }>('/provider/auctions/lots').then((d) => { lots = d.lots ?? []; lotKpis = d.kpis ?? {}; }).catch(() => {}));
  if (has('ownership')) jobs.push(apiGet<OT[]>('/auctions/ownership').then((d) => (transfers = d)).catch(() => {}));
  await Promise.all(jobs);

  const running = orders.filter((o) => ['assigned', 'in_progress', 'delivered'].includes(o.status)).length;
  const pendingNet = settlements.filter((s) => s.status !== 'paid').reduce((a, s) => a + Number(s.net_minor), 0);
  const openTransfers = transfers.filter((t) => t.status !== 'transferred' && t.status !== 'cancelled').length;
  const action = hasOps ? { label: 'طلب يدوي', href: '/p/new' } : has('auction') ? { label: '+ مزاد جديد', href: hrefFor('AuctionEvents') } : { label: '', href: '#' };

  return (
    <>
      <Topbar section="الرئيسية" page="لوحة المزوّد" action={action.label} actionHref={action.href} resolveHref={hrefFor} />
      <main style={{ padding: '28px 32px', display: 'flex', flexDirection: 'column', gap: 20 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: 12 }}>
          <div>
            <h1 style={{ margin: 0, fontFamily: "'Readex Pro', sans-serif", fontSize: 28, fontWeight: 600 }}>لوحة المزوّد</h1>
            <p style={{ margin: '6px 0 0', color: '#5A6670' }}>{hasOps ? (incoming.length ? `لديك ${incoming.length} ${incoming.length === 1 ? 'طلب جديد' : 'طلبات جديدة'} بانتظار ردّك.` : 'لا طلبات جديدة بانتظار ردّك.') : has('auction') ? `${lotKpis.live ?? 0} لوت مباشر الآن.` : 'نظرة عامة على نشاطك.'}</p>
          </div>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center', ...CARD, padding: '8px 12px', fontSize: 13 }}>
            <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#3FB68B' }} />نشِط الآن
          </div>
        </div>

        <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
          {hasOps ? <><Kpi label="طلبات واردة" value={String(incoming.length)} sub={incoming.length ? 'بحاجة لإجراء' : 'لا جديد'} /><Kpi label="قيد التنفيذ" value={String(running)} /></> : null}
          {has('auction') ? <><Kpi label="لوتات نشطة" value={String(lotKpis.active ?? lots.length)} sub={`${lotKpis.live ?? 0} مباشر`} /><Kpi label="المزايدون" value={String(lotKpis.bidders ?? 0)} /></> : null}
          {has('ownership') ? <Kpi label="نقل ملكية مفتوح" value={String(openTransfers)} /> : null}
          <Kpi label="صافي بانتظار الدفع" value={`${sar(pendingNet)} ر.س`} tone="#0B1620" />
        </div>

        {hasOps ? (
          <>
            <IncomingOrders initial={incoming} />
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h2 style={{ margin: 0, fontSize: 18, fontWeight: 700 }}>الطلبات الحالية</h2>
              <a href="/p/transport" style={{ fontSize: 14, color: '#0F5C4D', textDecoration: 'none', fontWeight: 600 }}>الكل ›</a>
            </div>
            <TransportOrdersList rows={orders.slice(0, 6)} />
          </>
        ) : null}

        {has('auction') ? (
          <section style={{ ...CARD, padding: 0, overflow: 'hidden' }}>
            <div style={{ padding: '16px 20px', borderBottom: '1px solid #EEECE6', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <b style={{ fontSize: 16 }}>أحدث الإدراجات</b>
              <a href={hrefFor('Auctions')} style={{ fontSize: 14, color: '#0F5C4D', textDecoration: 'none', fontWeight: 600 }}>إدارة المزادات ›</a>
            </div>
            {lots.length === 0 ? <div style={{ padding: '22px', textAlign: 'center', color: '#6A747C', fontSize: 14 }}>لا إدراجات بعد.</div> : lots.slice(0, 6).map((l, i) => (
              <a key={l.code} href={`/p/auctions/lots/${l.code}`} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 20px', borderBottom: i < Math.min(6, lots.length) - 1 ? '1px solid #F0ECE3' : 0, textDecoration: 'none', color: '#0E1B24' }}>
                <span style={{ display: 'flex', flexDirection: 'column', gap: 2 }}><b style={{ fontSize: 13.5 }}>{[l.make, l.model, l.year].filter(Boolean).join(' ')}</b><span style={{ fontFamily: "'Readex Pro', sans-serif", fontSize: 12, color: '#6A747C' }} dir="ltr">{l.code}</span></span>
                <span style={{ fontFamily: "'Readex Pro', sans-serif", fontWeight: 600 }} dir="ltr">{Number(l.current_bid_minor ?? 0) > 0 ? `${sar(l.current_bid_minor!)} ر.س · ${l.bid_count ?? 0} مزايدة` : 'لا مزايدات'}</span>
              </a>
            ))}
          </section>
        ) : null}

        {has('ownership') ? (
          <section style={{ ...CARD, padding: 0, overflow: 'hidden' }}>
            <div style={{ padding: '16px 20px', borderBottom: '1px solid #EEECE6', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <b style={{ fontSize: 16 }}>نقل الملكية</b>
              <a href={hrefFor('Ownership')} style={{ fontSize: 14, color: '#0F5C4D', textDecoration: 'none', fontWeight: 600 }}>الكل ›</a>
            </div>
            {transfers.length === 0 ? <div style={{ padding: '22px', textAlign: 'center', color: '#6A747C', fontSize: 14 }}>لا طلبات نقل ملكية.</div> : transfers.slice(0, 5).map((t, i) => (
              <a key={t.code} href={`/p/ownership/${t.code}`} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 20px', borderBottom: i < Math.min(5, transfers.length) - 1 ? '1px solid #F0ECE3' : 0, textDecoration: 'none', color: '#0E1B24' }}>
                <span style={{ fontFamily: "'Readex Pro', sans-serif", fontWeight: 600 }} dir="ltr">{t.code}</span>
                <span style={{ fontSize: 12.5, color: '#5A6670' }}>{OT_ST[t.status] ?? t.status}</span>
              </a>
            ))}
          </section>
        ) : null}
      </main>
    </>
  );
}
