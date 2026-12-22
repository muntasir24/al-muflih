import { NextRequest, NextResponse } from "next/server";
import { getSessionCookie } from "better-auth/cookies";

/**
 * Next.js 16 lightweight route guard.
 * Checks for the Better Auth HttpOnly session cookie without waking Neon Postgres.
 * Full cryptographic + database session validation runs in `requireOwner()`.
 */
export function proxy(request: NextRequest) {
  const sessionCookie = getSessionCookie(request);

  if (!sessionCookie) {
    return NextResponse.redirect(new URL("/auth/sign-in", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/ibadah/:path*",
    "/syllabus/:path*",
    "/exams/:path*",
    "/vocab/:path*",
    "/constitution/:path*",
    "/writing/:path*",
    "/viva/:path*",
    "/newspaper/:path*",
    "/analytics/:path*",
    "/resources/:path*",
    "/settings/:path*",
  ],
};
