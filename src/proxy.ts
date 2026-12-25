import { type NextRequest, NextResponse } from "next/server";

import { COOKIE } from "@/constants/cookies";
import { PUBLIC_ROUTES, ROUTES } from "@/constants/routes";

/**
 * Optimistic redirect only: is there a session cookie at all?
 * Real validation happens in every BFF route (withSession); pages hold no data (D15).
 */
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const hasSession = request.cookies.has(COOKIE.session);
  const isPublic = PUBLIC_ROUTES.some(
    (route) => pathname === route || pathname.startsWith(`${route}/`),
  );

  if (!hasSession && !isPublic) {
    return NextResponse.redirect(new URL(ROUTES.login, request.url));
  }
  return NextResponse.next();
}

export const config = {
  // Skip BFF routes, Next internals, the service worker, manifest and static files.
  matcher: [
    "/((?!api/|_next/|manifest.webmanifest|icons/|favicon.ico|robots.txt|.*\\.[a-z0-9]+$).*)",
  ],
};
