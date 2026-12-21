import { NextResponse, type NextRequest } from "next/server";

import { commerceReady, readFeatures, remindersReady } from "@/lib/site";

const notFound = () =>
  new NextResponse("Not found", { status: 404, headers: { "Content-Type": "text/plain; charset=utf-8", "X-Robots-Tag": "noindex", "Cache-Control": "no-store" } });

/**
 * Basket / checkout / consent pages (Plan D) are a plain 404 unless a money module is on and
 * every secret they need is set (lib/site.ts commerceReady). The pages, actions and the
 * webhook check again on the server.
 *
 * Seva booking pages and the proof links (/seva/<slug>, /seva/praman/…; Plan E) also need the
 * seva switch. /seva itself is the static information page and is never gated.
 *
 * Donations (/daan, the receipt links /daan/rasid/…; Plan F) need the donations switch too:
 * with it off the whole section is a 404 and leaves no trace.
 *
 * Prasad (/prasad, /prasad/<slug>, the invoice links /prasad/bill/…; Plan G) needs the prasad
 * switch (flag + FSSAI + the CA's GST decision) the same way.
 *
 * Live darshan (/live; Plan H5) needs FEATURE_LIVE_DARSHAN (and the temple's written permission
 * before anyone sets it). Aarti reminders (/khata/yaad; Plan H4) need remindersReady.
 *
 * Event sign-ups (/karyakram, /khata/karyakram; Plan I batch 2) need FEATURE_EVENTS + commerceReady.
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
  if (/^\/(en\/)?ram-naam\/?$/.test(pathname)) return readFeatures(process.env).ramNaam ? NextResponse.next() : notFound();
  if (/^\/(en\/)?(karyakram|khata\/karyakram)(\/|$)/.test(pathname)) return commerceReady(process.env) && readFeatures(process.env).events ? NextResponse.next() : notFound();
  if (/^\/(en\/)?paardarshita\/?$/.test(pathname)) return readFeatures(process.env).transparency ? NextResponse.next() : notFound();
  if (/^\/(en\/)?live\/?$/.test(pathname)) return readFeatures(process.env).liveDarshan ? NextResponse.next() : notFound();
  if (/^\/(en\/)?khata\/yaad(\/|$)/.test(pathname)) return remindersReady(process.env) ? NextResponse.next() : notFound();
  if (/^\/(en\/)?daan(\/|$)/.test(pathname)) return commerceReady(process.env) && readFeatures(process.env).donations ? NextResponse.next() : notFound();
  if (/^\/(en\/)?prasad(\/|$)/.test(pathname)) return commerceReady(process.env) && readFeatures(process.env).prasadShop ? NextResponse.next() : notFound();
  if (/^\/(en\/)?seva\//.test(pathname)) return commerceReady(process.env) && readFeatures(process.env).sevaBooking ? NextResponse.next() : notFound();
  if (!pathname.startsWith("/admin")) return commerceReady(process.env) ? NextResponse.next() : notFound();
  if (!adminConfigured()) return notFound();
  // A switched-off module has no admin screen either (a real 404, not a sign-in redirect).
  if (/^\/admin\/live(\/|$)/.test(pathname) && !readFeatures(process.env).liveDarshan) return notFound();
  if (/^\/admin\/karyakram(\/|$)/.test(pathname) && !readFeatures(process.env).events) return notFound();
  if (/^\/admin\/hisaab\/10be(\/|$)/.test(pathname) && !readFeatures(process.env).donations) return notFound();
  if (pathname !== "/admin/login" && !request.cookies.has(COOKIE)) {
    return NextResponse.redirect(new URL("/admin/login", request.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/admin", "/admin/:path*", "/tokri", "/tokri/:path*", "/en/tokri", "/en/tokri/:path*", "/khata", "/khata/:path*", "/en/khata", "/en/khata/:path*", "/seva/:path+", "/en/seva/:path+", "/daan", "/daan/:path*", "/en/daan", "/en/daan/:path*", "/prasad", "/prasad/:path*", "/en/prasad", "/en/prasad/:path*", "/live", "/en/live", "/ram-naam", "/en/ram-naam", "/karyakram", "/karyakram/:path*", "/en/karyakram", "/en/karyakram/:path*", "/paardarshita", "/en/paardarshita"],
};
