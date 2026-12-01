/** Timeline — newest first, current dot amber (docs/09; WarehouseVehicle, AppCarFile). */
import type { ReactNode } from 'react';

export interface TimelineEntry {
  title: ReactNode;
  time?: ReactNode;
  description?: ReactNode;
  current?: boolean;
}

export function Timeline({ entries }: { entries: TimelineEntry[] }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column' }}>
      {entries.map((e, i) => {
        const last = i === entries.length - 1;
        return (
          <div key={i} style={{ display: 'flex', gap: 12 }}>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
              <span
                style={{ width: 12, height: 12, borderRadius: '50%', background: e.current ? '#F2B33D' : '#0F5C4D', boxShadow: '0 0 0 3px #FFFFFF', flexShrink: 0, marginTop: 3 }}
              />
              {!last ? <span style={{ flex: 1, width: 2, background: '#E6E4DE', marginTop: 2 }} /> : null}
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 2, paddingBottom: last ? 0 : 16 }}>
              {e.time != null ? <span style={{ fontSize: 12, color: '#5A6670' }}>{e.time}</span> : null}
              <b style={{ fontSize: 14 }}>{e.title}</b>
              {e.description != null ? <span style={{ fontSize: 13, color: '#5A6670' }}>{e.description}</span> : null}
            </div>
          </div>
        );
      })}
    </div>
  );
}
