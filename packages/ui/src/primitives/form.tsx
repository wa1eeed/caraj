/** Form primitives — Field/Label, Input, Select, Textarea (docs/09 + StatesShowcase CSS).
 *  44px controls, 10px radius, #CFCBC0 border. Latin islands (plates/IDs) set dir="ltr". */
import type { ReactNode, InputHTMLAttributes, SelectHTMLAttributes, TextareaHTMLAttributes } from 'react';

const CONTROL = {
  height: 44,
  border: '1px solid #CFCBC0',
  borderRadius: 10,
  padding: '0 12px',
  fontFamily: 'inherit',
  fontSize: 14,
  background: '#FFFFFF',
  color: '#0E1B24',
  boxSizing: 'border-box' as const,
  width: '100%',
};

export function Field({ label, hint, children }: { label?: ReactNode; hint?: ReactNode; children: ReactNode }) {
  return (
    <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 13, fontWeight: 600, color: '#34424C' }}>
      {label}
      {children}
      {hint ? <span style={{ fontWeight: 400, fontSize: 12, color: '#5A6670' }}>{hint}</span> : null}
    </label>
  );
}

export function Input(props: InputHTMLAttributes<HTMLInputElement>) {
  const { style, ...rest } = props;
  return <input {...rest} style={{ ...CONTROL, outline: 'none', ...style }} />;
}

export function Textarea(props: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const { style, ...rest } = props;
  return <textarea {...rest} style={{ ...CONTROL, height: undefined, minHeight: 88, padding: '10px 12px', outline: 'none', resize: 'vertical', ...style }} />;
}

export function Select(props: SelectHTMLAttributes<HTMLSelectElement>) {
  const { style, children, ...rest } = props;
  return (
    <select {...rest} style={{ ...CONTROL, appearance: 'none', cursor: 'pointer', ...style }}>
      {children}
    </select>
  );
}
