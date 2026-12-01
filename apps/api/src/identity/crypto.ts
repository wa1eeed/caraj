import { createHash, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';

/** Password hashing with scrypt (no native deps). Format: scrypt$<salt>$<dk>. */
export function hashPassword(password: string): string {
  const salt = randomBytes(16);
  const dk = scryptSync(password, salt, 64);
  return `scrypt$${salt.toString('hex')}$${dk.toString('hex')}`;
}

export function verifyPassword(password: string, stored: string | null | undefined): boolean {
  if (!stored) return false;
  const [scheme, saltHex, hashHex] = stored.split('$');
  if (scheme !== 'scrypt' || !saltHex || !hashHex) return false;
  const dk = scryptSync(password, Buffer.from(saltHex, 'hex'), 64);
  const h = Buffer.from(hashHex, 'hex');
  return dk.length === h.length && timingSafeEqual(dk, h);
}

export function sha256(value: string): string {
  return createHash('sha256').update(value).digest('hex');
}

/** Opaque token (session / reset): the raw value is returned once; only its hash is stored. */
export function newToken(bytes = 32): { raw: string; hash: string } {
  const raw = randomBytes(bytes).toString('hex');
  return { raw, hash: sha256(raw) };
}

/** Password policy: ≥12 chars with lower, upper, digit and symbol (wf-02). */
export function passwordPolicyOk(pw: string): boolean {
  return pw.length >= 12 && /[a-z]/.test(pw) && /[A-Z]/.test(pw) && /\d/.test(pw) && /[^A-Za-z0-9]/.test(pw);
}
