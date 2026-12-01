/**
 * Money is integer halalas (CLAUDE.md §8). 1 SAR = 100 halalas. Never floats.
 * In the DB these are `bigint` (*_minor). In TS we use `number` for minor units
 * (safe to ~90 trillion SAR, well beyond any amount here).
 */
export type Minor = number; // integer halalas

export function sarToMinor(sar: number): Minor {
  return Math.round(sar * 100);
}

export function minorToSar(minor: Minor): number {
  return minor / 100;
}

/**
 * Format halalas as the design shows: Western digits, thousands separators,
 * `ر.س` after the number. Decimals shown only when non-zero (e.g. `1,200 ر.س`),
 * unless `decimals: 'always'` (invoices, e.g. `172.50 ر.س`).
 */
export function formatSar(minor: Minor, opts: { decimals?: 'auto' | 'always' } = {}): string {
  const sign = minor < 0 ? '-' : '';
  const abs = Math.abs(Math.trunc(minor));
  const riyals = Math.floor(abs / 100);
  const halalas = abs % 100;
  const grouped = riyals.toLocaleString('en-US');
  const showDecimals = opts.decimals === 'always' || halalas !== 0;
  const dec = showDecimals ? `.${String(halalas).padStart(2, '0')}` : '';
  return `${sign}${grouped}${dec} ر.س`;
}
