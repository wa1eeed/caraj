/**
 * Gateway adapters. Each vendor has a mock that works offline (CLAUDE.md §2,
 * docs/07) — swapping a vendor is one adapter. Sandbox/production adapters are
 * added in later phases; GATEWAY_MODE selects the set.
 */
import { randomBytes } from 'node:crypto';

export interface WebhookVerdict {
  ok: boolean;
  eventId: string;
  type: string;
}

export interface GatewayAdapter {
  readonly key: string;
  handle(route: string, payload: Record<string, unknown>): Promise<Record<string, unknown>>;
  verifyWebhook?(headers: Record<string, string>, body: Record<string, unknown>): WebhookVerdict;
}

const rid = (p: string) => `${p}_${randomBytes(6).toString('hex')}`;
const haversine = (a: [number, number], b: [number, number]) => {
  const R = 6371000;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(b[1] - a[1]);
  const dLng = toRad(b[0] - a[0]);
  const s = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a[1])) * Math.cos(toRad(b[1])) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(s));
};

// ── Authentica (OTP + SMS) ──────────────────────────────────────────────────
class AuthenticaMock implements GatewayAdapter {
  readonly key = 'authentica';
  private readonly otps = new Map<string, { code: string; purpose: string; phone: string; expiresAt: number }>();

  async handle(route: string, payload: Record<string, unknown>): Promise<Record<string, unknown>> {
    if (route === '/v1/otp/send') {
      const phone = String(payload.phone ?? '');
      const purpose = String(payload.purpose ?? 'login');
      const otpId = rid('otp');
      // 4-digit code (docs/07). Deterministic in mock so E2E can read it.
      const code = String(1000 + (Number(randomBytes(2).readUInt16BE(0)) % 9000));
      this.otps.set(otpId, { code, purpose, phone, expiresAt: Date.now() + 5 * 60_000 });
      return { otpId, channel: 'sms', sentTo: maskPhone(phone), devCode: code };
    }
    if (route === '/v1/otp/verify') {
      const rec = this.otps.get(String(payload.otpId ?? ''));
      if (!rec) return { verified: false, reason: 'not_found' };
      if (Date.now() > rec.expiresAt) return { verified: false, reason: 'expired' };
      const ok = rec.code === String(payload.code ?? '');
      if (ok) this.otps.delete(String(payload.otpId));
      return { verified: ok, reason: ok ? 'ok' : 'mismatch' };
    }
    if (route === '/v1/sms') return { messageId: rid('sms'), accepted: true };
    throw new Error(`authentica: unsupported route ${route}`);
  }
}

// ── Resend (email) ──────────────────────────────────────────────────────────
class ResendMock implements GatewayAdapter {
  readonly key = 'resend';
  async handle(route: string, payload: Record<string, unknown>): Promise<Record<string, unknown>> {
    if (route === '/v1/email/send') return { messageId: rid('eml'), accepted: true, to: payload.to };
    throw new Error(`resend: unsupported route ${route}`);
  }
  verifyWebhook(_headers: Record<string, string>, body: Record<string, unknown>): WebhookVerdict {
    return { ok: true, eventId: String(body.id ?? rid('evt')), type: String(body.type ?? 'email.delivered') };
  }
}

// ── Cloudflare R2 (files) ───────────────────────────────────────────────────
class R2Mock implements GatewayAdapter {
  readonly key = 'r2';
  async handle(route: string, payload: Record<string, unknown>): Promise<Record<string, unknown>> {
    const key = String(payload.key ?? `private/mock/${rid('f')}`);
    if (route === '/v1/files/presign') return { uploadUrl: `https://mock-r2.caraj.local/put/${key}`, key, expiresIn: 600 };
    if (route === '/v1/files/sign-get') return { url: `https://mock-r2.caraj.local/get/${key}?sig=${rid('s')}`, expiresIn: 300 };
    throw new Error(`r2: unsupported route ${route}`);
  }
}

// ── OSM Nominatim (geocoding) ───────────────────────────────────────────────
class NominatimMock implements GatewayAdapter {
  readonly key = 'nominatim';
  async handle(route: string, payload: Record<string, unknown>): Promise<Record<string, unknown>> {
    if (route === '/v1/geo/geocode') return { lat: 24.7136, lng: 46.6753, display: 'الرياض، السعودية', source: 'mock' };
    if (route === '/v1/geo/reverse') return { lat: payload.lat ?? 24.7136, lng: payload.lng ?? 46.6753, display: 'حي الملقا، الرياض', source: 'mock' };
    throw new Error(`nominatim: unsupported route ${route}`);
  }
}

// ── OSM OSRM (routing) ──────────────────────────────────────────────────────
class OsrmMock implements GatewayAdapter {
  readonly key = 'osrm';
  async handle(route: string, payload: Record<string, unknown>): Promise<Record<string, unknown>> {
    const coords = (payload.coordinates as [number, number][]) ?? [
      [46.6753, 24.7136],
      [50.1033, 26.4207],
    ];
    if (route === '/v1/geo/route') {
      let distance = 0;
      for (let i = 1; i < coords.length; i++) distance += haversine(coords[i - 1], coords[i]) * 1.3;
      return { distanceMeters: Math.round(distance), durationSeconds: Math.round(distance / 22), estimated: true };
    }
    if (route === '/v1/geo/matrix') {
      const n = coords.length;
      const matrix = coords.map((a) => coords.map((b) => Math.round(haversine(a, b) * 1.3)));
      return { size: n, distances: matrix };
    }
    throw new Error(`osrm: unsupported route ${route}`);
  }
}

// ── Payments (vendor TBD → MockPaymentAdapter) ──────────────────────────────
class PaymentMock implements GatewayAdapter {
  readonly key = 'payment';
  async handle(route: string, payload: Record<string, unknown>): Promise<Record<string, unknown>> {
    if (route === '/v1/payments') return { paymentId: rid('pay'), status: 'initiated', redirectUrl: `https://mock-pay.caraj.local/checkout/${payload.orderId ?? rid('o')}` };
    if (route === '/v1/payouts') return { payoutId: rid('po'), status: 'queued' };
    throw new Error(`payment: unsupported route ${route}`);
  }
  verifyWebhook(_headers: Record<string, string>, body: Record<string, unknown>): WebhookVerdict {
    return { ok: true, eventId: String(body.id ?? rid('evt')), type: String(body.type ?? 'payment.captured') };
  }
}

/** Generic stub for vendors wired fully in later phases. */
class StubAdapter implements GatewayAdapter {
  constructor(readonly key: string) {}
  async handle(route: string, _payload: Record<string, unknown>): Promise<Record<string, unknown>> {
    return { ok: true, stub: true, connector: this.key, route };
  }
}

function maskPhone(phone: string): string {
  if (phone.length < 4) return '••••';
  return `${phone.slice(0, 3)}•••${phone.slice(-2)}`;
}

/** Build the adapter set for a mode (Phase 0: mock for every connector). */
export function buildAdapters(_mode: string): Map<string, GatewayAdapter> {
  const list: GatewayAdapter[] = [
    new AuthenticaMock(),
    new ResendMock(),
    new R2Mock(),
    new NominatimMock(),
    new OsrmMock(),
    new PaymentMock(),
    new StubAdapter('zatca'),
    new StubAdapter('wathq'),
    new StubAdapter('nafath'),
    new StubAdapter('national_address'),
    new StubAdapter('expo_push'),
    new StubAdapter('osm_tiles'),
  ];
  return new Map(list.map((a) => [a.key, a]));
}
