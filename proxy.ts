import { NextResponse, type NextRequest } from "next/server";

import { commerceReady } from "@/lib/site";

const notFound = () =>
  new NextResponse("Not found", { status: 404, headers: { "Content-Type": "text/plain; charset=utf-8", "X-Robots-Tag": "noindex", "Cache-Control": "no-store" } });

/**
 * Basket / checkout / consent pages (Plan D) are a plain 404 unless a money module is on and
 * every secret they need is set (lib/site.ts commerceReady). The pages, actions and the
 * webhook check again on the server.
 *
 * Staff admin gate (Plan C6), before anything renders. Fail closed: unless FEATURE_ADMIN is
 * exactly "true", DATABASE_URL is set and AUTH_ENCRYPTION_KEY is 32 bytes, /admin is a plain
 * 404 (a real status code, not a streamed not-found page). Without a session cookie, every
 * admin page except sign-in redirects there (the pages verify the session again: this is
 * only the cheap first check).
 */
const COOKIE = process.env.NODE_ENV === "production" ? "__Host-rd_staff" : "rd_staff";

function adminConfigured(): boolean {
  if (process.env.FEATURE_ADMIN?.trim() !== "true") return false;
  if (!process.env.DATABASE_URL?.trim()) return false;
  const key = process.env.AUTH_ENCRYPTION_KEY?.trim();
  return Boolean(key) && Buffer.from(key as string, "base64").length === 32;
}

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (!pathname.startsWith("/admin")) return commerceReady(process.env) ? NextResponse.next() : notFound();
  if (!adminConfigured()) return notFound();
  if (pathname !== "/admin/login" && !request.cookies.has(COOKIE)) {
    return NextResponse.redirect(new URL("/admin/login", request.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/admin", "/admin/:path*", "/tokri", "/tokri/:path*", "/en/tokri", "/en/tokri/:path*", "/khata", "/khata/:path*", "/en/khata", "/en/khata/:path*"],
};
