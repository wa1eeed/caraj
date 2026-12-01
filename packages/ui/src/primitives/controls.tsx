'use client';
/** Toggle, SegmentedTabs, FilterChips (docs/09). */
import type { ReactNode } from 'react';

export function Toggle({ checked, onChange, disabled, label }: { checked: boolean; onChange?: (v: boolean) => void; disabled?: boolean; label?: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange?.(!checked)}
      style={{
        width: 44,
        height: 26,
        borderRadius: 999,
        border: 0,
        padding: 0,
        position: 'relative',
        cursor: disabled ? 'not-allowed' : 'pointer',
        background: checked ? '#0F5C4D' : '#DAD7CE',
        transition: 'background 160ms ease',
        flexShrink: 0,
        opacity: disabled ? 0.6 : 1,
      }}
    >
      <span
        style={{
          position: 'absolute',
          top: 2,
          // RTL: on = knob to the left, off = knob to the right
          insetInlineStart: checked ? 2 : 20,
          width: 22,
          height: 22,
          borderRadius: '50%',
          background: '#FFFFFF',
          boxShadow: '0 1px 2px rgba(0,0,0,0.2)',
          transition: 'inset-inline-start 160ms ease',
        }}
      />
    </button>
  );
}

export interface SegItem {
  key: string;
  label: ReactNode;
}
export function SegmentedTabs({ items, value, onChange }: { items: SegItem[]; value: string; onChange?: (key: string) => void }) {
  return (
    <div role="tablist" style={{ display: 'inline-flex', background: '#FFFFFF', border: '1px solid #E6E4DE', borderRadius: 10, padding: 4, gap: 4 }}>
      {items.map((it) => {
        const active = it.key === value;
        return (
          <button
            key={it.key}
            role="tab"
            aria-selected={active}
            onClick={() => onChange?.(it.key)}
            style={{
              height: 36,
              padding: '0 14px',
              borderRadius: 8,
              border: 0,
              fontFamily: 'inherit',
              fontSize: 14,
              fontWeight: active ? 600 : 500,
              cursor: 'pointer',
              background: active ? '#0E1B24' : 'transparent',
              color: active ? '#FFFFFF' : '#5A6670',
            }}
          >
            {it.label}
          </button>
        );
      })}
    </div>
  );
}

export function FilterChips({ items, value, onChange }: { items: SegItem[]; value: string; onChange?: (key: string) => void }) {
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
      {items.map((it) => {
        const active = it.key === value;
        return (
          <button
            key={it.key}
            onClick={() => onChange?.(it.key)}
            style={{
              height: 34,
              padding: '0 14px',
              borderRadius: 999,
              border: active ? '1px solid #0E1B24' : '1px solid #E6E4DE',
              background: active ? '#0E1B24' : '#FFFFFF',
              color: active ? '#FFFFFF' : '#34424C',
              fontFamily: 'inherit',
              fontSize: 13,
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            {it.label}
          </button>
        );
      })}
    </div>
  );
}
