/** Toast — dark(success) / error / warning, per StatesShowcase.dc.html. */
import type { ReactNode } from 'react';

export type ToastVariant = 'success' | 'error' | 'warning';

const TOAST_STYLES: Record<ToastVariant, { bg: string; fg: string; dot: string }> = {
  success: { bg: '#0B1620', fg: '#FFFFFF', dot: '#3FB68B' },
  error: { bg: '#FBE4DD', fg: '#912018', dot: '#D4502F' },
  warning: { bg: '#FDF1D6', fg: '#6B4700', dot: '#D98A1F' },
};

export function Toast({
  variant = 'success',
  message,
  action,
}: {
  variant?: ToastVariant;
  message: ReactNode;
  action?: { label: string; onClick?: () => void };
}) {
  const s = TOAST_STYLES[variant];
  return (
    <div
      role="status"
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 10,
        padding: '12px 14px',
        borderRadius: 12,
        background: s.bg,
        color: s.fg,
        textAlign: 'right',
        fontSize: 14,
        fontWeight: 600,
      }}
    >
      <span style={{ width: 8, height: 8, borderRadius: '50%', background: s.dot }} />
      <span style={{ flex: 1 }}>{message}</span>
      {action ? (
        <button
          type="button"
          onClick={action.onClick}
          style={{ fontWeight: 700, textDecoration: 'underline', background: 'none', border: 0, color: 'inherit', cursor: 'pointer', fontFamily: 'inherit', fontSize: 14 }}
        >
          {action.label}
        </button>
      ) : null}
    </div>
  );
}
