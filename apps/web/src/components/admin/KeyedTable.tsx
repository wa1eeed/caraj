'use client';
import { DataTable, StatusPill, type PillTone, type Column } from '@caraj/ui';

export interface KeyedColumn {
  key: string;
  header: string;
  mono?: boolean; // dir=ltr + Readex (codes/ids/times)
  pill?: Record<string, PillTone>; // render value as a status pill via this tone map
  map?: Record<string, string>; // display-value map (e.g. ok→ناجح)
}

type Row = Record<string, unknown>;

/** Serializable table: the page passes column config (plain objects) + rows. */
export function KeyedTable({ columns, rows, rowKey }: { columns: KeyedColumn[]; rows: Row[]; rowKey: string }) {
  const cols: Column<Row>[] = columns.map((c) => ({
    key: c.key,
    header: c.header,
    render: (r) => {
      const raw = r[c.key];
      const v = raw == null ? '' : String(raw);
      const shown = c.map?.[v] ?? v;
      if (c.pill) return <StatusPill toneName={c.pill[v] ?? 'neutral'}>{shown}</StatusPill>;
      if (c.mono)
        return (
          <span dir="ltr" style={{ fontFamily: "'Readex Pro', sans-serif" }}>
            {shown}
          </span>
        );
      return shown;
    },
  }));
  return <DataTable columns={cols} rows={rows} getRowKey={(r, i) => String(r[rowKey] ?? i)} />;
}
