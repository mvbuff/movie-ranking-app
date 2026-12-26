import { withAuth } from "next-auth/middleware";
import { NextResponse } from "next/server";

export default withAuth(
  function middleware(req) {
    const { token } = req.nextauth;
    const { pathname } = req.nextUrl;

    // Allow read-only access to the main page for everyone
    if (pathname === '/') {
      return NextResponse.next();
    }

    // Redirect user to change password if required,
    // but don't get them stuck in a loop.
    if (token?.passwordResetRequired && pathname !== "/account/change-password") {
      return NextResponse.redirect(new URL("/account/change-password", req.url));
    }
  },
  {
    callbacks: {
      authorized: ({ token, req }) => {
        const { pathname } = req.nextUrl;

        // Allow read-only access to main page
        if (pathname === '/') {
          return true;
        }

        // Protect all other routes - require authentication
        return !!token;
      },
    },
  }
);

export const config = {
  // Exclude API routes, auth/reset pages, Next static/image assets, and PWA manifest/SW/icons
  matcher: [
    '/((?!api|login|register|forgot-password|reset-password|_next/static|_next/image|favicon.ico|manifest.webmanifest|sw.js|icons/|.*\\.png$|.*\\.svg$).*)',
  ],
};
