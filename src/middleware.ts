import { withAuth } from 'next-auth/middleware';
import { NextResponse } from 'next/server';

export default withAuth(
  function middleware(req) {
    const token = req.nextauth.token;
    const path = req.nextUrl.pathname;

    // Redirect to dashboard if accessing login while authenticated
    if (path === '/login' && token) {
      return NextResponse.redirect(new URL('/dashboard', req.url));
    }

    // Role-based access control (future-proofing)
    if (path.startsWith('/admin') && token?.role !== 'ADMIN') {
      return NextResponse.redirect(new URL('/dashboard', req.url));
    }

    return NextResponse.next();
  },
  {
    callbacks: {
      authorized: ({ token, req }) => {
        const path = req.nextUrl.pathname;

        // Public paths that don't require authentication
        const publicPaths = ['/login', '/register', '/api/auth'];
        const isPublicPath = publicPaths.some(p => path.startsWith(p));

        if (isPublicPath) return true;

        // All other paths require authentication
        return !!token;
      },
    },
  }
);

export const config = {
  matcher: [
    '/((?!api/auth|api/register|_next/static|_next/image|favicon.ico|.*\\.png$).*)',
  ],
};