import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Lean production container: emit a self-contained server in .next/standalone.
  output: 'standalone',
  // Trace workspace deps from the monorepo root so standalone bundles them.
  outputFileTracingRoot: join(here, '../../'),
  // Consume workspace packages as TypeScript source.
  transpilePackages: ['@caraj/ui', '@caraj/domain', '@caraj/i18n'],
  async rewrites() {
    // Proxy /api/* to the NestJS API so the web and API share an origin and the
    // session cookie flows without CORS. The API serves under /api/v1; client
    // fetches use /api/* and the version is injected here.
    const apiBase = process.env.API_ORIGIN ?? 'http://localhost:4100';
    return [{ source: '/api/:path*', destination: `${apiBase}/api/v1/:path*` }];
  },
};
export default nextConfig;
