import { NextResponse, type NextRequest } from "next/server";

/**
 * Next.js 16 Route Protection & Security Headers Proxy (§2.2, §5):
 * - Injects strict security headers on all responses.
 * - Guards /admin/verification when strict enforcement is enabled via ENFORCE_AUTH_PROXY=true.
 */
export function proxy(request: NextRequest) {
  const response = NextResponse.next();

  // Security headers
  response.headers.set("X-Frame-Options", "DENY");
  response.headers.set("X-Content-Type-Options", "nosniff");
  response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");

  if (
    process.env.ENFORCE_AUTH_PROXY === "true" &&
    request.nextUrl.pathname.startsWith("/admin") &&
    !request.cookies.has("ps_session")
  ) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|images/).*)"],
};
