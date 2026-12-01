'use client';
/** DataTable — .th/.td styling (StatesShowcase CSS); row hover/selection #F1F7F4;
 *  horizontal scroll in its own box on narrow screens (docs/09). */
import { useState, type CSSProperties, type ReactNode } from 'react';

export interface Column<T> {
  key: string;
  header: ReactNode;
  render: (row: T) => ReactNode;
  align?: 'right' | 'left' | 'center';
}

const TH: CSSProperties = { textAlign: 'right', fontSize: 12, color: '#5A6670', fontWeight: 600, padding: '12px 14px', borderBottom: '1px solid #E6E4DE', background: '#FAFAF8', whiteSpace: 'nowrap' };
const TD: CSSProperties = { padding: '12px 14px', borderBottom: '1px solid #F0EEE8', fontSize: 14, whiteSpace: 'nowrap' };

export function DataTable<T>({
  columns,
  rows,
  getRowKey,
  selectedKey,
  onRowClick,
}: {
  columns: Column<T>[];
  rows: T[];
  getRowKey: (row: T, index: number) => string;
  selectedKey?: string;
  onRowClick?: (row: T) => void;
}) {
  const [hover, setHover] = useState<string | null>(null);
  return (
    <div style={{ background: '#FFFFFF', border: '1px solid #E6E4DE', borderRadius: 16, overflow: 'hidden' }}>
      <div style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr>
              {columns.map((c) => (
                <th key={c.key} style={{ ...TH, textAlign: c.align ?? 'right' }}>
                  {c.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, idx) => {
              const key = getRowKey(row, idx);
              const highlight = key === selectedKey || key === hover;
              return (
                <tr
                  key={key}
                  onMouseEnter={() => setHover(key)}
                  onMouseLeave={() => setHover(null)}
                  onClick={onRowClick ? () => onRowClick(row) : undefined}
                  style={{ background: highlight ? '#F1F7F4' : 'transparent', cursor: onRowClick ? 'pointer' : 'default' }}
                >
                  {columns.map((c) => (
                    <td key={c.key} style={{ ...TD, textAlign: c.align ?? 'right' }}>
                      {c.render(row)}
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
