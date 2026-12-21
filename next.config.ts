import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV !== "production";

/**
 * Static site → no per-request nonce is possible, so inline scripts that
 * Next.js emits need 'unsafe-inline'. Everything else is locked to 'self';
 * no third-party origin is allowed (no analytics/trackers by design). Checkout (payment
 * gateway) and /live (stream player) get per-route exceptions in Plan D7/H5, mirrored in
 * the allowlist in scripts/verify.mjs. See docs/known-gaps.md.
 */
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self'",
  `connect-src 'self'${isDev ? " ws: wss:" : ""}`,
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  ...(isDev ? [] : ["upgrade-insecure-requests"]),
].join("; ");

/**
 * /tokri/checkout only (Plan D7, PRD §9): the Razorpay checkout script, its frames and API.
 * Loaded by the page when the devotee presses Pay; mirrored in scripts/verify.mjs.
 */
const RZP = "https://checkout.razorpay.com https://api.razorpay.com https://lumberjack.razorpay.com";
const checkoutCsp = csp
  .replace("script-src 'self'", "script-src 'self' https://checkout.razorpay.com")
  .replace("connect-src 'self'", `connect-src 'self' ${RZP}`)
  .replace("img-src 'self'", "img-src 'self' https://cdn.razorpay.com")
  .concat(`; frame-src ${RZP}`);

/**
 * The pujari worksheet only (Plan E3): the proof photo/video goes from the browser straight to
 * the private R2 bucket by a presigned PUT, so this one admin page may connect to the bucket
 * origin. Read at build time from R2_ACCOUNT_ID; mirrored in scripts/verify.mjs.
 */
const r2Account = process.env.R2_ACCOUNT_ID?.trim();
const r2Origin = r2Account && /^[a-f0-9]{32}$/.test(r2Account) ? `https://${r2Account}.r2.cloudflarestorage.com` : null;
const uploadCsp = r2Origin ? csp.replace("connect-src 'self'", `connect-src 'self' ${r2Origin}`) : csp;

/**
 * /live only (Plan H5, owner decision 2026-12-20): the YouTube player from youtube-nocookie.com,
 * framed only after the devotee taps play. Mirrored in scripts/verify.mjs.
 */
const liveCsp = csp.concat("; frame-src https://www.youtube-nocookie.com");

const privateHeaders = [
  { key: "X-Robots-Tag", value: "noindex, nofollow" },
  { key: "Cache-Control", value: "no-store" },
];
const checkoutHeaders = [
  { key: "Content-Security-Policy", value: checkoutCsp },
  // Card / netbanking 3-D Secure may open a bank window: allow popups to talk back.
  { key: "Cross-Origin-Opener-Policy", value: "same-origin-allow-popups" },
  { key: "Permissions-Policy", value: 'camera=(), microphone=(), geolocation=(), payment=(self "https://api.razorpay.com"), usb=(), interest-cohort=()' },
];

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
];

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  poweredByHeader: false,
  /** Loaded by Node at runtime, not bundled (WASM / native drivers). */
  // harfbuzzjs loads its WASM with a top-level await; it runs from node_modules, unbundled.
  serverExternalPackages: ["@electric-sql/pglite", "postgres", "harfbuzzjs"],
  // Receipt fonts are read at runtime (lib/server/receipt.ts): ship them with these routes.
  outputFileTracingIncludes: { "/daan/rasid/[token]": ["./assets/fonts/mukta/*.ttf"], "/khata/daan/rasid/[id]": ["./assets/fonts/mukta/*.ttf"], "/prasad/bill/[token]": ["./assets/fonts/mukta/*.ttf"], "/khata/prasad/bill/[id]": ["./assets/fonts/mukta/*.ttf"], "/khata/data/export": ["./assets/fonts/mukta/*.ttf"] },
  images: {
    /**
     * Default minus 2048/3840: no source image is wider than 1920 px and next/image never
     * upscales, so those entries only returned the 1920 file again while adding two srcset
     * candidates to every image in the HTML and RSC payload. Keep the top entry ≥ the widest
     * source; if a wider image is added, add a matching width here.
     */
    deviceSizes: [640, 750, 828, 1080, 1200, 1920],
  },
  /** Lets a verification build run beside `pnpm dev` without sharing (and corrupting) `.next`. */
  distDir: process.env.NEXT_DIST_DIR || ".next",
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      // Staff admin: never indexed, never cached by a browser or CDN (Plan C6).
      {
        source: "/admin/:path*",
        headers: [
          { key: "X-Robots-Tag", value: "noindex, nofollow" },
          { key: "Cache-Control", value: "no-store" },
        ],
      },
      { source: "/admin", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }, { key: "Cache-Control", value: "no-store" }] },
      // Basket, checkout and consents (Plan D): personal, never indexed or cached.
      ...["/tokri", "/tokri/:path*", "/en/tokri", "/en/tokri/:path*", "/khata", "/en/khata", "/khata/:path*", "/en/khata/:path*", "/seva/:path+", "/en/seva/:path+", "/daan/rasid/:path*", "/prasad/:path+", "/en/prasad/:path+", "/karyakram/:path+", "/en/karyakram/:path+"].map((source) => ({ source, headers: privateHeaders })),
      { source: "/admin/bookings/worksheet", headers: [{ key: "Content-Security-Policy", value: uploadCsp }] },
      ...["/live", "/en/live"].map((source) => ({ source, headers: [{ key: "Content-Security-Policy", value: liveCsp }] })),
      // Later entries win: the checkout page alone gets the gateway's CSP.
      ...["/tokri/checkout", "/en/tokri/checkout"].map((source) => ({ source, headers: checkoutHeaders })),
      // A Form 10BE is a PDF made by the income-tax portal and uploaded by staff: a download that
      // never runs as a page of ours (Plan I batch 3).
      { source: "/khata/daan/10be/:id", headers: [{ key: "Content-Security-Policy", value: "sandbox; default-src 'none'; frame-ancestors 'none'" }] },
    ];
  },
};

export default nextConfig;
