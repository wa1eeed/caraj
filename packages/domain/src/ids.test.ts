import { describe, expect, it } from 'vitest';
import { CODE_ALPHABET, CODE_CAP, formatCode, isValidCode, parseCode } from './ids';

describe('ids — formatCode (mirrors app.format_code + the 43 DB invariants)', () => {
  it('first code of the year (n=0) is TR26AA01', () => {
    expect(formatCode('TR', 26, 0)).toBe('TR26AA01');
  });

  it('n=1604 → TR26AS21 (matches AdminBilling / db_invariants)', () => {
    expect(formatCode('TR', 26, 1604)).toBe('TR26AS21');
  });

  it('last 2-digit code is TR26ZZ99 at n=57023 (cap-1)', () => {
    expect(formatCode('TR', 26, CODE_CAP - 1)).toBe('TR26ZZ99');
  });

  it('overflow switches to 3 digits: n=57024 → TR26AA100', () => {
    expect(formatCode('TR', 26, CODE_CAP)).toBe('TR26AA100');
  });

  it('digits run 01–99 and roll the letter pair', () => {
    expect(formatCode('ST', 26, 98)).toBe('ST26AA99');
    expect(formatCode('ST', 26, 99)).toBe('ST26AB01');
  });

  it('rejects negative or non-integer n', () => {
    expect(() => formatCode('TR', 26, -1)).toThrow();
    expect(() => formatCode('TR', 26, 1.5)).toThrow();
  });
});

describe('ids — alphabet excludes I and O', () => {
  it('has exactly 24 letters and no I/O', () => {
    expect(CODE_ALPHABET).toHaveLength(24);
    expect(CODE_ALPHABET).not.toContain('I');
    expect(CODE_ALPHABET).not.toContain('O');
  });

  it('never emits I or O in the letter pair across a full year', () => {
    for (let n = 0; n < CODE_CAP; n += 97) {
      const letters = formatCode('VH', 26, n).slice(4, 6);
      expect(letters).not.toMatch(/[IO]/);
    }
  });
});

describe('ids — isValidCode / parseCode', () => {
  it('accepts well-formed codes (2- and 3-digit)', () => {
    expect(isValidCode('TR26AS21')).toBe(true);
    expect(isValidCode('IN26PF31')).toBe(true); // prefix letters may be any A–Z
    expect(isValidCode('TR26AA100')).toBe(true);
  });

  it('rejects I/O in the letter pair and malformed codes', () => {
    expect(isValidCode('TR26AI21')).toBe(false);
    expect(isValidCode('TR26AO21')).toBe(false);
    expect(isValidCode('TR26A121')).toBe(false);
    expect(isValidCode('tr26as21')).toBe(false);
  });

  it('parseCode splits parts', () => {
    expect(parseCode('TR26AS21')).toEqual({ prefix: 'TR', yy: 26, letters: 'AS', seq: 21 });
    expect(() => parseCode('bad')).toThrow();
  });
});
