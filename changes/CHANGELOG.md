# Change log

Newest first. Never rewrite an entry; a correction is a new entry with `Corrects: <date> — …`.

## 2026-12-20 — Portal › Text size: boot script moved to the root layout (React "script tag" warning)

- **Type:** Fix
- **Problem / goal:** `next dev` logged "Encountered a script tag while rendering React component" from `RamdootShell`.
- **Root cause:** the A− / A+ boot `<script>` was inside `RamdootShell`, which React renders again on every client navigation. React never runs scripts it renders on the client, so the size was never restored on pages reached by an in-app link. The pages zoomed only by luck, while the old `.rd-root` was still on screen.
- **What changed:**
  - The size now lives on `<html data-text-size>`, which survives client navigation. CSS: `html[data-text-size] .rd-root > main { zoom }`.
  - The boot script is rendered once, in `app/layout.tsx` `<head>`. That layout is server-rendered only.
  - The key and the script moved to the plain module `lib/text-size.ts`, so the server layout gets a real string, not a client reference.
  - `RamdootShell` has no script and no `suppressHydrationWarning`; `<html>` now has it.
- **Files:** `app/layout.tsx`, `app/globals.css`, `components/ramdoot/shell.tsx`, `components/ramdoot/text-size-control.tsx`, `lib/text-size.ts` (new).
- **Verified:**
  - lint and typecheck clean; tests 54/54.
  - On the dev server, with CDP in Edge: A+ on `/en` → `lg` / zoom 1.125.
    - The size held after an in-app link to `/en/darshan`, after the language switch to `/darshan`, and after a reload.
    - A− cleared both the attribute and the storage key.
    - 0 script or hydration warnings in the console.

## 2026-12-20 — Portal › Phase C: database, staff sign-in with 2FA, audit log, mobile admin

- **Type:** Feature (High risk tier: auth, admin powers, uploads)
- **Problem / goal:** temple staff need to publish today's notice, crowd level, shringar photo, timing changes (closures, changed hours) and festival dates from a phone, without a developer. Every change must be safe and on record.
- **Threat model:**
  - Assets: the temple's public word (notices and timings people travel by), staff accounts, the audit trail, and the R2 bucket.
  - Actors: guests, stolen or guessed passwords, a malicious or compromised staff member, a forged cross-site request, a hostile image file, and anyone with a database backup.
  - Abuse cases and what stops each one:
    - Password guessing:
      - Argon2id.
      - A generic error with a dummy hash for unknown emails (no account probing).
      - Throttles: 20 per IP and 10 per email per 15 min; lockout after 10 failures for 15 min.
      - Tests: `throttle and lockout`, `generic sign-in errors`.
    - A stolen password alone:
      - TOTP is mandatory for every role, and there is no path that skips it.
      - Codes are single-use: steps ≤ the last used step are refused.
      - 5 codes per 5 min.
      - Tests: `2FA can't be skipped`, `TOTP replay`.
    - Session theft or fixation:
      - The cookie is `__Host-`, HttpOnly, Secure and SameSite=Strict, and only its sha256 is stored.
      - The session rotates at each step.
      - It ends after 30 min idle, at 12 h at most, and on a password change, sign-out or account disable.
      - Test: idle timeout + password change.
    - Privilege abuse:
      - `can(role, action)` denies by default.
      - It is checked in the page (`may`) and again in every service (`assertCan`).
      - temple_staff can't manage staff, festivals or the audit log (verified in the browser).
      - Test: forbidden writes write nothing.
    - Hiding tracks: every write and its `audit_log` row commit in one transaction, and DB triggers refuse UPDATE, DELETE and TRUNCATE (test).
    - Wrong timings published:
      - The override is validated by the timings engine's own `validateConfig`.
      - HH:MM and slot-id allow-lists; no past dates; both languages required.
      - A "today on the website" preview.
    - CSRF on uploads: same-origin check, plus SameSite=Strict (verify: foreign origin → 403).
    - Image attacks:
      - A size cap before parsing.
      - A sharp format allow-list and a 40 MP pixel cap.
      - Re-encoded to WebP with metadata (GPS) stripped.
      - Server-chosen random names in a private bucket, served by our route with `nosniff` and `default-src 'none'`.
    - DB error leaks: messages are allow-listed, and errors are never echoed (they can contain hashes).
    - Admin switched off: `proxy.ts` and `adminContext()` both return 404 (verified).
    - Indexing: noindex in a header and in meta, and `no-store`.
    - A leaked backup: TOTP secrets are AES-256-GCM sealed with a key kept outside the DB, and IPs are masked.
  - Detect: audit log, plus the `auth.code_failed`, `auth.password_failed` and `auth.locked` events.
  - Recover: PITR and the restore runbook.
- **What changed:**
  - **C1:**
    - `server/db/schema.ts`: staff_users, staff_sessions, auth_throttle, audit_log, timing_overrides, notices, crowd_updates, shringar_photos, utsav_dates and site_settings, with CHECK and UNIQUE constraints.
    - Migrations `0000_init` and `0001_audit_append_only` (triggers).
    - `server/db/client.ts`: Postgres via postgres-js, or PGlite for dev and tests. PGlite is refused in production.
    - `scripts/db-migrate.ts`: forward-only; a remote DB needs `--confirm=<host>`.
    - No demo seed (gap #21).
  - **C2:**
    - `server/auth/*`: Argon2id, TOTP via otpauth, AES-GCM sealing, throttles, sessions, and the sign-in, enrolment and password-change flows.
    - `server/authz.ts`: roles and actions.
    - `scripts/create-staff.ts`: the first admin, with the password read from stdin.
  - **C3:** `server/audit.ts`, called inside every write transaction. Failed codes during 2FA set-up are audited too.
  - **C4:**
    - `/admin`, mobile-first: login, verify, setup, a dashboard with role-based tiles, notice, crowd, timings (with a today preview), shringar upload, festival dates, staff, account (password) and audit.
    - Services in `server/services/operations.ts` and `staff.ts`.
    - Public surfaces read `lib/data/public.ts`:
      - `NoticeBar` on every page.
      - `CrowdBadge` on home and darshan, hidden after 6 h.
      - `ShringarPanel` on darshan.
      - Timings with DB overrides on home, darshan and the JSON-LD.
      - Confirmed festival dates on the festival pages, their JSON-LD and `.ics`.
  - **C5:** `updateTag` in server actions; `revalidateTag(tag, {expire: 0})` in the upload route.
  - **C6:**
    - `proxy.ts` gate.
    - `/admin` sends `X-Robots-Tag: noindex` and `Cache-Control: no-store`.
    - Login throttles.
    - A CSP nonce is not possible with partial prerendering (gap #6).
  - **C7:** `docs/runbooks/database.md`: environments, migrations, backups, restore drill, keys and retention.
  - **Legal:**
    - Privacy Notice 1.1: staff accounts, database and photo processors, transfers.
    - Cookie Policy 1.1: the staff session cookie on `/admin` only.
    - New env `RAMDOOT_DATABASE_PROVIDER`; `.env.example` has every Phase C variable.
  - New packages (owner-approved): drizzle-orm, postgres, @node-rs/argon2, otpauth, aws4fetch; dev: drizzle-kit, @electric-sql/pglite.
  - `features.admin` (`FEATURE_ADMIN`, fail closed).
- **Verified:**
  - `npm run lint`: 0 problems. `npm run typecheck`: passes.
  - Tests: 54/54, including 16 backend tests on in-memory PGlite and the new FEATURE_ADMIN test.
  - `npm audit --omit=dev`: 0 vulnerabilities.
  - Build with the admin **off** (final, after the legal updates): `verify.mjs` 647/647, and every `/admin` path and the upload route return 404.
  - Build with the admin **on** (PGlite, `DB_LOCAL_VERIFY`): `verify.mjs` admin checks pass:
    - login 200 + noindex + no-store + no cookie;
    - `/admin` → login;
    - forged session → 401; foreign origin → 403.
  - Full run 647/649. The 2 misses are expected: the browser run had just confirmed a date for the sample festival.
  - Headless Edge at 360 px, two accounts, 50 checks passed:
    - Password → mandatory 2FA set-up; it can't be skipped; a wrong code is refused.
    - TOTP sign-in; cookie flags.
    - A notice shows on `/`, `/en/darshan` and `/sampark` right after publish.
    - The crowd level shows on `/en/darshan`.
    - An aarti override shows on `/darshan`.
    - A past date is refused by the server.
    - A festival date turns its `.ics` from 404 to 200 and shows on the page.
    - The shringar page shows "storage not configured".
    - The audit page lists every action.
    - Sign-out kills the session.
    - temple_staff gets "Not allowed" on festivals, staff and audit.
    - No horizontal overflow.
  - **Not verified:** a real shringar upload to R2 (no bucket), a real Postgres server, the restore drill, Lighthouse.
- **Open / follow-ups:**
  - known-gaps #6 (updated), #13 (updated), #16–#22.
  - owner-todo "2026-12-20 — Phase C".

## 2026-12-20 — Portal › Phase B4–B9: path library, Ram Darbar, festivals, articles, FAQ, contact, legal notices, JSON-LD, text size

- **Type:** Feature
- **Problem / goal:** finish Phase B: every remaining P0 content page, the legal notices, structured data and a site-wide text size.
- **Threat model:**
  - Assets: the temple's name and trust, and the reader's device.
  - Abuse cases and what stops each one:
    - Fake donation or pass sellers: FAQ, contact and refund text warn against them. The portal shows no QR codes or payment details.
    - Forged contact details: contacts come only from env, and placeholders never become links.
    - Injection through JSON-LD: it stays hex-escaped.
    - .ics header or text injection: `lib/ics` escapes and folds lines, is unit-tested, and is served as an attachment with `nosniff`.
    - Storage tracking: the only key is `rd-text-size`, set on the user's action, never sent to the server, and listed in the Cookie Policy (verify checks this).
- **What changed:**
  - **B4:**
    - `/path` and `/path/[slug]`: Hanuman Chalisa and Hanuman ji aarti with Hindi and English meanings. `PathReader` offers mode, size, night and share. `PathCounter` has presets 7/11/100/108 and keeps the count in memory only. CreativeWork JSON-LD. Five more texts are listed as "coming soon" until a pandit checks them.
    - `/ram-darbar`: significance, iconography, prasangs and stutis (new nav key `ramDarbar`). It makes no claim about shrines at this temple.
  - **B5:** `/utsav` and `/utsav/[slug]` cover seven observances, with festival-day advice.
    - `/utsav/[slug]/calendar.ics` exists only for a confirmed date or a weekly rule; today that is just Tue/Sat. Other festivals return 404.
    - Event JSON-LD appears only with a confirmed date.
  - **B6:**
    - `/lekh` and `/lekh/[slug]`: three articles in our own words, with Article JSON-LD.
    - `/prashn`: 11 FAQs in three groups, with FAQPage JSON-LD. Answers take their times from the timings config, and the "is this official" answer comes from `brand.disclaimer`.
    - `/sampark`: office and Grievance Officer from env. Call, mail, map and WhatsApp actions appear only when the value is set. Safety notes; no form.
  - **B7:** `/legal` and `/legal/{privacy,terms,cookies,refund,grievance}`.
    - One versioned source: `content/legal/index.ts`. `{tokens}` are filled from `lib/site.ts` (new `brand.legal`: hosting, log and mail retention, `LEGAL_REVIEWED`).
    - A "draft" line shows until the notices are reviewed. Shipping is folded into the refund notice (nothing is shipped yet).
    - Footer legal links are now real links (plus Grievance).
  - **B8:** HinduTemple JSON-LD on home and `/darshan`.
    - `openingHoursSpecification` comes from `openingHoursSpec(templeTimings)` (new in `lib/timings.ts`, tested). It groups days, applies weekday rules, and handles date rules and closures.
    - Address, phone, geo and map are included only when confirmed.
    - Sitemap and llms.txt now also list detail pages and legal notices (`lib/page-index.ts`).
  - **B9:** `TextSizeControl` (A− / A+) in the header and mobile menu.
    - It zooms `<main>`, because most type is set in px.
    - An inline boot script restores the saved size before paint, so there is no shift.
    - Specimens are on `/dev/components`, alongside the PathCounter presets.
  - Routes path, utsav, articles, faq, contact and ramDarbar are ready. Footer columns gained FAQ, Contact, Festivals, Ram Darbar and Articles. `Faq` takes an optional `more` link.
- **Verified:**
  - `npm run lint`: 0 problems. `npm run typecheck`: passes. Tests: 37/37 pass, including the new ICS and opening-hours tests.
  - `next build`: all routes static or SSG.
  - `verify.mjs`: 642 checks pass (after the final rebuild). It now covers 23 page pairs, 404s for unknown slugs, the JSON-LD types, the .ics content type, header and RRULE, and the Cookie Policy storage key.
  - CDP screenshots at 360 px (hi + en, 11 pages each) and 1440 px (5 pages): no horizontal overflow.
  - Fix after screenshots: the article hero meta line had low contrast on maroon.
  - Text size via CDP in Edge: A+ twice → `zoom: 1.25` and `rd-text-size=xl` saved; restored after reload; A− back to normal removes the key; no overflow.
  - Not done: Lighthouse (gap #9).
- **Open / follow-ups:**
  - known-gaps #2 (narrowed to lawyer review), #12–#15. #10 resolved.
  - owner-todo "2026-12-20 — Phase B4–B9".

## 2026-12-20 — Portal › Phase B: About, Darshan, Puja & Seva, Visitor Guide, Gallery pages

- **Type:** Feature
- **Problem / goal:** build the inner pages from the owner's mockups (About, Darshan, Puja & Seva ×2, Visitor Guide, Gallery), following the home page's style.
- **What changed:**
  - New pages, each in hi + en with its own metadata, hreflang and BreadcrumbList JSON-LD:
    - `/parichay`: intro, highlights, history told as tradition (`#itihas`) with a pending-approval note, significance (`#mahatva`), at-a-glance band, links, commitment.
    - `/darshan`: live status with date and today's note, daily order built from the timings engine (`#dincharya`), special days, gallery strip, visit planning.
    - `/seva`: information only. What puja/seva is, six categories, how to arrange one at the temple today, and a fraud warning. No prices, no booking (money module off).
    - `/yatra`: timings, location, how to reach (distances from `content/facts.ts`), facilities, do's & don'ts, best time, where to stay, nearby places, tips.
    - `/gallery`: an honest "representative artwork" notice, featured image, album covers that jump to each album.
  - Shared components in `components/ramdoot/`: `PageHero` (+ breadcrumb; the image bleeds to the right edge on lg), `page-blocks` (`SectionNav`, `PanelCard`, `TickList`, `CtaBand`, `Invocation`). Moved from `components/home/`: `OrnateHeading`, `TempleNow` (new `detailed` mode) and `content-icons`. `NavLink` takes a `hash`. Page-block specimens were added to `/dev/components`; PageHero isn't there because it renders the page's `<h1>`.
  - Content: `content/temple/{parichay,darshan,seva,yatra,gallery,images}.ts`. `facts.facilities` added (null = to be confirmed). Six new album images were cropped from the Gallery mockup.
  - Deliberately not built from the designs: prices, "Book a Puja"/"Contribute", "Book Your Darshan", VIP/priority darshan, the live player, photo counts, "Submit photos", the bhog time and unverified distances. All are unconfirmed facts, money modules that are off, or need a backend.
  - Routes about, darshan, timings, seva, yatra and gallery are now `ready`: nav links work, and the sitemap and llms.txt list them. Home and footer links point at sections (`#itihas`, `#reach`, `#nearby`, …).
  - Fix: English pages were 443 px wide on 360 px phones. The footer lockup (24 px name, grid item without `min-w-0`) overflowed. The full lockup now wraps, and the footer's brand column is wider.
- **Verified:**
  - `npm run lint`: 0 problems. `npm run typecheck`: passes. Tests: 29/29 pass.
  - `next build`: 21 static routes.
  - `verify.mjs` (now 6 page pairs): 184 checks, all passing.
  - Per page: one image preload, no ₹, no daan/live links and no booking text.
  - CDP screenshots at 1440 and 360 px (hi + en, lazy images forced to load): no horizontal overflow.
  - Not done: Lighthouse (gap #9). `/dev/components` was type-checked but not viewed (it 404s in the production build).
- **Open / follow-ups:** known-gaps #8–#11; owner TODO "2026-12-20 — Phase B pages".

## 2026-12-20 — Portal › Phase B1: home page from the owner's design

- **Type:** Feature
- **Problem / goal:** the owner shared a full home-page design (maroon + gold, temple name as H1, quick actions, plan darshan, puja & seva, online offerings, Prayagraj, visitor guide, gallery, rich footer). Build it, improving where it helps.
- **What changed:**
  - Name and chrome: brand is now **श्री बड़े हनुमान जी मंदिर / Shri Bade Hanuman Ji Mandir** with the tagline "(लेटे हनुमान मंदिर), प्रयागराज". Maroon header with nav pills, a हिं | En toggle and a gold "पूजा बुक करें" button. The top strip is gone. Maroon 5-column footer.
  - Home sections live in `components/home/*`; all copy is in `content/temple/home.ts` (hi + en). The 8 images are cropped from the mockups and labelled "प्रतिनिधि चित्र". The hero image is the only `preload` image (Next 16 replaces `priority`).
  - Timings: `content/temple/timings.ts` is the temple's config (5:00 AM – 10:00 PM, Mangala 5:30, Sandhya 7:00, from the design). The footer and Plan Darshan cards read it, and a client island shows "open now / next aarti" from `getStatus` in a box of reserved height.
  - **Module gate (improvement on the design):** `routeOn()` / `featureOn()` / `publicPaths()` in `lib/routes.ts`. Switched-off modules (puja booking, donation, prasad, live) are removed from every surface: NavLink renders nothing, nav/tab/footer lists skip them, the sitemap and llms.txt skip them, the header "Book Puja" button and the seva "Book Now" buttons are hidden, and the online-offerings section disappears when none is on. The hero's second CTA falls back from live darshan to temple history.
  - In-page links (`#plan-darshan`, `#aarti-schedule`, `#location`, `#visitor-guide`) work now. Pages that aren't built yet stay dimmed with a "जल्द आ रहा है" tooltip. "View Map" appears only once `RAMDOOT_MAPS_URL` is set.
  - Seva cards are 2-up on phones (the design is desktop-only).
- **Files:** `components/home/*` (new), `components/pages/home.tsx`, `content/temple/{home,timings}.ts` (new), `content/facts.ts`, `lib/{routes,site}.ts`, `components/ramdoot/{header,footer,brand-mark,language-toggle,nav-link,bottom-tab-bar,site-page}.tsx`, `messages/{hi,en}.ts`, `app/{manifest,sitemap}.ts`, `app/llms.txt/route.ts`, `assets/temple/*.jpg`, `tests/timings.test.mjs`.
- **Verified:**
  - `npm run lint`: 0 problems. `npm run typecheck`: passes.
  - Tests: 29/29 pass, including a new check that the temple's timing config is valid and labelled.
  - `next build` (.next-verify): all routes static.
  - `verify.mjs` against `next start -p 3417`: all checks pass.
  - With flags off, the HTML has no booking, donation, prasad or live text or links, and exactly one image preload. All 8 image URLs return 200.
  - CDP screenshots at 360, 390 and 1440 px (hi + en, reduced motion): no horizontal overflow.
  - Not done: Lighthouse (gap #9).
- **Open / follow-ups:** gaps #8 and #9; owner TODO "2026-12-20 — Home design".

## 2026-12-20 — Portal › Phase A: foundation cleanup (official portal)

- **Type:** Refactor / foundation
- **Problem / goal:** the repo still served the GymYard landing kit at `/` (dark theme, app legal texts, Play Store links). The owner chose the **official portal**; Plan Phase A clears the template and sets up the foundations every later phase relies on.
- **What changed:**
  - **A1:** removed the GymYard kit: `app/(kit)/*`, `/api/legal`, GymYard legal texts, components (home, motion, scene, legal, site header/footer, Play button), `config/site.ts`, `content/features.ts`, `design/` tools and prompts, `assets/{scenes,cutouts,fonts}`, the GymYard icons and Play Console redirects.
  - **A2:** one config, `lib/site.ts`: brand + temple name, fail-closed `SITE_URL`, bilingual SEO text, contact/trust/grievance facts, and module switches in `readFeatures()`. Money modules need official mode + flag `"true"` + the trust's name (prasad also FSSAI), so independent mode forces them off (PRD GLB-13).
  - **A3:** Hindi at `/`, English at `/en`. Ramdoot-only root layout (cream, Ramdoot fonts on `<html>`). `SitePage` chrome. `pageMeta()` with hreflang hi-IN/en-IN/x-default. Bilingual 404 (flag mark, no deity art). Flag-mark icons via `ImageResponse`. Sitemap/llms.txt list `ready` routes automatically; robots, manifest. Footer columns now defined once in `lib/routes.ts`. Removed the header's disabled search button (no do-nothing controls).
  - **A4:** fact registry `content/facts.ts` (contact, geo, office hours, distances; all unconfirmed = visible placeholders) and a guard test that fails on any hard-coded time, distance or phone number outside the sources of truth.
  - **A5:** timings engine: weekday rules (Tue/Sat), date-range rules (mela/festival), full-day closures, slots past midnight, aarti windows across midnight, next aarti skipping closed days, today's special notes, `validateConfig()`. `getTempleStatus()` kept as a wrapper, so components are unchanged.
  - **A6:** root `CLAUDE.md` rewritten for this project. `scripts/verify.mjs` rewritten for the temple pages, with a per-route third-party allowlist (empty). `.env.example` (official status, trust, grievance, flags off). `README.md`.
  - **A7:** no global skill touched (none of the removed GymYard files feed one from this repo any more).
- **Files:** `lib/{site,seo,routes,timings}.ts`, `content/facts.ts`, `app/{layout,page,not-found,icon,apple-icon,sitemap,robots,manifest}.ts(x)`, `app/en/page.tsx`, `app/llms.txt/route.ts`, `components/pages/home.tsx`, `components/ramdoot/{site-page,icon-image,shell,header,footer,component-gallery}.tsx`, `components/seo/json-ld.tsx`, `app/globals.css`, `next.config.ts`, `scripts/verify.mjs`, `tests/{timings,facts,site}.test.mjs`, `CLAUDE.md`, `.env.example`, `README.md`.
- **Verified:**
  - `npm run lint`: 0 problems. `npm run typecheck`: passes.
  - Tests: 28/28 pass (8 old + 20 new). Run on Node 20 through a TypeScript loader kept outside the repo, because pnpm/Node 23 aren't installed here (gap #4). The fact guard was mutation-checked: a planted "6:30 PM" / "7 km" was caught.
  - `next build` (SITE_URL=https://example.invalid, NEXT_DIST_DIR=.next-verify): all 11 routes static.
  - `node scripts/verify.mjs` against `next start -p 3417`: all checks pass.
  - Device-emulated screenshots (DevTools protocol, reduced motion) at 360, 390 and 1440 px: no horizontal overflow.
  - Not done: Lighthouse runs (the page is a shell; Phase B1 will measure).
- **Open / follow-ups:** gaps #1–#7 in `docs/known-gaps.md`; owner steps in `docs/owner-todo.md` (2026-12-20 Phase A).

## 2026-12-20 — Portal v2 docs: PRD, design document, implementation plan

- Analysed shribadehanumanji.com (an unofficial info guide: no booking, donation, prasad or live darshan, no legal pages, conflicting facts).
- Added `docs/portal/` with PRD v2.0 (a one-click ecosystem around six core jobs and a Seva Basket for one checkout), Design v2.0 (IA, Action Hub, checkout/account/admin screens, states) and the Implementation plan (phases A–I, gate G1 before money).
- No code changed.

## 2026-11-24 — Scaffolded from gymyard-landing-kit

- Exact copy of the GymYardHQ website template for Shri Bade Hanuman Ji Mandir.
- Pending: brand text, graphics, colour tokens, legal facts (see docs/owner-todo.md).
