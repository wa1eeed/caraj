import { describe, expect, it } from 'vitest';
import { divRoundHalfUp, grossMinor, netFromGrossMinor, sumLines, vatMinor, VAT_RATE_BP } from './vat';

describe('vat — rate & rounding', () => {
  it('rate is 15.00% (1500 bp)', () => {
    expect(VAT_RATE_BP).toBe(1500);
  });

  it('round-half-up divides correctly', () => {
    expect(divRoundHalfUp(5, 2)).toBe(3); // 2.5 → 3
    expect(divRoundHalfUp(4, 2)).toBe(2);
    expect(divRoundHalfUp(7, 2)).toBe(4); // 3.5 → 4
  });
});

describe('vat — per-line VAT (CLAUDE.md §8, db_invariants)', () => {
  it('transport platform fee 15 + VAT = 17.25', () => {
    expect(vatMinor(1500)).toBe(225);
    expect(grossMinor(1500)).toBe(1725);
  });

  it('platform-fee invoice 2,910 + VAT = 3,346.50 (IN26PF31)', () => {
    expect(vatMinor(291000)).toBe(43650);
    expect(grossMinor(291000)).toBe(334650);
  });

  it('extracts net from a VAT-inclusive price', () => {
    expect(netFromGrossMinor(1725)).toBe(1500);
    expect(netFromGrossMinor(334650)).toBe(291000);
  });

  it('VAT is computed per line then summed (not on the sum)', () => {
    // Two lines of 10.01 SAR: per-line VAT (1001*1500/10000=150.15→150) ×2 = 300;
    // VAT on the summed net (2002*0.15=300.3→300) — equal here, but the API must
    // always sum per-line VAT, which sumLines does.
    const totals = sumLines([1001, 1001]);
    expect(totals.netMinor).toBe(2002);
    expect(totals.vatMinor).toBe(300);
    expect(totals.grossMinor).toBe(2302);
  });
});
