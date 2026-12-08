import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

const PROTECTED_INVESTOR_PREFIXES = [
  '/dashboard',
  '/portfolio',
  '/my-investments',
  '/wallet',
  '/deposit',
  '/withdraw',
  '/transactions',
  '/statements',
  '/kyc',
  '/bank-accounts',
  '/notifications',
  '/referrals',
  '/profile',
  '/security',
];

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const hasAuthHint = request.cookies.get('ti_auth')?.value === '1';
  const isAdminHint = request.cookies.get('ti_admin')?.value === '1';

  const isInvestorProtected = PROTECTED_INVESTOR_PREFIXES.some(
    (p) => pathname === p || pathname.startsWith(`${p}/`),
  );

  if (isInvestorProtected && !hasAuthHint) {
    const loginUrl = new URL('/login', request.url);
    loginUrl.searchParams.set('next', pathname);
    return NextResponse.redirect(loginUrl);
  }

  if (pathname === '/admin' || pathname.startsWith('/admin/')) {
    if (!hasAuthHint) {
      const loginUrl = new URL('/login', request.url);
      loginUrl.searchParams.set('next', pathname);
      return NextResponse.redirect(loginUrl);
    }
    if (!isAdminHint) {
      return NextResponse.redirect(new URL('/dashboard', request.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    '/dashboard/:path*',
    '/portfolio/:path*',
    '/my-investments/:path*',
    '/wallet/:path*',
    '/deposit/:path*',
    '/withdraw/:path*',
    '/transactions/:path*',
    '/statements/:path*',
    '/kyc/:path*',
    '/bank-accounts/:path*',
    '/notifications/:path*',
    '/referrals/:path*',
    '/profile/:path*',
    '/security/:path*',
    '/admin/:path*',
  ],
};

