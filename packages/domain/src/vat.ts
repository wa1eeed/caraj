import type { Minor } from './money';

/**
 * VAT is 15%, computed per line then rounded half-up, then summed
 * (CLAUDE.md §8, docs/04-money.md). Stored as basis points: 1500 = 15.00%.
 */
export const VAT_RATE_BP = 1500;
const BP_DENOM = 10_000;

/** Integer division rounding halves away from zero (round half-up for positives). */
export function divRoundHalfUp(numerator: number, denominator: number): number {
  if (denominator <= 0) throw new RangeError('denominator must be > 0');
  const sign = numerator < 0 ? -1 : 1;
  const abs = Math.abs(numerator);
  return sign * Math.floor((abs * 2 + denominator) / (denominator * 2));
}

/** VAT amount (halalas) for one line's net (taxable) amount. */
export function vatMinor(netMinor: Minor, rateBp: number = VAT_RATE_BP): Minor {
  return divRoundHalfUp(netMinor * rateBp, BP_DENOM);
}

/** Gross (net + VAT) for a VAT-exclusive line. */
export function grossMinor(netMinor: Minor, rateBp: number = VAT_RATE_BP): Minor {
  return netMinor + vatMinor(netMinor, rateBp);
}

/** Net (taxable) amount back out of a VAT-inclusive price. */
export function netFromGrossMinor(grossAmount: Minor, rateBp: number = VAT_RATE_BP): Minor {
  return divRoundHalfUp(grossAmount * BP_DENOM, BP_DENOM + rateBp);
}

export interface LineTotals {
  netMinor: Minor;
  vatMinor: Minor;
  grossMinor: Minor;
}

/** Totals for a set of VAT-exclusive lines: VAT per line (half-up), then summed. */
export function sumLines(netMinors: readonly Minor[], rateBp: number = VAT_RATE_BP): LineTotals {
  let net = 0;
  let vat = 0;
  for (const line of netMinors) {
    net += line;
    vat += vatMinor(line, rateBp);
  }
  return { netMinor: net, vatMinor: vat, grossMinor: net + vat };
}
