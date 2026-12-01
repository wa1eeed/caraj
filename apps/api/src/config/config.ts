/** Runtime configuration (env with safe local defaults). Secrets come from the
 *  secret manager in prod; the gateway reads vendor keys at runtime. */
export type GatewayMode = 'mock' | 'sandbox' | 'production';

export interface AppConfig {
  port: number;
  databaseUrl: string;
  gatewayMode: GatewayMode;
  brand: { ar: string; en: string; domain: string };
}

export function loadConfig(): AppConfig {
  return {
    port: Number(process.env.PORT ?? 4000),
    // Login connection; the API assumes caraj_app/admin/worker per request via SET LOCAL ROLE.
    databaseUrl: process.env.DATABASE_URL ?? 'postgres://localhost:5432/caraj',
    gatewayMode: (process.env.GATEWAY_MODE as GatewayMode) ?? 'mock',
    brand: {
      ar: process.env.CARAJ_BRAND_AR ?? 'كراج',
      en: process.env.CARAJ_BRAND_EN ?? 'CARAJ',
      domain: process.env.CARAJ_DOMAIN ?? 'caraj.sa',
    },
  };
}
