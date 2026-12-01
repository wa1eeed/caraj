import ar from './ar.json';

export { ar };
export type Messages = typeof ar;

/** Dotted-key lookup into the Arabic messages (e.g. t('auth.loginTitle')). */
export function t(key: string): string {
  const parts = key.split('.');
  let node: unknown = ar;
  for (const p of parts) {
    if (node && typeof node === 'object' && p in (node as Record<string, unknown>)) {
      node = (node as Record<string, unknown>)[p];
    } else {
      return key;
    }
  }
  return typeof node === 'string' ? node : key;
}
