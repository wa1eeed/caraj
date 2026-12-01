/** StatusPill, Card, KpiTile (docs/09). */
import type { CSSProperties, ReactNode } from 'react';
import { tone, type ToneName } from '../tokens/tokens';

/** Pill/KPI tones have a foreground colour (excludes the border-only `note`). */
export type PillTone = Exclude<ToneName, 'note'>;

export function StatusPill({ toneName = 'neutral', children }: { toneName?: PillTone; children: ReactNode }) {
  const t = tone[toneName];
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', background: t.bg, color: t.fg, fontSize: 12, fontWeight: 700, padding: '3px 10px', borderRadius: 999, whiteSpace: 'nowrap' }}>
      {children}
    </span>
  );
}

export function Card({ children, padding = 16, style }: { children: ReactNode; padding?: number | string; style?: CSSProperties }) {
  return (
    <div style={{ background: '#FFFFFF', border: '1px solid #E6E4DE', borderRadius: 16, boxShadow: '0 1px 2px rgba(14,27,36,0.04)', padding, boxSizing: 'border-box', ...style }}>
      {children}
    </div>
  );
}

export function KpiTile({ label, value, delta, deltaTone }: { label: ReactNode; value: ReactNode; delta?: ReactNode; deltaTone?: PillTone }) {
  return (
    <Card padding={20}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        <span style={{ fontSize: 13, color: '#5A6670' }}>{label}</span>
        <span style={{ fontFamily: "'Readex Pro', sans-serif", fontSize: 28, fontWeight: 600, color: '#0E1B24', lineHeight: 1 }}>{value}</span>
        {delta != null ? (
          <span style={{ fontSize: 12.5, fontWeight: 600, color: deltaTone ? tone[deltaTone].fg : '#5A6670' }}>{delta}</span>
        ) : null}
      </div>
    </Card>
  );
}
