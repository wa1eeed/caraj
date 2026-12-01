/** Customer-app state screens — Offline, GarageEmpty, PaymentFailed. */
import type { ReactNode } from 'react';
import { STATE_ICONS } from './states';

function AppState({
  bg,
  stroke,
  path,
  title,
  description,
  cta,
}: {
  bg: string;
  stroke: string;
  path: string;
  title: ReactNode;
  description: ReactNode;
  cta?: { label: string; href?: string; onClick?: () => void };
}) {
  return (
    <div
      style={{ flex: 1, padding: 28, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 12, textAlign: 'center' }}
    >
      <span style={{ width: 60, height: 60, borderRadius: '50%', background: bg, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <svg width={26} height={26} viewBox="0 0 24 24" fill="none" stroke={stroke} strokeWidth={2} aria-hidden="true">
          <path d={path} />
        </svg>
      </span>
      <b style={{ fontSize: 16 }}>{title}</b>
      <span style={{ color: '#6A747C', fontSize: 13.5 }}>{description}</span>
      {cta ? (
        <a
          href={cta.href}
          onClick={cta.onClick}
          style={{ height: 46, width: '100%', borderRadius: 16, background: '#0B1620', color: '#FFFFFF', textDecoration: 'none', fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center' }}
        >
          {cta.label}
        </a>
      ) : null}
    </div>
  );
}

export function AppOffline() {
  return (
    <AppState
      bg="#F0EEE8"
      stroke="#34424C"
      path={STATE_ICONS.wifiOff}
      title="لا يوجد اتصال"
      description="ستُرسل الصور تلقائياً عند عودة الاتصال."
    />
  );
}

export function AppGarageEmpty({ onAdd }: { onAdd?: () => void }) {
  return (
    <AppState
      bg="#E3EFEA"
      stroke="#0F5C4D"
      path={STATE_ICONS.car}
      title="أضف سيارتك الأولى"
      description="بالتقاط صورة الاستمارة أو رقم الهيكل."
      cta={{ label: 'إضافة سيارة', href: 'AppGarage', onClick: onAdd }}
    />
  );
}

export function AppPaymentFailed({ onRetry }: { onRetry?: () => void }) {
  return (
    <AppState
      bg="#FBE4DD"
      stroke="#912018"
      path={STATE_ICONS.card}
      title="لم يتم الدفع"
      description="رفض البنك العملية. لم يُخصم أي مبلغ."
      cta={{ label: 'جرّب طريقة أخرى', href: 'AppCheckout', onClick: onRetry }}
    />
  );
}

/** Showcase/device wrapper used in Storybook (390×844 app frame). */
export function PhoneFrame({ children, height = 844 }: { children: ReactNode; height?: number }) {
  return (
    <div
      style={{ width: 390, height, background: '#F6F4EF', borderRadius: 32, border: '1px solid #E6E4DE', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}
    >
      {children}
    </div>
  );
}
