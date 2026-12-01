/** Button — variants and sizes from docs/09 (primary/secondary/dark/amber/
 *  dangerText; 44px dashboard, 52px app). Renders <a> when `href` is given. */
import type { CSSProperties, ReactNode } from 'react';

export type ButtonVariant = 'primary' | 'secondary' | 'dark' | 'amber' | 'dangerText';
export type ButtonSize = 'dashboard' | 'app';

export interface ButtonProps {
  variant?: ButtonVariant;
  size?: ButtonSize;
  href?: string;
  onClick?: () => void;
  disabled?: boolean;
  type?: 'button' | 'submit' | 'reset';
  full?: boolean;
  children: ReactNode;
  style?: CSSProperties;
  'aria-label'?: string;
}

const VARIANTS: Record<ButtonVariant, CSSProperties> = {
  primary: { background: '#0F5C4D', color: '#FFFFFF', fontWeight: 700, border: 0 },
  secondary: { background: '#FFFFFF', color: '#0E1B24', fontWeight: 600, border: '1px solid #CFCBC0' },
  dark: { background: '#0B1620', color: '#FFFFFF', fontWeight: 700, border: 0 },
  amber: { background: '#F2B33D', color: '#0B1620', fontWeight: 700, border: 0 },
  dangerText: { background: 'transparent', color: '#912018', fontWeight: 600, border: 0 },
};

export function Button({
  variant = 'primary',
  size = 'dashboard',
  href,
  onClick,
  disabled,
  type = 'button',
  full,
  children,
  style,
  ...rest
}: ButtonProps) {
  const height = size === 'app' ? 52 : 44;
  const base: CSSProperties = {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    height,
    padding: size === 'app' ? '0 20px' : '0 18px',
    borderRadius: size === 'app' ? 16 : 10,
    fontFamily: 'inherit',
    fontSize: size === 'app' ? 16 : 14,
    textDecoration: 'none',
    cursor: disabled ? 'not-allowed' : 'pointer',
    width: full ? '100%' : undefined,
    ...VARIANTS[variant],
    ...(disabled ? { background: '#DAD7CE', color: '#FFFFFF', border: 0 } : {}),
    ...style,
  };
  if (href && !disabled) {
    return (
      <a href={href} style={base} {...rest}>
        {children}
      </a>
    );
  }
  return (
    <button type={type} onClick={onClick} disabled={disabled} style={base} {...rest}>
      {children}
    </button>
  );
}
