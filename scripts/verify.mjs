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
  ["/legal/shipping", "/en/legal/shipping"],
  ["/legal/grievance", "/en/legal/grievance"],
  // Plan I: Ram naam lekhan is a switched module (FEATURE_RAM_NAAM + DB + AUTH key): checked as a
  // public page only when RAMNAAM_EXPECTED=true, else it must 404 (section "Phase I" below).
  ...(process.env.RAMNAAM_EXPECTED === "true" ? [["/ram-naam", "/en/ram-naam"]] : []),
  // Plan I batch 2: event sign-ups (FEATURE_EVENTS + commerceReady), checked below.
  ...(process.env.EVENTS_EXPECTED === "true" ? [["/karyakram", "/en/karyakram"]] : []),
  ...(process.env.TRANSPARENCY_EXPECTED === "true" ? [["/paardarshita", "/en/paardarshita"]] : []),
];
const pages = pagePairs.flat();

/**
 * Third-party origins a route may load (DESIGN v2 §10, PRD §9). Empty: no page loads any.
 * Plan D7 adds the payment gateway for /tokri/checkout; H5 the stream player for /live.
 * Each entry: { route: RegExp, origins: string[] }.
 */
const thirdPartyAllowlist = [{ route: /^\/(en\/)?live$/, origins: ["https://www.youtube-nocookie.com/"] }];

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
    check(/<meta property="og:image" content="[^"]*\/opengraph-image\.jpg/.test(html) && /<meta property="og:image:alt"/.test(html), `${path} has the share image + alt`);
    check(/<meta name="twitter:image" content="[^"]*\/twitter-image\.jpg/.test(html), `${path} has the twitter image`);
    check(new RegExp(`class="rd-root[^"]*"[^>]*lang="${locale}"|lang="${locale}"[^>]*class="rd-root`).test(html), `${path} content is marked lang="${locale}"`);
  }
}
check(/<html lang="hi"/.test(htmlOf["/"]), `/ <html lang="hi">`);
{
  const ogPath = htmlOf["/"].match(/<meta property="og:image" content="([^"]+)"/)?.[1] ?? "";
  const og = await get(new URL(ogPath, "http://x").pathname + new URL(ogPath, "http://x").search);
  const bytes = Buffer.from(await og.arrayBuffer());
  check(og.status === 200 && og.headers.get("content-type") === "image/jpeg" && bytes.length > 10_000 && bytes.length < 300_000, `share image serves a JPEG under 300 KB (${og.status}, ${bytes.length} B)`);
  check(!og.headers.get("set-cookie"), "share image sets no cookie");
}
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
    // Streamed page: the ownership check runs inside <Suspense>, so the status stays 200 (known-gaps). What matters:
    // the not-found UI, no checkout data, noindex, and the same answer for unknown and foreign ids.
    const stray = await get("/tokri/safal/00000000-0000-0000-0000-000000000000");
    const strayHtml = await stray.text();
    check(/404/.test(strayHtml) && /noindex/.test(stray.headers.get("x-robots-tag") ?? "") && !/rd-card flex flex-wrap items-center justify-between/.test(strayHtml), "unknown / someone else\x27s checkout → not-found page, no data, noindex");
  }
  check((await get("/api/jobs/run")).status === 404, "jobs runner without the cron secret → 404");
  const home = await get("/");
  check(!(home.headers.get("content-security-policy") ?? "").includes("razorpay"), "public pages\x27 CSP has no gateway origin");
}

console.log("\nOnline puja booking (fail closed)");
{
  // SEVA_EXPECTED=true only when FEATURE_SEVA_BOOKING is on and checkout is ready (COMMERCE_EXPECTED).
  const on = process.env.SEVA_EXPECTED === "true";
  const sub = ["/seva/no-such-seva", "/en/seva/no-such-seva", "/seva/praman/00000000-0000-0000-0000-000000000000.1999999999.AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA", "/khata/seva", "/en/khata/seva"];
  if (!on) {
    for (const path of sub) check((await get(path)).status === 404, `${path} → 404 while seva booking is off`);
  } else {
    const unknown = await get("/seva/no-such-seva");
    const html = await unknown.text();
    check(/noindex/.test(unknown.headers.get("x-robots-tag") ?? "") && /no-store/.test(unknown.headers.get("cache-control") ?? ""), "/seva/<slug> is noindex + no-store");
    check(/404/.test(html) && !/rd-card p-5 sm:p-6/.test(html), "unknown seva → not-found page, no booking form");
    const forged = await get(sub[2]);
    check(forged.status === 404 && /no-store/.test(forged.headers.get("cache-control") ?? ""), `forged proof link → 404, no-store (got ${forged.status})`);
    const account = await get("/khata/seva");
    check(account.status === 200 && /noindex/.test(account.headers.get("x-robots-tag") ?? ""), "/khata/seva → 200, noindex");
    check(!/r2\.cloudflarestorage\.com/.test(account.headers.get("content-security-policy") ?? ""), "devotee pages' CSP has no storage origin");
  }
  // The information page stays static and public in every mode.
  const info = await get("/seva");
  check(info.status === 200 && !info.headers.get("set-cookie"), "/seva stays public, no cookie");
  check(!/r2\.cloudflarestorage\.com/.test(info.headers.get("content-security-policy") ?? ""), "public CSP has no storage origin (only the worksheet may upload)");
}

console.log("\nDonations and receipts (fail closed)");
{
  // DAAN_EXPECTED=true only when FEATURE_DONATIONS is on, the trust reg no + PAN are set and checkout is ready.
  const on = process.env.DAAN_EXPECTED === "true";
  const token = "/daan/rasid/00000000-0000-0000-0000-000000000000.1999999999.AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA";
  if (!on) {
    for (const path of ["/daan", "/en/daan", token, "/khata/daan", "/en/khata/daan", "/khata/daan/rasid/00000000-0000-0000-0000-000000000000"]) {
      check((await get(path)).status === 404, `${path} → 404 while donations are off`);
    }
  } else {
    for (const path of ["/daan", "/en/daan"]) {
      const r = await get(path);
      check(r.status === 200 && !r.headers.get("set-cookie"), `${path} → 200, no cookie (got ${r.status})`);
      check(!(r.headers.get("content-security-policy") ?? "").includes("razorpay"), `${path} CSP has no gateway origin`);
    }
    const forged = await get(token);
    check(forged.status === 404 && /no-store/.test(forged.headers.get("cache-control") ?? ""), `forged receipt link → 404, no-store (got ${forged.status})`);
    const own = await get("/khata/daan/rasid/00000000-0000-0000-0000-000000000000");
    check(own.status === 404, `receipt download without a session → 404 (got ${own.status})`);
  }
}

console.log("\nPrasad (fail closed)");
{
  // PRASAD_EXPECTED=true only when FEATURE_PRASAD_SHOP is on, FSSAI no + GST mode are set and checkout is ready.
  const on = process.env.PRASAD_EXPECTED === "true";
  const bill = "/prasad/bill/00000000-0000-0000-0000-000000000000.1999999999.AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA";
  const own = "/khata/prasad/bill/00000000-0000-0000-0000-000000000000";
  if (!on) {
    for (const path of ["/prasad", "/en/prasad", "/prasad/no-such-prasad", "/en/prasad/no-such-prasad", bill, "/khata/prasad", "/en/khata/prasad", own]) {
      check((await get(path)).status === 404, `${path} → 404 while prasad is off`);
    }
  } else {
    for (const path of ["/prasad", "/en/prasad"]) {
      const r = await get(path);
      check(r.status === 200 && !r.headers.get("set-cookie"), `${path} → 200, no cookie (got ${r.status})`);
      check(!(r.headers.get("content-security-policy") ?? "").includes("razorpay"), `${path} CSP has no gateway origin`);
    }
    // The page streams (PPR), so an unknown slug renders the not-found page inside a 200 shell, like /seva/<slug>.
    const unknown = await get("/prasad/no-such-prasad");
    const html = await unknown.text();
    check(/noindex/.test(unknown.headers.get("x-robots-tag") ?? "") && /no-store/.test(unknown.headers.get("cache-control") ?? ""), "/prasad/<slug> is noindex + no-store");
    check(/404/.test(html) && !/rd-card p-5 sm:p-6/.test(html), "unknown prasad → not-found page, no order form");
    const forged = await get(bill);
    check(forged.status === 404 && /no-store/.test(forged.headers.get("cache-control") ?? ""), `forged bill link → 404, no-store (got ${forged.status})`);
    check((await get(own)).status === 404, "bill download without a session → 404");
    check(/शिपिंग नीति|Shipping policy/.test(htmlOf["/legal/privacy"] ?? (await (await get("/legal/privacy")).text())), "footer links the Shipping Policy while prasad is on");
  }
}

console.log("\nMy khata, reminders and live darshan (fail closed)");
{
  // Plan H. The account pages follow COMMERCE_EXPECTED; /khata/yaad needs REMINDERS_EXPECTED
  // (FEATURE_AARTI_REMINDERS + a channel); /live needs LIVE_EXPECTED (FEATURE_LIVE_DARSHAN).
  const commerce = process.env.COMMERCE_EXPECTED === "true";
  const reminders = process.env.REMINDERS_EXPECTED === "true";
  const live = process.env.LIVE_EXPECTED === "true";
  const account = ["/khata", "/en/khata", "/khata/data", "/en/khata/data", "/khata/path", "/en/khata/path"];
  if (!commerce) {
    for (const path of [...account, "/khata/data/export?format=json"]) check((await get(path)).status === 404, `${path} → 404 while checkout is off`);
  } else {
    for (const path of account) {
      const r = await get(path);
      const html = await r.text();
      check(r.status === 200 && /noindex/.test(r.headers.get("x-robots-tag") ?? "") && /no-store/.test(r.headers.get("cache-control") ?? ""), `${path} → 200, noindex + no-store`);
      check(!r.headers.get("set-cookie") && /type="tel"|inputmode="tel"|inputMode="tel"/i.test(html), `${path} without a session → sign-in form, no cookie`);
    }
    for (const format of ["json", "pdf"]) {
      const r = await get(`/khata/data/export?format=${format}`);
      check(r.status === 404 && /no-store/.test(r.headers.get("cache-control") ?? ""), `data export (${format}) without a session → 404, no-store (got ${r.status})`);
    }
  }
  for (const path of ["/khata/yaad", "/en/khata/yaad"]) {
    const r = await get(path);
    if (reminders) check(r.status === 200 && /noindex/.test(r.headers.get("x-robots-tag") ?? ""), `${path} → 200, noindex (got ${r.status})`);
    else check(r.status === 404, `${path} → 404 while reminders are off`);
  }
  const sw = await get("/sw.js");
  const swText = await sw.text();
  check(sw.status === 200 && /javascript/.test(sw.headers.get("content-type") ?? ""), "/sw.js served as JavaScript");
  // Plan I: the worker may cache, but only after the devotee opts in, and never a private route.
  check(/caches\.has\(OFFLINE\)\)\)\s*return fetch\(req\)/.test(swText), "/sw.js serves from the network until the devotee saves texts (opt-in cache)");
  check(/const NEVER = \/\^\\\/\(en\\\/\)\?\(khata\|tokri\|admin\|api\|daan\|prasad\|seva\|live\|ram-naam\)/.test(swText), "/sw.js never handles account, basket, admin, API, money, live or Ram naam routes");
  check(/req\.method !== "GET"\) return/.test(swText) && /url\.origin !== self\.location\.origin/.test(swText), "/sw.js handles same-origin GET only");
  check(/rd-offline-v1/.test(htmlOf["/legal/cookies"]) && /rd-offline-v1/.test(swText), "Cookie Policy lists the rd-offline-v1 cache the worker uses");
  for (const path of ["/live", "/en/live"]) {
    const r = await get(path);
    if (!live) {
      check(r.status === 404, `${path} → 404 while live darshan is off`);
      continue;
    }
    const html = await r.text();
    const csp = r.headers.get("content-security-policy") ?? "";
    check(r.status === 200 && !r.headers.get("set-cookie"), `${path} → 200, no cookie (got ${r.status})`);
    check(/frame-src https:\/\/www\.youtube-nocookie\.com/.test(csp) && !csp.includes("razorpay"), `${path} CSP frames youtube-nocookie only`);
    check(!/<iframe/i.test(html) && !/<script[^>]+src="https?:\/\/[^"]*youtube/i.test(html), `${path} loads nothing from YouTube before a tap`);
  }
  for (const path of ["/", "/darshan", "/tokri"]) {
    const csp = (await get(path)).headers.get("content-security-policy") ?? "";
    check(!csp.includes("youtube"), `${path} CSP has no YouTube origin`);
  }
}

console.log("\nPhase I: Ram naam, path sankalp, offline (fail closed)");
{
  const naam = process.env.RAMNAAM_EXPECTED === "true";
  for (const path of ["/ram-naam", "/en/ram-naam"]) {
    const r = await get(path);
    if (!naam) {
      check(r.status === 404, `${path} → 404 while Ram naam is off (got ${r.status})`);
      continue;
    }
    const html = await r.text();
    check(r.status === 200 && !r.headers.get("set-cookie"), `${path} → 200, no cookie`);
    check(!/challenges\.cloudflare|hcaptcha|recaptcha/i.test(html), `${path} uses no third-party bot check`);
  }
  const sitemap = await (await get("/sitemap.xml")).text();
  check(naam ? /\/ram-naam<\/loc>/.test(sitemap) : !/ram-naam/.test(sitemap), `sitemap ${naam ? "lists" : "omits"} /ram-naam`);
  const home = htmlOf["/"] ?? "";
  check(naam || !/href="\/ram-naam"/.test(home), "no link to /ram-naam while it is off");
  const off = await get("/offline");
  const offHtml = await off.text();
  check(off.status === 200 && /<meta name="robots" content="noindex, nofollow"/.test(offHtml), "/offline → 200, noindex");
  check(!sitemap.includes("/offline<"), "sitemap omits /offline");
  check(!/href="\/(tokri|daan|prasad|seva\/)/.test(offHtml), "/offline offers no money action");
  check(/rd-card[^"]*"[^>]*aria-labelledby="offline-title"|aria-labelledby="offline-title"/.test(htmlOf["/path/hanuman-chalisa"]), "path pages carry the save-for-offline card");
  const commerce = process.env.COMMERCE_EXPECTED === "true";
  check(commerce ? /href="\/khata\/path\?path=hanuman-chalisa"/.test(htmlOf["/path/hanuman-chalisa"]) : !/\/khata\/path/.test(htmlOf["/path/hanuman-chalisa"]), `path page ${commerce ? "links" : "does not link"} the account sankalp`);
  const manifest = await (await get("/manifest.webmanifest")).json();
  for (const size of ["192x192", "512x512"]) {
    const icon = (manifest.icons ?? []).find((i) => i.sizes === size);
    const res = icon ? await get(icon.src) : null;
    check(!!res && res.status === 200 && /image\/png/.test(res.headers.get("content-type") ?? ""), `manifest has a ${size} PNG icon that loads`);
  }
  check(manifest.id === "/" && manifest.scope === "/" && manifest.display === "standalone", "manifest id/scope '/' and standalone display");
  check(/yojana/.test(htmlOf["/yatra"]) && /aria-labelledby="yojana-title"/.test(htmlOf["/en/yatra"]), "/yatra has the visit planner (#yojana)");
}

console.log("\nPhase I: event sign-ups (fail closed)");
{
  const on = process.env.EVENTS_EXPECTED === "true";
  const priv = ["/karyakram/some-event", "/en/karyakram/some-event", "/khata/karyakram", "/en/khata/karyakram"];
  const sitemap = await (await get("/sitemap.xml")).text();
  if (!on) {
    for (const path of ["/karyakram", "/en/karyakram", ...priv]) check((await get(path)).status === 404, `${path} → 404 while events are off`);
    check(!/karyakram/.test(sitemap), "sitemap omits /karyakram");
    check(!/href="(\/en)?\/karyakram"/.test(htmlOf["/utsav"] ?? ""), "/utsav has no link to sign-ups while off");
  } else {
    check(/\/karyakram<\/loc>/.test(sitemap) && !/karyakram\/[a-z]/.test(sitemap), "sitemap lists /karyakram, never a sign-up page");
    check(/href="\/karyakram"/.test(htmlOf["/utsav"] ?? ""), "/utsav links to sign-ups");
    const unknown = await get("/karyakram/no-such-event");
    // Like /seva/<slug>: the not-found UI streams inside the page shell (status may be 200).
    const unknownHtml = await unknown.text();
    check(/noindex/.test(unknown.headers.get("x-robots-tag") ?? "") && /no-store/.test(unknown.headers.get("cache-control") ?? "") && /पृष्ठ नहीं मिला/.test(unknownHtml) && !/signup-title|name="name"/.test(unknownHtml), "/karyakram/<unknown> → not-found UI, no form, noindex + no-store");
    for (const path of ["/khata/karyakram", "/en/khata/karyakram"]) {
      const r = await get(path);
      const html = await r.text();
      check(r.status === 200 && /noindex/.test(r.headers.get("x-robots-tag") ?? "") && /no-store/.test(r.headers.get("cache-control") ?? ""), `${path} → 200, noindex + no-store`);
      check(!r.headers.get("set-cookie") && /type="tel"|inputmode="tel"|inputMode="tel"/i.test(html), `${path} without a session → sign-in form, no cookie`);
    }
    check(!/₹|80G|payment link/i.test(htmlOf["/karyakram"] ?? ""), "/karyakram shows no price or 80G text (free sign-ups)");
  }
}

console.log("\nPhase I: donation figures + Form 10BE (fail closed)");
{
  // TRANSPARENCY_EXPECTED=true when FEATURE_TRANSPARENCY and donations are on.
  const on = process.env.TRANSPARENCY_EXPECTED === "true";
  const sitemap = await (await get("/sitemap.xml")).text();
  if (!on) {
    for (const path of ["/paardarshita", "/en/paardarshita"]) check((await get(path)).status === 404, `${path} → 404 while the figures page is off`);
    check(!/paardarshita/.test(sitemap), "sitemap omits /paardarshita");
    check(!/href="(\/en)?\/paardarshita"/.test(htmlOf["/"] ?? ""), "no link to the figures page while off");
  } else {
    check(/\/paardarshita<\/loc>/.test(sitemap), "sitemap lists /paardarshita");
    for (const path of ["/paardarshita", "/en/paardarshita"]) {
      const html = htmlOf[path] ?? "";
      check(/लेखा-परीक्षित|not audited accounts/.test(html) && /5 से कम|fewer than 5/.test(html), `${path} says what the figures are (online receipts only, not audited, no small groups)`);
      check(!/PAN|पैन|XXXXXX|\+91|@/.test(html.replace(/<script[\s\S]*?<\/script>/g, "").replace(/<[^>]+>/g, " ").replace(/[\w.-]+@example\.invalid/g, "")), `${path} shows no PAN, phone or email`);
    }
  }
  // A 10BE download needs the donor's own session: never for a guest, whatever the id.
  const guest = await get("/khata/daan/10be/00000000-0000-4000-8000-000000000000");
  check(guest.status === 404 && /no-store/.test(guest.headers.get("cache-control") ?? ""), `/khata/daan/10be/<id> without a session → 404, no-store (got ${guest.status})`);
  check(/(^|;\s*)sandbox(;|$)/.test(guest.headers.get("content-security-policy") ?? ""), "/khata/daan/10be/<id> CSP sandbox (a portal PDF never runs as our page)");
  check((await get("/khata/daan/10be/..%2F..%2Fetc")).status === 404, "/khata/daan/10be/<path trick> → 404");
}

console.log("\nStaff admin (fails closed)");
{
  // ADMIN_EXPECTED=true when the server runs with FEATURE_ADMIN + DATABASE_URL + AUTH_ENCRYPTION_KEY.
  const on = process.env.ADMIN_EXPECTED === "true";
  if (!on) {
    for (const path of ["/admin", "/admin/login", "/admin/notice", "/admin/seva", "/admin/bookings", "/admin/bookings/worksheet", "/admin/seva/pravesh", "/admin/daan", "/admin/hisaab", "/admin/hisaab/export", "/admin/prasad", "/admin/prasad/orders", "/admin/prasad/pickup", "/admin/prasad/invoices", "/admin/live", "/admin/karyakram", "/admin/hisaab/10be"]) {
      check((await get(path)).status === 404, `${path} → 404 while the admin is switched off`);
    }
    check((await get("/admin/hisaab/10be/upload", { method: "POST" })).status === 404, "10BE upload route → 404 while off");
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
    for (const path of ["/admin/seva", "/admin/bookings", "/admin/bookings/worksheet", "/admin/seva/pravesh", "/admin/daan", "/admin/hisaab", "/admin/hisaab/export", "/admin/prasad", "/admin/prasad/orders", "/admin/prasad/pickup", "/admin/prasad/invoices"]) {
      const r = await get(path);
      check(r.status === 307 && /\/admin\/login$/.test(r.headers.get("location") ?? ""), `${path} without a session → /admin/login`);
    }
    // A switched-off module has no admin screen either (the page 404s before the session check).
    const adminLive = await get("/admin/live");
    if (process.env.LIVE_EXPECTED === "true") check(adminLive.status === 307, `/admin/live without a session → /admin/login (got ${adminLive.status})`);
    else check(adminLive.status === 404, `/admin/live → 404 while live darshan is off (got ${adminLive.status})`);
    const adminEvents = await get("/admin/karyakram");
    if (process.env.EVENTS_EXPECTED === "true") check(adminEvents.status === 307, `/admin/karyakram without a session → /admin/login (got ${adminEvents.status})`);
    else check(adminEvents.status === 404, `/admin/karyakram → 404 while events are off (got ${adminEvents.status})`);
    const admin10be = await get("/admin/hisaab/10be");
    if (process.env.DAAN_EXPECTED === "true") {
      check(admin10be.status === 307 && /\/admin\/login$/.test(admin10be.headers.get("location") ?? ""), `/admin/hisaab/10be without a session → /admin/login (got ${admin10be.status})`);
      const up10 = (origin) => get("/admin/hisaab/10be/upload", { method: "POST", headers: { origin, cookie: `${cookie}=forged` } });
      check((await up10(BASE)).status === 401, "10BE upload with a forged session → 401");
      check((await up10("https://evil.example")).status === 403, "10BE upload from another origin → 403");
    } else check(admin10be.status === 404, `/admin/hisaab/10be → 404 while donations are off (got ${admin10be.status})`);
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
