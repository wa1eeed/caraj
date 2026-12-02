/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Consume workspace packages as TypeScript source.
  transpilePackages: ['@caraj/ui', '@caraj/domain', '@caraj/i18n'],
  async rewrites() {
    // Proxy /api/* to the NestJS API (dev) so the web and API share an origin
    // and the session cookie flows without CORS.
    const apiBase = process.env.API_ORIGIN ?? 'http://localhost:4100';
    // The API serves under /api/v1; client fetches use /api/* and the version is injected here.
    return [{ source: '/api/:path*', destination: `${apiBase}/api/v1/:path*` }];
  },
};
export default nextConfig;
