#!/usr/bin/env node
/**
 * Smoke + guard checks against a running production build (no extra dependencies).
 *   SITE_URL=https://example.invalid NEXT_DIST_DIR=.next-verify pnpm build
 *   SITE_URL=https://example.invalid NEXT_DIST_DIR=.next-verify pnpm start -p 3417
 *   BASE_URL=http://localhost:3417 pnpm verify
 *
 * Covers: every public page renders in Hindi and English, language + SEO tags, unknown URLs
 * and dev pages 404, security headers, no cookies, no third-party script/style/iframe outside
 * the per-route allowlist, metadata files, and image-size guards.
 */
const BASE = (process.env.BASE_URL ?? "http://localhost:3417").replace(/\/+$/, "");
let failures = 0;

function check(ok, message) {
  if (ok) console.log(`  ✓ ${message}`);
  else {
    failures++;
    console.error(`  ✗ ${message}`);
  }
}

async function get(path, init) {
  return fetch(`${BASE}${path}`, { redirect: "manual", ...init });
}

/** Public pages: [hindi path, english path]. Add each page here when its route is flipped to ready. */
const pagePairs = [
  ["/", "/en"],
  ["/parichay", "/en/parichay"],
  ["/darshan", "/en/darshan"],
  ["/seva", "/en/seva"],
  ["/yatra", "/en/yatra"],
  ["/gallery", "/en/gallery"],
  ["/path", "/en/path"],
  ["/path/hanuman-chalisa", "/en/path/hanuman-chalisa"],
  ["/path/hanuman-aarti", "/en/path/hanuman-aarti"],
  ["/ram-darbar", "/en/ram-darbar"],
  ["/utsav", "/en/utsav"],
  ["/utsav/hanuman-jayanti", "/en/utsav/hanuman-jayanti"],
  ["/utsav/mangalvar-shanivar", "/en/utsav/mangalvar-shanivar"],
  ["/lekh", "/en/lekh"],
  ["/lekh/pehli-baar-darshan", "/en/lekh/pehli-baar-darshan"],
  ["/prashn", "/en/prashn"],
  ["/sampark", "/en/sampark"],
  ["/legal", "/en/legal"],
  ["/legal/privacy", "/en/legal/privacy"],
  ["/legal/terms", "/en/legal/terms"],
  ["/legal/cookies", "/en/legal/cookies"],
  ["/legal/refund", "/en/legal/refund"],
  ["/legal/grievance", "/en/legal/grievance"],
];
const pages = pagePairs.flat();

/**
 * Third-party origins a route may load (DESIGN v2 §10, PRD §9). Empty: no page loads any.
 * Plan D7 adds the payment gateway for /tokri/checkout; H5 the stream player for /live.
 * Each entry: { route: RegExp, origins: string[] }.
 */
const thirdPartyAllowlist = [];

const thirdParty = [
  /<script[^>]+src="((?:https?:)?\/\/(?!localhost)[^"]+)"/gi,
  /<link[^>]+href="((?:https?:)?\/\/(?!localhost)[^"]+)"[^>]*rel="(?:stylesheet|preload|preconnect|dns-prefetch)"/gi,
  /<link[^>]+rel="(?:stylesheet|preload|preconnect|dns-prefetch)"[^>]*href="((?:https?:)?\/\/(?!localhost)[^"]+)"/gi,
  /<iframe[^>]+src="([^"]+)"/gi,
];
const trackers = /googletagmanager|google-analytics|gtag\(|fbq\(|clarity\.ms|hotjar/i;

function disallowedThirdParty(path, html) {
  const allowed = thirdPartyAllowlist.filter((a) => a.route.test(path)).flatMap((a) => a.origins);
  const found = thirdParty.flatMap((re) => [...html.matchAll(re)].map((m) => m[1]));
  return found.filter((url) => !allowed.some((origin) => url.replace(/^\/\//, "https://").startsWith(origin)));
}

console.log(`Verifying ${BASE}\n\nPages`);
const htmlOf = {};
for (const path of pages) {
  const res = await get(path);
  const html = await res.text();
  htmlOf[path] = html;
  check(res.status === 200, `${path} → 200 (got ${res.status})`);
  check(!res.headers.get("set-cookie"), `${path} sets no cookie`);
  const bad = disallowedThirdParty(path, html);
  check(bad.length === 0, `${path} loads no third-party script/style/iframe outside the allowlist${bad.length ? ` (${bad.join(", ")})` : ""}`);
  check(!trackers.test(html), `${path} has no tracker`);
}

console.log("\nLanguage and SEO");
for (const [hi, en] of pagePairs) {
  for (const [path, locale] of [[hi, "hi"], [en, "en"]]) {
    const html = htmlOf[path];
    const canonical = html.match(/<link rel="canonical" href="([^"]+)"/)?.[1] ?? "";
    const ogUrl = html.match(/<meta property="og:url" content="([^"]+)"/)?.[1] ?? "";
    check(Boolean(canonical) && canonical === ogUrl, `${path} og:url equals canonical`);
    check(new URL(canonical || "http://x/").pathname === path, `${path} canonical is itself (${canonical})`);
    check((html.match(/<h1[\s>]/g) ?? []).length === 1, `${path} has exactly one <h1>`);
    check(/<script type="application\/ld\+json">/.test(html), `${path} has JSON-LD`);
    check(/hrefLang="hi-IN"/.test(html) && /hrefLang="en-IN"/.test(html) && /hrefLang="x-default"/.test(html), `${path} has hreflang hi-IN, en-IN, x-default`);
    check(new RegExp(`og:locale" content="${locale}_IN"`).test(html), `${path} og:locale ${locale}_IN`);
    check(new RegExp(`class="rd-root[^"]*"[^>]*lang="${locale}"|lang="${locale}"[^>]*class="rd-root`).test(html), `${path} content is marked lang="${locale}"`);
  }
}
check(/<html lang="hi"/.test(htmlOf["/"]), `/ <html lang="hi">`);
for (const [hi, en] of pagePairs) {
  const title = (path) => htmlOf[path].match(/<title>([^<]*)<\/title>/)?.[1] ?? "";
  check(/[\u0900-\u097F]/.test(title(hi)), `${hi} <title> is in Hindi (${title(hi)})`);
  check(Boolean(title(en)) && !/[\u0900-\u097F]/.test(title(en)), `${en} <title> is in English (${title(en)})`);
}
if (process.env.EXPECT_SITE_URL) {
  const canonical = htmlOf["/"].match(/<link rel="canonical" href="([^"]+)"/)?.[1] ?? "";
  check(canonical.startsWith(process.env.EXPECT_SITE_URL), `canonical starts with EXPECT_SITE_URL (${canonical})`);
}

console.log("\nNot found");
for (const path of ["/does-not-exist", "/en/does-not-exist", "/legal/privacy-policy", "/api/legal", "/path/no-such-text", "/utsav/no-such-festival", "/lekh/no-such-article"]) {
  const res = await get(path);
  const html = await res.text();
  check(res.status === 404, `${path} → 404 (got ${res.status})`);
  check(/<meta name="robots" content="noindex"/.test(html), `${path} 404 is noindex`);
}
if (process.env.ENABLE_DEV_PAGES !== "true") {
  for (const path of ["/dev/components", "/en/dev/components"]) {
    check((await get(path)).status === 404, `${path} → 404 in production (dev pages fail closed)`);
  }
}

console.log("\nBasket, checkout and payments (fail closed)");
{
  // COMMERCE_EXPECTED=true only when a money module is on and every Plan D secret is set.
  const on = process.env.COMMERCE_EXPECTED === "true";
  const pages = ["/tokri", "/en/tokri", "/tokri/checkout", "/en/tokri/checkout", "/tokri/safal/00000000-0000-0000-0000-000000000000", "/khata/sahmati", "/en/khata/sahmati"];
  if (!on) {
    for (const path of pages) check((await get(path)).status === 404, `${path} → 404 while checkout is off`);
    check((await get("/api/webhooks/razorpay", { method: "POST", body: "{}" })).status === 404, "Razorpay webhook → 404 while checkout is off");
  } else {
    const basket = await get("/tokri");
    check(basket.status === 200, `/tokri → 200 (got ${basket.status})`);
    check(/noindex/.test(basket.headers.get("x-robots-tag") ?? "") && /no-store/.test(basket.headers.get("cache-control") ?? ""), "/tokri is noindex + no-store");
    const co = await get("/tokri/checkout");
    const coCsp = co.headers.get("content-security-policy") ?? "";
    check(coCsp.includes("https://checkout.razorpay.com") && coCsp.includes("frame-src"), "/tokri/checkout CSP allows the Razorpay checkout");
    check(!(basket.headers.get("content-security-policy") ?? "").includes("razorpay"), "/tokri (basket) CSP has no gateway origin");
    const forged = await get("/api/webhooks/razorpay", { method: "POST", headers: { "x-razorpay-signature": "0".repeat(64), "x-razorpay-event-id": "evt_verify1" }, body: "{}" });
    check(forged.status === 401 || forged.status === 429, `webhook with a bad signature → 401 (got ${forged.status})`);
    check((await get("/tokri/safal/00000000-0000-0000-0000-000000000000")).status === 404, "someone else\x27s / unknown checkout → 404");
  }
  check((await get("/api/jobs/run")).status === 404, "jobs runner without the cron secret → 404");
  const home = await get("/");
  check(!(home.headers.get("content-security-policy") ?? "").includes("razorpay"), "public pages\x27 CSP has no gateway origin");
}

console.log("\nStaff admin (fails closed)");
{
  // ADMIN_EXPECTED=true when the server runs with FEATURE_ADMIN + DATABASE_URL + AUTH_ENCRYPTION_KEY.
  const on = process.env.ADMIN_EXPECTED === "true";
  if (!on) {
    for (const path of ["/admin", "/admin/login", "/admin/notice"]) {
      check((await get(path)).status === 404, `${path} → 404 while the admin is switched off`);
    }
    check((await get("/admin/shringar/upload", { method: "POST" })).status === 404, "upload route → 404 while off");
  } else {
    const login = await get("/admin/login");
    check(login.status === 200, `/admin/login → 200 (got ${login.status})`);
    check(/noindex/.test(login.headers.get("x-robots-tag") ?? ""), "/admin/login X-Robots-Tag noindex");
    check(/no-store/.test(login.headers.get("cache-control") ?? ""), "/admin/login Cache-Control no-store");
    check(!/set-cookie/i.test([...login.headers.keys()].join(" ")), "/admin/login sets no cookie before sign-in");
    const dash = await get("/admin");
    check(dash.status === 307 && /\/admin\/login$/.test(dash.headers.get("location") ?? ""), "/admin without a session → /admin/login");
    const cookie = "__Host-rd_staff"; // production cookie name (verify runs against `next start`)
    const up = (origin) => get("/admin/shringar/upload", { method: "POST", headers: { origin, cookie: `${cookie}=forged` } });
    check((await up(BASE)).status === 401, "upload with a forged session → 401");
    check((await up("https://evil.example")).status === 403, "upload from another origin → 403");
  }
}

console.log("\nSecurity headers");
{
  const res = await get("/");
  const h = (k) => res.headers.get(k) ?? "";
  check(h("content-security-policy").includes("frame-ancestors 'none'"), "CSP with frame-ancestors 'none'");
  check(h("content-security-policy").includes("object-src 'none'"), "CSP with object-src 'none'");
  check(h("x-content-type-options") === "nosniff", "X-Content-Type-Options: nosniff");
  check(h("x-frame-options") === "DENY", "X-Frame-Options: DENY");
  check(h("strict-transport-security").includes("max-age="), "Strict-Transport-Security");
  check(Boolean(h("referrer-policy")), "Referrer-Policy");
  check(Boolean(h("permissions-policy")), "Permissions-Policy");
  check(!h("x-powered-by"), "No X-Powered-By");
}

console.log("\nStructured data and calendar");
{
  const ld = (path) => [...htmlOf[path].matchAll(/<script type="application\/ld\+json">([^<]*)<\/script>/g)].map((x) => x[1]).join(" ");
  check(/"HinduTemple"/.test(ld("/")) && /"OpeningHoursSpecification"/.test(ld("/")), "/ has HinduTemple JSON-LD with opening hours");
  check(/"HinduTemple"/.test(ld("/darshan")), "/darshan has HinduTemple JSON-LD");
  check(/"FAQPage"/.test(ld("/prashn")), "/prashn has FAQPage JSON-LD");
  check(/"Article"/.test(ld("/lekh/pehli-baar-darshan")), "/lekh/[slug] has Article JSON-LD");
  check(!/"Event"/.test(ld("/utsav/hanuman-jayanti")), "/utsav/[slug] has no Event JSON-LD without a confirmed date");
  const res = await get("/utsav/mangalvar-shanivar/calendar.ics");
  const body = await res.text();
  check(res.status === 200 && (res.headers.get("content-type") ?? "").startsWith("text/calendar"), "weekly festival .ics → 200 text/calendar");
  check(body.startsWith("BEGIN:VCALENDAR") && /RRULE:FREQ=WEEKLY/.test(body), ".ics is a calendar with a weekly rule");
  check(res.headers.get("x-content-type-options") === "nosniff", ".ics has nosniff");
  check((await get("/utsav/hanuman-jayanti/calendar.ics")).status === 404, "no .ics for a festival without a confirmed date (404)");
  check(/rd-text-size \(localStorage\)/.test(htmlOf["/legal/cookies"]), "Cookie Policy lists the rd-text-size storage key");
  check(/__Host-rd_staff/.test(htmlOf["/legal/cookies"]), "Cookie Policy lists the staff session cookie");
}

console.log("\nMetadata files");
for (const [path, type] of [
  ["/sitemap.xml", "xml"],
  ["/robots.txt", "text/plain"],
  ["/manifest.webmanifest", "application/manifest+json"],
  ["/llms.txt", "text/plain"],
  ["/icon", "image/png"],
  ["/apple-icon", "image/png"],
]) {
  const res = await get(path);
  check(res.status === 200 && (res.headers.get("content-type") ?? "").includes(type), `${path} → ${type}`);
}
{
  const xml = await (await get("/sitemap.xml")).text();
  for (const path of pages) check(xml.includes(`${path === "/" ? "" : path}</loc>`), `sitemap lists ${path}`);
  check(!/localhost/.test(xml), "sitemap has no localhost URL");
}

console.log("\nPerformance guards");
{
  // Every srcset width must exist in next.config deviceSizes; the largest must stay ≥ the widest source.
  const widths = pages.flatMap((p) => [...htmlOf[p].matchAll(/\/_next\/image\?url=[^"\s,]*?(?:&amp;|&|\\u0026)w=(\d+)/g)].map((m) => Number(m[1])));
  check(widths.every((w) => w <= 1920), `srcset tops out at ${widths.length ? Math.max(...widths) : "—"} px (≤ 1920)`);

  const { existsSync, readdirSync, readFileSync } = await import("node:fs");
  const webpWidth = (buf) => {
    const chunk = buf.toString("ascii", 12, 16);
    if (chunk === "VP8X") return 1 + buf.readUIntLE(24, 3);
    if (chunk === "VP8 ") return buf.readUInt16LE(26) & 0x3fff;
    if (chunk === "VP8L") return 1 + (buf.readUInt32LE(21) & 0x3fff);
    return 0;
  };
  const tooWide = [];
  for (const dir of ["assets/ramdoot/art"].filter((d) => existsSync(d))) {
    for (const f of readdirSync(dir).filter((n) => n.endsWith(".webp"))) {
      const w = webpWidth(readFileSync(`${dir}/${f}`));
      if (w > 1920) tooWide.push(`${dir}/${f} (${w}px)`);
    }
  }
  check(tooWide.length === 0, `no source image wider than the largest deviceSize 1920${tooWide.length ? ` — ${tooWide.join(", ")}` : ""}`);
}

console.log(failures ? `\n${failures} check(s) failed` : "\nAll checks passed");
process.exit(failures ? 1 : 0);
