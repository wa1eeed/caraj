/** Unified dashboard + app states — faithful port of StatesShowcase.dc.html. */
import type { ReactNode } from 'react';
import { ActionControl, IconCircle, StatePanel, StateText, StateTitle, type StateAction } from './primitives';

export const STATE_ICONS = {
  list: 'M4 6h16M4 12h16M4 18h10',
  search: 'M11 18a7 7 0 100-14 7 7 0 000 14zM20 20l-3.5-3.5',
  errorTriangle: 'M12 3l9 16H3zM12 10v4M12 17h.01',
  lock: 'M6 11V8a6 6 0 0112 0v3M5 11h14v10H5z',
  layers: 'M12 3l9 5-9 5-9-5zM3 13l9 5 9-5',
  wifiOff: 'M2 8a16 16 0 0120 0M5 12a11 11 0 0114 0M9 16a5 5 0 016 0M12 20h.01M3 3l18 18',
  car: 'M4 15l1.5-5A2 2 0 017.4 8.5h9.2a2 2 0 011.9 1.5L20 15v3H4zM7 18v2M17 18v2',
  card: 'M3 6h18v12H3zM3 10h18M15 15h2',
} as const;

// ── Empty ─────────────────────────────────────────────────────────────────
export function EmptyState({
  tone = 'brand',
  iconPath,
  title,
  description,
  action,
}: {
  tone?: 'brand' | 'neutral';
  iconPath?: string;
  title: ReactNode;
  description: ReactNode;
  action?: StateAction;
}) {
  const palette = tone === 'brand' ? { bg: '#E3EFEA', stroke: '#0F5C4D' } : { bg: '#F0EEE8', stroke: '#34424C' };
  return (
    <StatePanel>
      <IconCircle bg={palette.bg} stroke={palette.stroke} path={iconPath ?? (tone === 'brand' ? STATE_ICONS.list : STATE_ICONS.search)} />
      <StateTitle>{title}</StateTitle>
      <StateText maxWidth={280}>{description}</StateText>
      {action ? <ActionControl action={{ variant: tone === 'brand' ? 'primary' : 'secondary', ...action }} /> : null}
    </StatePanel>
  );
}

// ── Table skeleton ──────────────────────────────────────────────────────────
const SKELETON_ROWS: [number, number][] = [
  [80, 60],
  [65, 45],
  [90, 70],
  [70, 50],
];
const bar = (w: string | number, h: number): React.CSSProperties => ({ height: h, width: w, background: '#ECEAE4', borderRadius: 6 });

export function TableSkeleton({ rows = SKELETON_ROWS, caption = 'هيكل بنفس شكل المحتوى، بدون مؤشر دوّار في منتصف الصفحة' }: { rows?: [number, number][]; caption?: string | null }) {
  return (
    <StatePanel>
      <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: 12 }}>
        {rows.map(([w1, w2], i) => (
          <div key={i} style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
            <span style={{ width: 36, height: 36, background: '#ECEAE4', borderRadius: 6 }} />
            <span style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 6 }}>
              <span style={bar(`${w1}%`, 10)} />
              <span style={bar(`${w2}%`, 8)} />
            </span>
            <span style={{ width: 70, height: 24, borderRadius: 999, background: '#ECEAE4' }} />
          </div>
        ))}
      </div>
      {caption ? <span style={{ color: '#5A6670', fontSize: 12.5 }}>{caption}</span> : null}
    </StatePanel>
  );
}

// ── Error ───────────────────────────────────────────────────────────────────
export function ErrorState({
  title = 'تعذّر تحميل الطلبات',
  description = 'انقطع الاتصال بالخادم. بياناتك محفوظة.',
  retryLabel = 'إعادة المحاولة',
  onRetry,
  refId,
  status,
}: {
  title?: ReactNode;
  description?: ReactNode;
  retryLabel?: string;
  onRetry?: () => void;
  refId?: string;
  status?: number | string;
}) {
  return (
    <StatePanel>
      <IconCircle bg="#FBE4DD" stroke="#912018" path={STATE_ICONS.errorTriangle} />
      <StateTitle>{title}</StateTitle>
      <StateText>{description}</StateText>
      <ActionControl action={{ label: retryLabel, onClick: onRetry, variant: 'dark' }} />
      {refId ? (
        <span dir="ltr" style={{ fontFamily: "'Readex Pro', sans-serif", fontSize: 11.5, color: '#5A6670' }}>
          ref: {refId}
          {status != null ? ` · ${status}` : ''}
        </span>
      ) : null}
    </StatePanel>
  );
}

// ── No permission ───────────────────────────────────────────────────────────
export function NoPermission({
  title = 'هذه الصفحة خارج صلاحياتك',
  description = 'دورك «مشرف عمليات» لا يشمل المالية. اطلب الصلاحية من مالك المنشأة.',
  action,
}: {
  title?: ReactNode;
  description?: ReactNode;
  action?: StateAction;
}) {
  return (
    <StatePanel>
      <IconCircle bg="#FDF1D6" stroke="#6B4700" path={STATE_ICONS.lock} />
      <StateTitle>{title}</StateTitle>
      <StateText maxWidth={300}>{description}</StateText>
      <ActionControl action={{ label: 'طلب صلاحية', variant: 'secondary', ...action }} />
    </StatePanel>
  );
}

// ── Feature locked (entitlement engine) ─────────────────────────────────────
export function FeatureLocked({
  title = 'التتبّع المباشر غير مفعّل',
  description = 'متاح في الخطة الاحترافية، أو كإضافة بـ 300 ر.س شهرياً.',
  action,
}: {
  title?: ReactNode;
  description?: ReactNode;
  action?: StateAction;
}) {
  return (
    <StatePanel>
      <IconCircle bg="#E7EEFA" stroke="#1D4A8C" path={STATE_ICONS.layers} />
      <StateTitle>{title}</StateTitle>
      <StateText maxWidth={300}>{description}</StateText>
      <ActionControl action={{ label: 'تفعيل الإضافة', href: 'ProviderServices', variant: 'primary', ...action }} />
    </StatePanel>
  );
}

// ── Limit reached ───────────────────────────────────────────────────────────
export function LimitReached({
  used = 20,
  max = 20,
  resource = 'سائقاً',
  description = 'لإضافة سائق جديد أضف حزمة 10 سائقين أو رقِّ خطتك.',
  primaryAction = { label: 'إضافة حزمة', variant: 'primary' },
  secondaryAction = { label: 'مقارنة الخطط', variant: 'secondary' },
}: {
  used?: number;
  max?: number;
  resource?: string;
  description?: ReactNode;
  primaryAction?: StateAction;
  secondaryAction?: StateAction;
}) {
  return (
    <StatePanel>
      <div style={{ width: '100%', maxWidth: 340, display: 'flex', flexDirection: 'column', gap: 8, textAlign: 'right' }}>
        <b style={{ fontSize: 15 }}>
          وصلت إلى {used} من {max} {resource}
        </b>
        <div style={{ height: 8, borderRadius: 4, background: '#D98A1F' }} />
        <span style={{ color: '#5A6670', fontSize: 13.5 }}>{description}</span>
        <div style={{ display: 'flex', gap: 8 }}>
          <ActionControl action={primaryAction} />
          <ActionControl action={secondaryAction} />
        </div>
      </div>
    </StatePanel>
  );
}

// ── 404 ─────────────────────────────────────────────────────────────────────
export function NotFound404({
  code = '404',
  title = 'لم نجد الطلب TR26ZZ99',
  description = 'قد يكون الرقم خاطئاً أو الطلب في حساب آخر.',
  action = { label: 'العودة إلى الطلبات', href: 'ClientOrders' },
}: {
  code?: string;
  title?: ReactNode;
  description?: ReactNode;
  action?: StateAction;
}) {
  return (
    <StatePanel>
      <b style={{ fontFamily: "'Readex Pro', sans-serif", fontSize: 56, fontWeight: 600, color: '#0F5C4D', lineHeight: 1 }}>{code}</b>
      <StateTitle>{title}</StateTitle>
      <StateText>{description}</StateText>
      {action ? (
        <a href={action.href} style={{ fontWeight: 700, color: '#0F5C4D', textDecoration: 'none' }}>
          {action.label}
        </a>
      ) : null}
    </StatePanel>
  );
}
