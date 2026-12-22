@AGENTS.md

# Shri Bade Hanuman Ji Mandir portal: project rules

Official, bilingual portal for the temple: bio and history, darshan and aarti, festivals, puja
booking, donations and prasad. **Read first:** `docs/portal/01-PRD.md` (what),
`02-DESIGN.md` (how it looks), `03-IMPLEMENTATION-PLAN.md` (phases A–I; build one phase at a
time). The Ramdoot kit in `docs/ramdoot-devotional-kit/` owns tokens, components and the
reference images; where it differs from `docs/portal/`, the portal docs win on scope.

The owner's global standards apply in full: `engineering-workflow`, `secure-development`,
`database-safety`, `dpdp-compliance`, `web-performance` (global skills). Icons: Hugeicons free only.

## Stack
- Next.js 16 (App Router, `cacheComponents`, `partialPrefetching`), React 19, Tailwind CSS 4.
- Read `node_modules/next/dist/docs/` before using a Next API: this version differs from older docs.
- Content pages are static (`export const ensureStatic = "navigation"`). Keep them static.
- `npm test` = `scripts/node/run-tests.mjs`: `node --test` over `tests/*.test.mjs` with the repo's own
  TS loader (`scripts/node/register.mjs`, TypeScript `transpileModule`), so Node ≥ 20.19 works.
  Built-in type stripping is not enough: `server/` uses parameter properties. Scripts run the
  same way: `node --import ./scripts/node/register.mjs scripts/x.ts`. Files tests import may use
  `import type` from `@/…` only (the loader does not resolve the alias).

## Structure
- **One config:** `lib/site.ts` (brand, `SITE_URL`, SEO text, contact/trust/grievance facts from
  env, module switches). Rename the portal there only.
- **Locales:** Hindi at `/…`, English at `/en/…`. One root layout (`<html lang="hi">`); English
  pages get `lang="en"` from `RamdootShell`. Each route is two thin files
  (`app/x/page.tsx`, `app/en/x/page.tsx`) calling one shared page component in
  `components/pages/` with `locale`. Metadata: `pageMeta()` from `lib/seo.ts` (own canonical =
  og:url, hreflang hi-IN/en-IN/x-default). Never set `openGraph.url` in a layout.
- **Page chrome:** `components/ramdoot/site-page.tsx` (`SitePage`): top strip, header, `<main
  id="main">`, footer, tab bar, WhatsApp button. A wrapper, not a layout (the language toggle
  needs the path).
- **Routes:** `lib/routes.ts`. A route is `ready: false` until its page ships; then nav links it
  and the sitemap and llms.txt list it automatically. Add the page pair to `scripts/verify.mjs`.

## One source of truth (PRD §12; never break this)
1. **Timings** come only from `lib/timings.ts` configs (base → weekday rules → date rules;
   closures final). Never type a darshan or aarti time into a component.
2. **Temple facts** (address, phone, distances, office hours, geo) come only from
   `content/facts.ts` / env. `null` = unconfirmed → visible placeholder. Never copy a value
   from another website. `tests/facts.test.mjs` fails on a hard-coded time, distance or phone.
3. **Module switches** come only from `brand.features` (`readFeatures` in `lib/site.ts`): money
   modules need official mode + flag `"true"` + trust name (prasad also FSSAI). The server must
   refuse a switched-off module's actions too, not just hide the UI. A switched-off module is
   removed from every surface, never shown disabled: use `routeOn()` / `featureOn()` from
   `lib/routes.ts` (NavLink, nav lists, sitemap and llms.txt already do).

## Design system
- Tokens in `app/globals.css` (`@theme`), from kit DESIGN.md §2: sindoor, maroon, gold, cream.
  Light only. Three names carry an `rd-` prefix: `rd-ink`, `rd-ink-2`, `rd-muted`, `rd-line`.
- Fonts via `lib/ramdoot-fonts.ts` (next/font, self-hosted at build): Noto Serif Devanagari
  (`font-head`), Tiro Devanagari Hindi (`font-sacred`), Mukta (`font-body`).
- Components in `components/ramdoot/*`; every new one goes on `/dev/components` (hi + en) with
  its states (DESIGN v2 §6). Buttons: `components/ui/button.tsx` variants.
- Text colour on cream: use `sindoor-dark` for body-size text (sindoor fails AA there).
- Deity imagery: only Shri Hanuman ji and Shri Ram Darbar, AI art labelled "कलाकृति"; never
  in error/empty states, never cropped through the face (kit DESIGN §5). Art registry:
  `content/ramdoot/art.ts` (WebP in `assets/ramdoot/art/`, sources ≤ 1920 px).
- Motion: CSS only, `transform`/`opacity`, inside `prefers-reduced-motion: no-preference`.
  Never fade the LCP element.

## Backend and staff admin (Phase C)
- **Layers:** `server/` is framework-free (Drizzle schema, auth, `authz.ts`, services). It uses
  relative `.ts` imports, so `node --test` can load it, and it is tested on in-memory PGlite
  (`tests/backend.test.mjs`). `lib/server/*` and `lib/data/*` are the Next wrappers
  (`import "server-only"`). Pages and actions never query the DB directly: they call a service.
- **One write path:** each staff change is one service function: `assertCan(role, action)` →
  validate (allow-lists; throw `InputError(field, …)`) → write + `recordAudit` **in the same
  transaction**. Then the action calls `updateTag(tag)`. A route handler uses
  `revalidateTag(tag, { expire: 0 })`, because `updateTag` works only in server actions.
- **Public reads** go through the cached getters in `lib/data/public.ts` (`'use cache'` +
  `cacheTag`). They fall back to the repo config when there is no DB or it fails. Public pages
  stay static and must never need the DB to render.
- **Admin gate, fail closed:** `/admin` works only with `FEATURE_ADMIN=true` + `DATABASE_URL` +
  a valid `AUTH_ENCRYPTION_KEY`. Otherwise `proxy.ts` and `adminContext()` return 404.
  Every admin page calls `requireStaff()` and checks `may(action)`; the services check again.
  2FA (TOTP) is mandatory; there is no path that skips it.
- **Audit log is append-only** (DB triggers in `0001_audit_append_only.sql`). Never update or
  delete it, and never drop those triggers.
- **Migrations:** forward-only and additive. Use `npm run db:generate`, review the SQL, then
  `npm run db:migrate` (a remote DB needs `--confirm=<host>`). See `docs/runbooks/database.md`.
- Uploads go through a route handler (`app/admin/shringar/upload`), never a server action with
  a raised body limit. Check the same origin, the session, the role and the size, then let sharp
  re-encode the image. Never echo DB error text to the UI: it can contain row data such as
  password hashes.
- A local production check against PGlite needs `DB_LOCAL_VERIFY=true`. Then run verify with
  `ADMIN_EXPECTED=true` (admin on) or without it (admin must 404).

## Money: devotee sign-in, basket, payments (Phase D)
- **Gate:** `commerceReady(env)` in `lib/site.ts`. A money module must be on, and the DB, AUTH key, Razorpay keys, webhook secret and MSG91 keys must all be set. Otherwise `proxy.ts` returns 404 for `/tokri*` and `/khata*`, and `commerceContext()` returns 404 for every page, action and the webhook.
- **Prices come only from the server.** A money module adds one `CatalogEntry` (`server/commerce/catalog.ts`) to `liveCatalog()` in `lib/server/commerce.ts`, behind its own switch. The basket in localStorage (`rd-basket`) holds choices, never amounts. Use `lib/money.ts`: integer paise, never floats.
- **The webhook is the only thing that marks a checkout paid.** The browser callback just navigates. Each event id is recorded, so replays do nothing, and `payments` is unique per gateway payment id and append-only. A line that can't be fulfilled gets a refund row and a `refund.issue` job.
- **No gateway, SMS or HTTP call happens inside a transaction.** Work after a payment goes into the outbox: `enqueue(tx, …)` in the same transaction, run by `/api/jobs/run` (cron with `CRON_SECRET`). A Phase E/F/G fulfilment step is a new job kind with a handler. Never enqueue a kind that has no handler.
- **Capacity** changes only through `server/commerce/capacity.ts`, using conditional UPDATEs. The DB CHECK `held + booked <= capacity` is the last line of defence.
- **Consent:** write through `server/devotee/consent.ts` only. `consent_records` is append-only, optional purposes start off, and a change is recorded only when the state actually changes. A new purpose, data item or processor also updates `content/legal` (bump the version) and `/khata/sahmati`.
- **Third parties:** the Razorpay script is allowed only by the `/tokri/checkout` CSP in `next.config.ts`, and the page loads it only when Pay is pressed. `verify.mjs` checks that every other page's CSP has no gateway origin.
- Verify with checkout on: `COMMERCE_EXPECTED=true`. Use a test env with fake `rzp_test_` keys, never real ones in a local run.

## Puja booking (Phase E)
- **Gate:** `sevaContext()` = `commerceReady` + `FEATURE_SEVA_BOOKING`. `proxy.ts` 404s `/seva/*` sub-paths when off; `/seva` itself stays a static info page and shows the catalogue only from `getPublicSevas()`.
- **Never invent sevas, prices or rules.** Everything a devotee sees before paying (days, capacity, cut-offs, proof type, refund %) is entered by staff in `/admin/seva`. No defaults. Never print a guaranteed result or 80G text.
- **A booking exists only from a paid line:** `fulfilers` in `server/commerce/payments.ts` calls `createBookingForLine`. A new fulfilment kind adds itself there.
- **Status moves:** only through `server/seva/bookings.ts` (`move()`); the DB trigger `bookings_transition` refuses any other edge, and `booking_events` is append-only. Never drop either.
- **Bookings snapshot their rule** (`startsAt`, `cancelCutoffHours`, `cancelRefundPercent`): read the booking's own values, never the seva's current ones, when cancelling or rescheduling.
- **Messages** go only through the `notify.booking` job (`notify(tx, …)`); they never carry gotra, wish or family names. Proof is a signed link (`server/seva/tokens.ts`), never a public URL.
- Postgres gotcha: `substring(x from $1)` with a bound text param is read as the regex form. Use `right()`/`left()`.

## Donations and receipts (Phase F)
- **Gate:** `daanContext()` = `commerceReady` + `brand.features.donations` (`FEATURE_DONATIONS` + trust name, **reg no and PAN**). `proxy.ts` 404s `/daan*` and `/en/daan*` when off. 80G appears only with `brand.trust.has80G` (flag + PAN + URN).
- **Receipt serials** come only from `nextSerial()` in `server/daan/donations.ts`, inside the payment transaction. The `receipt_series` trigger allows `last + 1` only. Never insert a donation any other way, never reuse or skip a number, never drop the triggers.
- **Donations and cancellations are append-only.** A wrong receipt is cancelled with a reason (`cancelReceipt`), never edited. A refund writes a reversal through `reverseDonationByLine`.
- **PAN:** stored sealed (`seal`) + last 4; show `maskPan()` everywhere. The full PAN appears only in the audited Form 10BD export. Messages never carry PAN, address or dedication.
- **No foreign contributions:** the fulfiller refunds when Razorpay's `international` is not exactly `false`. Don't loosen this without an FCRA decision from the owner.
- **Receipt PDF** is deterministic (fixed metadata, `useObjectStreams:false`); a layout change updates `tests/golden/receipt-layout.json` with `UPDATE_GOLDEN=1` and a look at the PDF. Fonts load from `assets/fonts/mukta` (traced via `outputFileTracingIncludes`).
- Verify with donations on: `DAAN_EXPECTED=true` (needs fake `RAMDOOT_TRUST_REG_NO` / `RAMDOOT_TRUST_PAN`).

## Prasad (Phase G)
- **Gate:** `prasadContext()` = `commerceReady` + `brand.features.prasadShop` (`FEATURE_PRASAD_SHOP` + trust name + `RAMDOOT_FSSAI_NO` + a valid `RAMDOOT_GST_MODE`; `tax_invoice` also needs GSTIN + state). `proxy.ts` 404s `/prasad*` and `/en/prasad*` when off.
- **Never invent** products, prices, pincodes, fees, HSN codes, GST rates or the pickup place: staff enter them in `/admin/prasad`. A sanctum line only when staff write it.
- **Server-made lines:** the delivery fee is an `extras()` line appended after the client's lines (keep the client index mapping); the client may never send it. Own-address serviceability is `checkAddress()`.
- **Bills** come only from `issueInvoiceForCheckout` (a payment finaliser) with `nextInvoiceSerial()` in the payment transaction. `prasad_invoices` and `prasad_order_events` are append-only; `invoice_series` allows +1 only; order status moves only through `server/prasad/orders.ts` (DB trigger checks the edge). Never drop those triggers.
- **Messages** (`notify.prasad`) never carry the address or gift message; the gift message is erased on delivered/cancelled. Pickup QR and bill links are HMAC tokens (`server/prasad/rules.ts`).
- No 80G or donation text on prasad. A layout change updates `tests/golden/invoice-layout.json` with `UPDATE_GOLDEN=1` and a look at the PDF.
- Verify with prasad on: `PRASAD_EXPECTED=true` (needs a fake `RAMDOOT_FSSAI_NO` and `RAMDOOT_GST_MODE`).

## My khata, reminders, live (Phase H)
- **Rights:** profile, export and erasure go only through `server/devotee/rights.ts`. Export and erase take the devotee from the session, never an id in the URL. Erasure is refused while anything is open, and it keeps receipts, bills, payments and consent rows. A new personal-data table must be added to `exportData` **and** `eraseAccount` in the same change.
- **Route handlers with no params:** call `await connection()` first if they return early, before touching the request. Otherwise Next prerenders the early response, such as a 404, at build time.
- **Reminders:** `remindersReady(env)` = the flag + `commerceReady` + a channel. Consent is read per channel (`aarti_push`, `aarti_email`) at send time. Push endpoints are allowed only for the four push services (`validPushSubscription`), checked on save and again on send. Reminder jobs run in their own cron pass (`only` / `except`). A reminder is never sent after its aarti has started.
- **Live:** staff store a YouTube ID, never a URL, and the code builds the embed URL. Only `/live` and `/en/live` may frame youtube-nocookie (CSP + verify allowlist), and only after a tap.
- **`/sw.js` is push-only:** no fetch handler, no caching. Adding either needs a Cookie Policy entry.
- Verify with these on: `REMINDERS_EXPECTED=true` (fake VAPID keys), `LIVE_EXPECTED=true`.

## Engagement (Phase I, batch 1)
- **Ram naam:** `features.ramNaam` = official + `FEATURE_RAM_NAAM` + DB + valid AUTH key; `proxy.ts` 404s `/(en/)?ram-naam` when off and the actions call `ramNaamContext()`. A page counts only through `countPage()`: signed challenge, proof-of-work, ≥ 20 s, spent once. Never add a third-party captcha (owner decision); never store what the devotee writes.
- **Sankalps:** only through `server/path/sankalp.ts` (own + open rows, conditional UPDATE). New engagement tables go into `exportData` **and** `eraseAccount`.
- **Service worker:** caching is opt-in (`rd-offline-v1` exists only after "Save for offline"), GET + same origin, path pages + `/offline` + `/_next/static` only, never account/money/admin/API/live/ram-naam. Widening it needs a Cookie Policy update and the verify check.
- **Planner:** times only from `resolveDay`; never add durations, distances or travel times without confirmed facts.
- Verify with Ram naam on: `RAMNAAM_EXPECTED=true` (with `FEATURE_RAM_NAAM=true`, a DB and the AUTH key).
- DevTools offline emulation does not reach the service worker: test offline by stopping the server.

## Event sign-ups (Phase I, batch 2)
- **Gate:** `eventsContext()` = `commerceReady` + `brand.features.events` (official + `FEATURE_EVENTS` + a money module, for sign-in). `proxy.ts` 404s `/(en/)?karyakram/*`, `/(en/)?khata/karyakram`, `/admin/karyakram` when off; actions check again.
- **One service:** every change goes through `server/events/events.ts`. It locks the event row, moves the counters with the registration in one transaction, and promotes the oldest waitlisted person when a place frees up. The DB CHECKs and the partial unique index are the last line; never write `event_registrations` elsewhere.
- **Never invent events:** title, time, place, places and waitlist size come only from staff in `/admin/karyakram`. No price, no 80G text: sign-ups are free.
- **Privacy:** staff see masked phones only; messages (`notify.event`) carry name, title and time only; rows go 90 days after the event; erasure calls `releaseForErasure` (releases places, then deletes).
- Verify with events on: `EVENTS_EXPECTED=true` (with `FEATURE_EVENTS=true` and a money module).

## Form 10BE and donation figures (Phase I, batch 3)
- **Never make our own Form 10BE:** it comes from the income-tax portal after Form 10BD. Staff record the 10BD (`recordFiling`) and attach the portal PDF (`attachCertificate`, route `/admin/hisaab/10be/upload`). The PAN-ending match against standing 80G receipts is the guard against a wrong account; never remove it.
- `tenbd_filings` is append-only and `tenbe_certificates` is never updated (triggers in `0014`). Never drop them. The PDF is served only from `/khata/daan/10be/[id]` as an attachment with the sandbox CSP (`next.config.ts`).
- **Figures** come only from `publicIncome()` / `summariseIncome()` (`MIN_GROUP` = 5): never show a fund or month below it, never add figures typed by hand, never show spending without an owner decision. Gate: `features.transparency` (donations + `FEATURE_TRANSPARENCY`).
- Verify with figures on: `TRANSPARENCY_EXPECTED=true`.

## Privacy, security, legal
- Public pages set **no cookies** and load **no third-party resources**. The only exceptions
  are the payment gateway on checkout and the stream player on `/live` (after a tap): add
  them to `thirdPartyAllowlist` in `scripts/verify.mjs` and the CSP in `next.config.ts` together.
- Analytics or any tracker needs a consent banner (Reject = Accept prominence) and a Cookie
  Policy entry **before** it ships.
- Puja fees and prasad are never donations: never print 80G text on them.
- Legal pages (privacy, terms, refund, shipping, cookies, grievance) are rebuilt in Plan B7;
  business facts only from env, unset values render as placeholders.

## Performance
- Before and after every visual or asset change: production build + Lighthouse mobile (median
  of ≥ 5) + full-page pixel diff at 390 and 1440 px with reduced motion.
- `next.config.ts` `images.deviceSizes` tops out at 1920; keep sources ≤ 1920 px (`pnpm verify`).
- One `fetchPriority="high"` hero image; everything else lazy. Maps and video are click-to-load.

## Launch hardening: CI gates and keys
- **CI** (`.github/workflows/ci.yml`, no repository secrets): `npm audit --omit=dev --audit-level=high`, lint,
  typecheck, tests (with a Postgres 17 service for `tests/postgres-race.test.mjs`), gitleaks,
  Semgrep (`p/owasp-top-ten`, `p/typescript`, `p/react`, ERROR fails), build + verify with
  everything off, Lighthouse CI (`lighthouserc.json`), then a fake all-on env (generated in
  the job, `rzp_test_` keys) → migrate → build → verify with every `*_EXPECTED`. A new module
  adds its flag and `*_EXPECTED` to that job.
- **Race tests on real Postgres** need `TEST_DATABASE_URL` (localhost only; each run creates and
  drops its own `rd_race_<hex>` database). A new money or capacity path adds a parallel case.
- **Key rotation:** `AUTH_ENCRYPTION_KEY` seals and signs; `AUTH_ENCRYPTION_KEY_PREVIOUS` only
  opens (`openWithKeyring`). Every `loadKey` call passes both env values. Never re-seal
  append-only rows. Runbook: `docs/runbooks/key-rotation.md`.
- **Share image:** `app/opengraph-image.jpg` + `twitter-image.jpg` come from
  `scripts/make-og-image.mjs` (sharp + Pango shapes Devanagari; satori can't). Re-run it after
  a brand or art change. `pageMeta` names it on every page (a page's own `openGraph`
  replaces the inherited file image).

## Verify before "done"
```
npm run lint && npm run typecheck && npm test
SITE_URL=https://example.invalid NEXT_DIST_DIR=.next-verify pnpm build   # never into .next while `pnpm dev` runs
SITE_URL=https://example.invalid NEXT_DIST_DIR=.next-verify pnpm start -p 3417
BASE_URL=http://localhost:3417 pnpm verify
```
Record each task in `changes/CHANGELOG.md` (newest on top), gaps in `docs/known-gaps.md`,
owner steps in `docs/owner-todo.md`.
