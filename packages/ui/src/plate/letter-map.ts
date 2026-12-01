/**
 * Saudi plate letter map (reference/plate-rendering.md §6). NOT a linguistic
 * transliteration — the traffic-authority table pairs certain Arabic letters
 * with unexpected Latin ones (ص→X, م→Z, ع→E, ق→G, ى→V). 17 letters only.
 */
export const LATIN_TO_ARABIC: Record<string, string> = {
  A: 'ا',
  B: 'ب',
  J: 'ح',
  D: 'د',
  R: 'ر',
  S: 'س',
  X: 'ص',
  T: 'ط',
  E: 'ع',
  G: 'ق',
  K: 'ك',
  L: 'ل',
  Z: 'م',
  N: 'ن',
  H: 'ه',
  U: 'و',
  V: 'ى',
};

export const ARABIC_TO_LATIN: Record<string, string> = Object.fromEntries(
  Object.entries(LATIN_TO_ARABIC).map(([latin, arabic]) => [arabic, latin]),
);

/** Alternate input forms normalised to the canonical stored letter. */
export const ARABIC_ALIASES: Record<string, string> = {
  أ: 'ا',
  إ: 'ا',
  آ: 'ا',
  ٱ: 'ا',
  ة: 'ه',
  ھ: 'ه',
  ؤ: 'و',
  ي: 'ى',
  ئ: 'ى',
};

const ARABIC_INDIC = '٠١٢٣٤٥٦٧٨٩';

export function isSupportedPlateLetter(ch: string): boolean {
  const up = ch.toUpperCase();
  if (LATIN_TO_ARABIC[up]) return true;
  return Boolean(ARABIC_TO_LATIN[ARABIC_ALIASES[ch] ?? ch]);
}

export function letterToLatin(ch: string): string | undefined {
  const up = ch.toUpperCase();
  if (LATIN_TO_ARABIC[up]) return up;
  return ARABIC_TO_LATIN[ARABIC_ALIASES[ch] ?? ch];
}

/** Parse a letters input (Latin or Arabic, any aliases) into up to 3 Latin letters. */
export function toLatinLetters(input: string, max = 3): string[] {
  const raw = String(input ?? '').replace(/هـ/g, 'ه');
  const out: string[] = [];
  for (const ch of raw) {
    const latin = letterToLatin(ch);
    if (latin) out.push(latin);
  }
  return out.slice(0, max);
}

export function normalizeArabicLetters(input: string): string[] {
  return toLatinLetters(input).map((l) => LATIN_TO_ARABIC[l]);
}

/** Normalise Eastern-Arabic / Persian / Western digits to Western, keep digits only. */
export function normalizePlateNumbers(input: string, max = 4): string {
  return String(input ?? '')
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x660))
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x6f0))
    .replace(/\D/g, '')
    .slice(0, max);
}

export function toArabicIndicDigits(input: string): string {
  return String(input).replace(/[0-9]/g, (d) => ARABIC_INDIC[Number(d)]);
}

export function toWesternDigits(input: string): string {
  return normalizePlateNumbers(input, Infinity as unknown as number);
}
