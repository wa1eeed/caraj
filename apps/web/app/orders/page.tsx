import { AppNav } from '@caraj/ui';
import { apiGet } from '@/lib/api';
import { hrefFor } from '@/lib/routes';
import { AppActivityList, type ActItem, type ActTone } from '@/components/orders/AppActivityList';
import type { Order } from '@/lib/orders';

interface Mine {
  bids: { code: string; status: string; current_bid_minor?: string | number; my_max?: string | number; make?: string; model?: string; year?: number }[];
  won: { code: string; stage: string; make?: string; model?: string; year?: number }[];
  sell: { code: string; status: string; make?: string; model?: string; year?: number; provider_name?: string }[];
}
interface Claim { code: string; type: string; status: string; order_code?: string; make?: string; model?: string; year?: number; deadline_at?: string }

const car = (x: { make?: string; model?: string; year?: number }) => [x.make, x.model, x.year].filter(Boolean).join(' ');
const ACTIVE_ORDER = new Set(['pending_provider', 'awaiting_customer', 'awaiting_approval', 'accepted', 'assigned', 'in_progress', 'delivered']);
const ORDER_ST: Record<string, [string, ActTone]> = {
  pending_provider: ['بانتظار المزوّد', 'pur'], awaiting_customer: ['بانتظار تأكيدك', 'warn'], awaiting_approval: ['بانتظار الاعتماد', 'warn'],
  accepted: ['مقبول', 'info'], assigned: ['مُسند', 'info'], in_progress: ['في الطريق', 'info'], delivered: ['سُلّمت', 'ok'],
  completed: ['مكتمل', 'ok'], cancelled: ['ملغى', 'neu'], rejected: ['ملغى', 'neu'], expired: ['منتهٍ', 'neu'], draft: ['مسودة', 'neu'],
};
const SELL_ST: Record<string, [string, ActTone, 'active' | 'done']> = {
  new: ['قيد المراجعة', 'pur', 'active'], inspection_booked: ['موعد فحص', 'pur', 'active'], need_more_photos: ['بانتظار صور', 'warn', 'active'],
  accepted: ['مقبول · للإدراج', 'info', 'active'], listed: ['مُدرج في مزاد', 'info', 'active'], declined: ['مرفوض', 'bad', 'done'], withdrawn: ['مسحوب', 'neu', 'done'],
};
const WON_ST: Record<string, [string, ActTone, 'active' | 'done']> = {
  payment: ['بانتظار السداد', 'warn', 'active'], ownership: ['نقل الملكية', 'info', 'active'], delivery: ['التسليم', 'info', 'active'],
  seller_payout: ['مكتملة', 'ok', 'done'], done: ['مكتملة', 'ok', 'done'], defaulted: ['متعثرة', 'bad', 'done'],
};
const CLAIM_ST: Record<string, [string, ActTone, 'active' | 'done']> = {
  new: ['قيد المراجعة', 'warn', 'active'], awaiting_provider: ['بانتظار رد المزوّد', 'warn', 'active'], awaiting_decision: ['بانتظار القرار', 'warn', 'active'],
  escalated: ['مُصعّدة', 'warn', 'active'], appealed: ['استئناف', 'warn', 'active'], compensated: ['عُوّضت', 'ok', 'done'], rejected: ['مرفوضة', 'bad', 'done'], closed: ['مغلقة', 'neu', 'done'],
};
const CLAIM_TYPE: Record<string, string> = { damage: 'ضرر', delay: 'تأخير', loss: 'فقد', other: 'أخرى' };

function buildItems(orders: Order[], mine: Mine, claims: Claim[]): ActItem[] {
  const items: ActItem[] = [];
  for (const o of orders) {
    if (o.service === 'auction' || o.service === 'ownership') continue; // auction purchases come from `mine`
    const kind = o.service === 'storage' ? 'st' : 'tr';
    const [label, tone] = ORDER_ST[o.status] ?? ['—', 'neu'];
    const route = [o.from_label, o.to_label].filter(Boolean).join(' ← ');
    items.push({
      kind, code: o.code, status: label, tone,
      title: `${o.service === 'storage' ? 'تخزين' : 'نقل'} ${car(o)}`.trim(),
      detail: [o.provider_name, kind === 'tr' ? route : null].filter(Boolean).join(' · ') || '—',
      href: o.service === 'storage' ? `/storage/${o.code}` : `/orders/${o.code}`,
      group: ACTIVE_ORDER.has(o.status) ? 'active' : 'done',
    });
  }
  for (const s of mine.sell) {
    const [label, tone, group] = SELL_ST[s.status] ?? ['—', 'neu', 'active'];
    items.push({ kind: 'au', code: s.code, status: label, tone, group, title: `بيع ${car(s)} في مزاد`, detail: s.provider_name ?? 'طلب إدراج', href: '/my-auctions' });
  }
  for (const b of mine.bids) {
    if (b.status !== 'live') continue;
    const leading = Number(b.my_max) >= Number(b.current_bid_minor);
    items.push({ kind: 'au', code: b.code, status: leading ? 'الأعلى' : 'تجاوزك مزايد', tone: leading ? 'ok' : 'bad', group: 'active', title: `مزايدة ${car(b)}`, detail: `أعلى مزايدة ${Math.round(Number(b.current_bid_minor) / 100).toLocaleString('en-US')} ر.س`, href: '/my-auctions' });
  }
  for (const w of mine.won) {
    const [label, tone, group] = WON_ST[w.stage] ?? ['—', 'neu', 'active'];
    items.push({ kind: 'au', code: w.code, status: label, tone, group, title: `شراء ${car(w)}`, detail: 'فزت بالمزاد', href: '/my-auctions' });
  }
  for (const c of claims) {
    const [label, tone, group] = CLAIM_ST[c.status] ?? ['قيد المراجعة', 'warn', 'active'];
    items.push({ kind: 'cl', code: c.code, status: label, tone, group, title: `مطالبة · ${CLAIM_TYPE[c.type] ?? c.type}`, detail: `على ${c.order_code ?? '—'}`, href: c.order_code ? `/orders/${c.order_code}` : '/orders' });
  }
  return items;
}

export default async function AppOrdersPage() {
  let orders: Order[] = [];
  let mine: Mine = { bids: [], won: [], sell: [] };
  let claims: Claim[] = [];
  try {
    [orders, mine, claims] = await Promise.all([
      apiGet<Order[]>('/orders'),
      apiGet<Mine>('/auctions/mine'),
      apiGet<Claim[]>('/money/claims'),
    ]);
  } catch {
    /* empty */
  }
  const items = buildItems(orders, mine, claims);
  return (
    <div dir="rtl" style={{ fontFamily: "'IBM Plex Sans Arabic', sans-serif", background: '#F6F4EF', minHeight: '100vh', color: '#0B1620' }}>
      <div style={{ maxWidth: 420, margin: '0 auto', padding: '24px 18px 110px', display: 'flex', flexDirection: 'column', gap: 16 }}>
        <h1 style={{ margin: 0, fontFamily: "'Readex Pro', sans-serif", fontSize: 30, fontWeight: 600 }}>طلباتي</h1>
        <AppActivityList items={items} />
      </div>
      <div style={{ position: 'fixed', bottom: 16, left: '50%', transform: 'translateX(-50%)' }}>
        <AppNav active="orders" resolveHref={hrefFor} />
      </div>
    </div>
  );
}
