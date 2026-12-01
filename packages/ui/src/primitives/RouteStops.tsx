/** RouteStops — numbered dots (pickup green, stops amber, final ink) with a
 *  connector line (docs/09; ClientRequest, TransportOrders). */
import type { ReactNode } from 'react';

export type StopType = 'pickup' | 'stop' | 'final';
export interface RouteStop {
  label: ReactNode;
  sub?: ReactNode;
  type: StopType;
}

const DOT: Record<StopType, string> = { pickup: '#0F5C4D', stop: '#F2B33D', final: '#0E1B24' };

export function RouteStops({ stops }: { stops: RouteStop[] }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column' }}>
      {stops.map((s, i) => {
        const last = i === stops.length - 1;
        return (
          <div key={i} style={{ display: 'flex', gap: 12 }}>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
              <span
                style={{ width: 24, height: 24, borderRadius: '50%', background: DOT[s.type], color: '#FFFFFF', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, fontWeight: 700, flexShrink: 0 }}
              >
                {i + 1}
              </span>
              {!last ? <span style={{ flex: 1, width: 2, background: '#E6E4DE', minHeight: 20 }} /> : null}
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 2, paddingBottom: last ? 0 : 14 }}>
              <b style={{ fontSize: 14 }}>{s.label}</b>
              {s.sub != null ? <span style={{ fontSize: 13, color: '#5A6670' }}>{s.sub}</span> : null}
            </div>
          </div>
        );
      })}
    </div>
  );
}
