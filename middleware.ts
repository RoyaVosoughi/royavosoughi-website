import createMiddleware from "next-intl/middleware";
import { NextResponse, type NextRequest } from "next/server";

import { routing } from "./i18n/routing";
import { refreshAuthSession } from "./lib/auth/middleware";

const intlMiddleware = createMiddleware(routing);

/** True for a change request whose Origin is not this site. */
function isCrossOrigin(request: NextRequest): boolean {
  const origin = request.headers.get("origin");
  if (!origin || ["GET", "HEAD", "OPTIONS"].includes(request.method)) return false;
  try {
    return new URL(origin).host !== request.headers.get("host");
  } catch {
    return true; // "null" or not a web address
  }
}

export default async function middleware(request: NextRequest) {
  if (request.nextUrl.pathname.startsWith("/api/admin")) {
    return isCrossOrigin(request) ? NextResponse.json({ error: "bad_origin" }, { status: 403 }) : NextResponse.next();
  }
  const response = intlMiddleware(request);
  return refreshAuthSession(request, response);
}

export const config = {
  // Run on everything except API routes, the internal admin panel (its own
  // English-only tree outside [locale] — see app/admin/layout.tsx), the
  // client-facing proposal/contract pages (their language comes from the
  // document itself, not the URL — see app/(documents)/layout.tsx), Next
  // internals, and files with an extension (images, svg, robots.txt, …).
  matcher: ["/api/admin/:path*", "/((?!api|admin|proposal/|contract/|_next|_vercel|.*\\..*).*)"],
};
