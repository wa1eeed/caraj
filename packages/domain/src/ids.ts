/**
 * Human identifiers (CLAUDE.md §5). TypeScript mirror of the authoritative
 * Postgres functions `app.format_code` / `app.next_code` (db/migrations/0001).
 * The DB owns generation (per-prefix-per-year sequence); this module formats,
 * validates and parses codes client-side and is covered by the same cases as
 * the 43 DB invariant tests.
 *
 * Format: PREFIX + YY + 2 letters + 2 digits, e.g. TR26AK47.
 *  - Letters exclude I and O (24 letters). Digits run 01–99.
 *  - Capacity 24 × 24 × 99 = 57,024 per prefix per year; on overflow the suffix
 *    extends to 3 digits (…AA100).
 *  - `n` is the 0-based sequence index the DB passes (n=0 → …AA01).
 */
export const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ'; // 24 letters, no I, no O
export const CODE_CAP = 24 * 24 * 99; // 57,024 per prefix per year

/** Platform code prefixes (CLAUDE.md §5). Not platform IDs (STM-/PAY-/IMP-/AUD-) are separate. */
export const CODE_PREFIXES = [
  'TR', // transport order
  'ST', // storage order
  'AU', // auction listing
  'AR', // individual's auction-listing request
  'OT', // ownership transfer
  'IN', // invoice
  'US', // user
  'PV', // provider tenant
  'CO', // company tenant
  'VH', // vehicle
  'CL', // claim
  'HC', // handover certificate
  'SE', // provider settlement
  'SP', // support ticket
  'QT', // quote request (sales lead)
] as const;
export type CodePrefix = (typeof CODE_PREFIXES)[number];

// Mirrors app.register_code()'s CHECK: two-letter positions exclude I and O.
export const CODE_RE = /^[A-Z]{2}[0-9]{2}[A-HJ-NP-Z]{2}[0-9]{2,3}$/;

/**
 * Format a code for the 0-based sequence index `n`, exactly as app.format_code does.
 * yy is the 2-digit Riyadh year.
 */
export function formatCode(prefix: string, yy: number, n: number): string {
  if (!Number.isInteger(n) || n < 0) throw new RangeError('n must be a non-negative integer');
  if (!Number.isInteger(yy) || yy < 0 || yy > 99) throw new RangeError('yy must be 00–99');
  const m = n % CODE_CAP;
  const lap = Math.floor(n / CODE_CAP); // overflow laps → 3-digit suffix
  const num = (m % 99) + 1 + lap * 99;
  const t = Math.floor(m / 99);
  const l1 = CODE_ALPHABET[Math.floor(t / 24) % 24];
  const l2 = CODE_ALPHABET[t % 24];
  const suffix = lap === 0 ? String(num).padStart(2, '0') : String(num).padStart(3, '0');
  return `${prefix}${String(yy).padStart(2, '0')}${l1}${l2}${suffix}`;
}

export function isValidCode(code: string): boolean {
  return CODE_RE.test(code);
}

export interface ParsedCode {
  prefix: string;
  yy: number;
  letters: string;
  seq: number;
}

/** Parse a code into parts. Throws on malformed input. */
export function parseCode(code: string): ParsedCode {
  if (!isValidCode(code)) throw new Error(`invalid code format: ${code}`);
  return {
    prefix: code.slice(0, 2),
    yy: Number(code.slice(2, 4)),
    letters: code.slice(4, 6),
    seq: Number(code.slice(6)),
  };
}
