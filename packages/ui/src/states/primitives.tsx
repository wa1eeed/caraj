/**
 * Shared building blocks for the unified state components
 * (design-source/StatesShowcase.dc.html). Every list/page uses these — never
 * invent a new empty/error/locked state (CLAUDE.md §0.4).
 */
import type { CSSProperties, ReactNode } from 'react';

export interface StateAction {
  label: string;
  href?: string;
  onClick?: () => void;
  /** primary = brand, secondary = white/line, dark = ink-deep. */
  variant?: 'primary' | 'secondary' | 'dark';
}

/** Centered state panel: the inner block used inside a page card. */
export function StatePanel({ children, minHeight = 240 }: { children: ReactNode; minHeight?: number }) {
  return (
    <div
      style={{
        padding: 24,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 10,
        textAlign: 'center',
        minHeight,
        boxSizing: 'border-box',
      }}
    >
      {children}
    </div>
  );
}

export function IconCircle({ bg, stroke, path, size = 60 }: { bg: string; stroke: string; path: string; size?: number }) {
  return (
    <span
      style={{ width: size, height: size, borderRadius: '50%', background: bg, display: 'flex', alignItems: 'center', justifyContent: 'center' }}
    >
      <svg width={26} height={26} viewBox="0 0 24 24" fill="none" stroke={stroke} strokeWidth={2} aria-hidden="true">
        <path d={path} />
      </svg>
    </span>
  );
}

export function StateTitle({ children }: { children: ReactNode }) {
  return <b style={{ fontSize: 16 }}>{children}</b>;
}

export function StateText({ children, maxWidth }: { children: ReactNode; maxWidth?: number }) {
  return <span style={{ color: '#5A6670', fontSize: 13.5, maxWidth }}>{children}</span>;
}

const ACTION_BASE: CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  fontFamily: 'inherit',
  textDecoration: 'none',
  cursor: 'pointer',
  borderRadius: 10,
};
const ACTION_VARIANTS: Record<NonNullable<StateAction['variant']>, CSSProperties> = {
  primary: { height: 42, padding: '0 16px', background: '#0F5C4D', color: '#FFFFFF', fontWeight: 700, border: 0 },
  secondary: { height: 40, padding: '0 14px', background: '#FFFFFF', color: '#0E1B24', fontWeight: 600, border: '1px solid #CFCBC0' },
  dark: { height: 40, padding: '0 14px', background: '#0E1B24', color: '#FFFFFF', fontWeight: 700, border: 0 },
};

export function ActionControl({ action }: { action: StateAction }) {
  const style = { ...ACTION_BASE, ...ACTION_VARIANTS[action.variant ?? 'primary'] };
  if (action.href) {
    return (
      <a href={action.href} style={style}>
        {action.label}
      </a>
    );
  }
  return (
    <button type="button" onClick={action.onClick} style={style}>
      {action.label}
    </button>
  );
}
