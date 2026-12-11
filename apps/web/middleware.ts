import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

// Public, no-session routes: marketing, auth, legal, pricing, public help.
const PUBLIC = ['/', '/login', '/signup', '/register', '/pricing', '/legal', '/help'];
function isPublic(path: string): boolean {
  if (path.startsWith('/auth')) return true; // password recovery etc.
  return PUBLIC.some((p) => path === p || path.startsWith(p + '/'));
}

// Portal routes require a session. We check cookie presence (cheap, edge-safe);
// invalid/expired sessions are still rejected server-side by the API guards.
export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  if (isPublic(pathname) || req.cookies.has('caraj_session')) return NextResponse.next();
  const url = req.nextUrl.clone();
  url.pathname = '/login';
  url.searchParams.set('next', pathname);
  return NextResponse.redirect(url);
}

export const config = {
  // Skip Next internals, API proxy, and static files (anything with a dot).
  matcher: ['/((?!api|_next/static|_next/image|favicon.ico|.*\\.).*)'],
};
