import type { PillTone } from '@caraj/ui';

export interface Order {
  code: string;
  service: string;
  status: string;
  customer_kind?: string;
  price_minor?: string | number;
  total_minor: string | number;
  platform_fee_minor?: string | number;
  platform_fee_vat_minor?: string | number;
  customer_name_snapshot?: string | null;
  driver_name?: string | null;
  scheduled_at?: string | null;
  created_at?: string;
  vehicle_code?: string;
  plate_letters?: string;
  plate_digits?: string;
  plate_type?: string;
  make?: string;
  model?: string;
  year?: number;
  provider_name?: string;
  provider_code?: string;
  from_label?: string | null;
  to_label?: string | null;
}

export const SERVICE_AR: Record<string, string> = {
  transport: 'نقل',
  assessment: 'نقل · تقدير',
  storage: 'تخزين',
  auction: 'مزاد',
  ownership: 'نقل ملكية',
};

export const ORDER_STATUS: Record<string, { label: string; tone: PillTone }> = {
  draft: { label: 'مسودة', tone: 'neutral' },
  awaiting_approval: { label: 'بانتظار موافقة', tone: 'warning' },
  awaiting_customer: { label: 'بانتظار موافقتك', tone: 'danger' },
  pending_provider: { label: 'بانتظار الإسناد', tone: 'danger' },
  accepted: { label: 'مقبول', tone: 'info' },
  assigned: { label: 'مُسند', tone: 'info' },
  in_progress: { label: 'قيد التنفيذ', tone: 'warning' },
  delivered: { label: 'مُسلّم', tone: 'success' },
  completed: { label: 'مكتمل', tone: 'success' },
  cancelled: { label: 'ملغى', tone: 'neutral' },
  rejected: { label: 'مرفوض', tone: 'danger' },
  expired: { label: 'منتهٍ', tone: 'neutral' },
};

export const sar = (minor: string | number) => Number(minor) / 100;
export const money = (minor: string | number) => (Number(minor) === 0 ? '—' : `${sar(minor).toLocaleString('en-US', { minimumFractionDigits: sar(minor) % 1 ? 2 : 0 })} ر.س`);

export function routeLabel(o: Order): string {
  if (!o.from_label && !o.to_label) return '—';
  if (o.from_label === o.to_label) return o.from_label ?? '—';
  return `${o.from_label ?? '—'} ← ${o.to_label ?? '—'}`;
}

export function vehicleLabel(o: Order): string {
  return [o.make, o.model, o.year].filter(Boolean).join(' ');
}
