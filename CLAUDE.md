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
- `pnpm test` = `node --test`, loading `lib/*.ts` with Node's built-in type stripping (Node ≥ 23.6).
  Files tests import (`lib/timings.ts`, `lib/site.ts`) may use `import type` from `@/…` only.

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

## Privacy, security, legal
- Public pages set **no cookies** and load **no third-party resources**. The only exceptions
  will be the payment gateway on checkout and the stream player on `/live` (after a tap): add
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

## Verify before "done"
```
pnpm lint && pnpm typecheck && pnpm test
SITE_URL=https://example.invalid NEXT_DIST_DIR=.next-verify pnpm build   # never into .next while `pnpm dev` runs
SITE_URL=https://example.invalid NEXT_DIST_DIR=.next-verify pnpm start -p 3417
BASE_URL=http://localhost:3417 pnpm verify
```
Record each task in `changes/CHANGELOG.md` (newest on top), gaps in `docs/known-gaps.md`,
owner steps in `docs/owner-todo.md`.
