import { describe, expect, it } from 'vitest';
import { formatSar, minorToSar, sarToMinor } from './money';

describe('money — halalas conversions', () => {
  it('converts SAR ↔ halalas', () => {
    expect(sarToMinor(1200)).toBe(120000);
    expect(sarToMinor(17.25)).toBe(1725);
    expect(minorToSar(334650)).toBe(3346.5);
  });
});

describe('money — formatSar (design display)', () => {
  it('shows no decimals when halalas are zero', () => {
    expect(formatSar(120000)).toBe('1,200 ر.س');
  });

  it('shows decimals when non-zero', () => {
    expect(formatSar(1725)).toBe('17.25 ر.س');
    expect(formatSar(17250)).toBe('172.50 ر.س');
  });

  it('forces decimals for invoices with decimals:always', () => {
    expect(formatSar(334650, { decimals: 'always' })).toBe('3,346.50 ر.س');
    expect(formatSar(120000, { decimals: 'always' })).toBe('1,200.00 ر.س');
  });

  it('groups thousands and handles negatives (credit notes)', () => {
    expect(formatSar(9847500)).toBe('98,475 ر.س');
    expect(formatSar(-1725)).toBe('-17.25 ر.س');
  });
});
