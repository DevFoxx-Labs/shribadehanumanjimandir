# Implementation plan: Shri Bade Hanuman Ji Mandir Portal

| | |
|---|---|
| **Version** | 1.0 · 20 Dec 2026 |
| **Implements** | [01-PRD.md](01-PRD.md) v2.0 · [02-DESIGN.md](02-DESIGN.md) v2.0 |
| **Repo** | this repo (Next.js 16.4, React 19.3, Tailwind 4, pnpm) |
| **Current state** | Kit M0 + M1 done. **Phase A done (2026-12-20)**: GymYard kit removed; one config; hi/en shell at `/` and `/en`; fact registry; timings engine with rules; verify script; 28 tests. **Phase B content done (2026-12-20):** home, parichay, darshan, seva (information only), yatra, gallery, path + reader, ram-darbar, utsav (+ .ics), lekh, prashn, sampark and draft legal notices are live in hi + en; HinduTemple/FAQPage/Article JSON-LD; site-wide text size. **Open:** lawyer review of the notices, a pandit proofread of the path texts, owner facts, OG images (gap #3), Lighthouse (gap #9). **Phase C built (2026-12-20):** Postgres + Drizzle schema and migrations, staff sign-in with Argon2id + mandatory TOTP, roles, append-only audit log, `/admin` with notice, crowd, shringar, timing overrides and festival dates, tag revalidation, runbook `docs/runbooks/database.md`. Verified locally on PGlite. **Waiting on the owner:** India-region Postgres, R2 bucket, keys, first admin, restore drill (owner-todo). **Phase D core built (2026-12-20):** phone OTP (MSG91) with a consent ledger, devotee sessions, server pricing through a catalogue contract, capacity holds, idempotent checkout, Razorpay orders and the signed webhook as the source of truth, automatic line refunds, a DB outbox plus cron, retention purges, `/tokri`, checkout, the status page and `/khata/sahmati`; notices updated. Everything is a 404 until a money module and every key are set. **Open:** test-mode payment and SMS (owner keys), Postgres race test (gaps #23–#30). **Phase E built (2026-12-20):** sevas and packages managed by staff (no invented sevas), the `/seva/[slug]` booking flow into the basket, bookings created by the paid webhook with a DB-checked state machine, devotee cancel/reschedule before the cut-off, office cancel, worksheet, proof upload to R2 with signed 7-day links, counter QR check-in, Resend + AiSensy notifications through the outbox, the 90-day purge, SLA breaches in red. Off until `FEATURE_SEVA_BOOKING` and all keys are set. **Open:** real keys and templates, R2 CORS, add-ons (gaps #31–#39). **Phase F built (2026-12-20):** staff-made donation purposes, one-screen `/daan`, gap-free receipt serials per FY from a locked row in the payment transaction (DB trigger: +1 only), deterministic Devanagari receipt PDF (HarfBuzz + pdf-lib, golden test), signed receipt links by email/WhatsApp, `/khata/daan`, foreign-source refund + declaration, `/admin/hisaab` (fund totals, ledger, CSV + 10BD data, receipt cancel as reversing row, Settlements API reconciliation). Off until `FEATURE_DONATIONS` + reg no + PAN + all keys. **Open:** CA sign-off, real keys and template, recon format (gaps #40–#47). **Phase G built (2026-12-20):** prasad products with FSSAI facts and stock, `/prasad` + product pages, staff pincode list with estimated days, delivery (staff-set fee line) or counter pickup with a signed QR, gifts with a message, order queue (pack, dispatch with courier + tracking, delivered, ready, cancel + refund), counter scan screen, one GST bill per checkout (bill of supply or tax invoice by config) with a gap-free serial per FY, `/khata/prasad`, Shipping Policy. Off until `FEATURE_PRASAD_SHOP` + FSSAI + the CA's GST mode. **Open:** courier API, credit notes, claim flow (gaps #48–#56). **Phase H built (2026-12-22):** `/khata` hub with tabs and "again" (pre-filled forms only), DPDP rights on `/khata/data` (correction, JSON + PDF export, erasure that keeps statutory rows), aarti reminders by push + email (owner decision: no WhatsApp) with per-channel consent and quiet hours, `/live` YouTube facade + `/admin/live`, retention purges for message jobs and throttle rows, breach and peak-day runbooks, load + checkout scripts. Off until `FEATURE_AARTI_REMINDERS` / `FEATURE_LIVE_DARSHAN` and keys. **Open:** VAPID keys, stream permission, staging load run, gaps #57–#67. **Phase I batch 1 built (2026-12-22):** opt-in offline path texts + install (service worker, `/offline`), visit planner on `/yatra#yojana`, path sankalps on `/khata/path`, Ram naam lekhan at `/ram-naam` with our own proof-of-work (owner decision). Panchang skipped until a licensed source; events, monthly daan + 10BE and the transparency dashboard deferred. Off until `FEATURE_RAM_NAAM`. **Open:** gaps #68–#74. **Phase I batch 2 built (2026-12-22):** free event sign-ups (`/karyakram`, `/khata/karyakram`, `/admin/karyakram`) with capacity and a waitlist that auto-confirms the oldest person and tells them (owner decision). Off until `FEATURE_EVENTS` + a money module. **Open:** gaps #75–#80; monthly daan + 10BE and the transparency dashboard still deferred. **Phase I batch 3 built (2026-12-22):** Form 10BD record + portal-made Form 10BE attached per donor (PAN-ending match) and downloadable in `/khata/daan`; public donation figures `/paardarshita` (income by fund and month, small groups merged or left out). Off until `FEATURE_TRANSPARENCY` (figures) / donations (10BE). **Open:** gaps #81–#86; monthly daan (reminder + pay link, owner decision) not built. **Next:** P1 launch checklist (G1 legal gate, owner keys), then modules on one at a time. Mode: **official portal** (owner decision, 2026-12-20). |

> **How to use this plan with Claude Code:** one phase per session or PR, in order. Each phase lists its tasks, files, tests and a **Definition of Done**. Don't start the next phase until the DoD and the verify block pass. Commit messages carry requirement IDs (for example `feat(seva): SEVA-11 three-step booking`).

---

## 0. Standards applied to every phase

| Standard | What it means here |
|---|---|
| **Engineering workflow** | Read `node_modules/next/dist/docs/` before using any Next API (v16 differs: `cacheComponents`, `use cache`, `cacheTag`, `updateTag`/`revalidateTag`, `proxy.ts`). Small PRs. Tests before "done". Log each task in `changes/CHANGELOG.md`, gaps in `docs/known-gaps.md`, owner steps in `docs/owner-todo.md`. |
| **Security by design** | Server-side validation (zod) on every input; authz checked in every server action and route handler (never trust the UI); CSP with nonces; rate limits; secrets only in server env (never `NEXT_PUBLIC_`); `pnpm audit` in CI; webhook signature check plus idempotency keys. |
| **Database safety** | Forward-only migrations in git (Drizzle). Backups and PITR on. No destructive migration without a backup plus owner sign-off. Money tables are append-only; corrections are reversing rows. Prod data is never used locally. Least-privilege DB roles (app vs migrator). |
| **DPDP** | Notice plus purpose at every collection point; separate, unticked marketing consent; retention jobs; export and delete; processor list; breach runbook. See PRD §9. |
| **Icons** | Hugeicons free only, through `components/icon.tsx`. |
| **Web performance** | Static by default (`ensureStatic = "navigation"` on content pages). Client islands are small. Before and after every visual or asset change: `pnpm build`, Lighthouse mobile (median of ≥ 5) and a pixel diff at 390 and 1440 px with reduced motion. |

**Verify block** (run at the end of every phase):
```
pnpm lint && pnpm typecheck && pnpm test
SITE_URL=https://example.invalid NEXT_DIST_DIR=.next-verify pnpm build
SITE_URL=https://example.invalid NEXT_DIST_DIR=.next-verify pnpm start -p 3417
BASE_URL=http://localhost:3417 pnpm verify
```

## 1. Architecture decisions

| Concern | Decision | Why / alternative |
|---|---|---|
| Rendering | Content pages are static (`use cache` + `cacheTag`), revalidated on publish from admin. Live bits (status, countdown, crowd, basket) are client islands fed by the static schedule JSON. | Festival peaks (20–50×) hit the CDN, not the DB |
| Slow content (bio, history, path texts, articles, FAQ, legal) | **Typed TS/MDX in the repo** (`content/**`), the same pattern as `content/legal`. It is reviewed in PRs. | No CMS cost or lock-in. A headless CMS (Payload/Sanity) can be added later if editors need it; check Next 16 support first. |
| Operational data (timings, overrides, notices, crowd, shringar, events, sevas, products, prices) | **Postgres** (India region, e.g. Neon/Supabase ap-south-1 or AWS RDS Mumbai) via **Drizzle ORM** + migrations | Staff must change it daily without a deploy |
| Admin | Custom `/admin` in the same app (server actions, role checks, audit log) | Five mobile tasks + worksheet; a generic CMS fits these poorly |
| Staff auth | Email + password (Argon2id) + **mandatory TOTP/passkey**; DB sessions; 30 min idle timeout | ADM-12 |
| Devotee auth | Phone OTP (SMS via a DLT-registered provider, e.g. MSG91; WhatsApp OTP fallback); httpOnly session cookie | No passwords for devotees |
| Payments | **Razorpay** (UPI-first, Orders API, webhooks, refunds; Subscriptions/UPI Autopay for P2 monthly daan). Cashfree as an alternative. Separate gateway account if FCRA ever applies. | KYC'd to the trust (G1.2) |
| Jobs | A queue with retries (Inngest or Upstash QStash) for webhooks → fulfilment, receipts, notifications, reminders and retention purges | Webhooks must return fast; work must be retryable |
| Files | S3-compatible private storage (Cloudflare R2/S3 Mumbai) with signed, expiring URLs for proof media and receipts | SEVA-14 |
| PDFs | Server-side receipt PDF (`@react-pdf/renderer` or pdf-lib) with embedded Devanagari font | Correct Hindi shaping; test the rendering |
| Messaging | WhatsApp BSP (Interakt/Gupshup/AiSensy) with approved templates; email (Resend/SES); web push (VAPID) | NOTIFY |
| Live | YouTube Live (or Cloudflare Stream) behind a click-to-load facade | No third-party code until the user taps |
| Hosting | Vercel (region `bom1`) or equivalent; Sentry (PII scrubbed); uptime monitor | |

```mermaid
flowchart LR
  B[Browser / PWA] --> CDN[CDN: static pages + schedule JSON]
  CDN --> APP[Next.js 16 app: server actions + route handlers]
  APP --> DB[(Postgres - Drizzle)]
  APP --> S3[(Private storage: proof, receipts)]
  APP --> PG[Razorpay]
  PG -- signed webhook --> APP
  APP --> Q[Job queue]
  Q --> WA[WhatsApp BSP] & EM[Email] & PUSH[Web push] & PDF[Receipt PDF]
  ADMIN[Staff /admin + 2FA] --> APP
```

**Code layout (target):**
```
app/(site)/[[...locale]]/…      public pages (hi at /, en at /en)
app/(site)/tokri/… khata/…      basket, checkout, account (dynamic)
app/admin/…                     staff (noindex, 2FA)
app/api/webhooks/razorpay/route.ts
content/{parichay,path,lekh,faq,legal}/…   repo content
db/schema/*.ts  db/migrations/*  db/seed/*
lib/{timings,money,receipts,capacity,otp,authz,audit,consent}.ts
server/actions/{seva,daan,prasad,basket,admin}/*.ts
jobs/*.ts
components/ramdoot/*            (existing) + new components from DESIGN §5
```

## 2. Phases

Sizes: **S** ≈ 1–2 days · **M** ≈ 3–5 days · **L** ≈ 1–2 weeks (one developer with Claude Code). These are rough; re-estimate after Phase A.

### Phase A: Foundation cleanup (S–M)
| # | Task | Files |
|---|---|---|
| A1 | Remove the GymYard landing kit: `app/(kit)/*`, `components/home/*`, `assets/{scenes,cutouts}`, `content/features.ts`, GymYard tokens and fonts. Keep `content/legal` (rewrite it in Phase B). | many |
| A2 | Merge `config/site.ts` into `lib/site.ts` (one config); keep the fail-closed `SITE_URL` | `lib/site.ts`, `lib/seo.ts` |
| A3 | Locale routing hi `/` and en `/en/…`; `pageMeta()` with hreflang hi-IN/en-IN/x-default | `app/(site)/…`, `lib/i18n.ts` |
| A4 | **Fact registry** `content/facts.ts`: address, geo, distances, office hours, phone, all marked `isPlaceholder` until the owner confirms. A test fails if a component hard-codes one. | `content/facts.ts`, `tests/facts.test.mjs` |
| A5 | Extend `lib/timings.ts`: weekday overrides, date-range overrides, closures, midnight rollover, "today's special"; tests with mocked IST dates (PRD §12) | `lib/timings.ts`, `tests/timings.test.mjs` |
| A6 | Rewrite the root `CLAUDE.md` for this project (DESIGN §11); update `verify.mjs` for the Ramdoot pages and a per-route third-party allowlist (empty for now) | `CLAUDE.md`, `scripts/verify.mjs` |
| A7 | Update the global skills that were extracted from this codebase, if they are touched (CLAUDE.md rule) | `~/.claude/skills/*` |

**DoD:** `/` renders an empty Ramdoot shell (header, footer) in hi + en. No GymYard file or token remains. Timing tests cover all override types. The verify block is green.

### Phase B: Information ecosystem pages (L), **P0 content**
| # | Task | IDs |
|---|---|---|
| B1 | Home Action Hub in section order (DESIGN §3), `ActionHub`, `CrowdDot` (static for now), `BioTeaser`; match `reference/01` | HOME-*, GLB-10/12 |
| B2 | `/parichay` + `itihas` (Timeline with source/tradition badges), `mahatva`, `niyam`, `trust` (official mode only) | PARICHAY-* |
| B3 | `/darshan`, `/aarti` (collection + bhog), `/live` placeholder (flag off) | DARSHAN-*, PAR-20…25 |
| B4 | `/path` + `/path/[slug]` (chalisa first; reader tools, counter, bell) and `/ram-darbar` | PATH-*, RAM-01, PAR-30…32 |
| B5 | `/utsav` + `/utsav/[slug]` with ICS export | UTSAV-10/11, PAR-40/41 |
| B6 | `/yatra` (click-to-load map facade), `/gallery`, `/lekh` + `/lekh/[slug]`, `/prashn`, `/sampark` | YATRA-10, MEDIA-*, PAR-50…96 |
| B7 | Legal pages for the temple portal: privacy, terms, cookie, refund/cancellation, shipping, grievance, all reading `lib/site.ts` facts and showing placeholders until confirmed | PRD §8/§9 |
| B8 | SEO: JSON-LD (HinduTemple with hours from the timings engine, Event, Article, BreadcrumbList), sitemap, `llms.txt`, OG images | SEO-* |
| B9 | `TextSizeControl`, a11y pass, Lighthouse + pixel diff | DESIGN §8 |

**DoD:** every P0 page is in hi + en; Lighthouse mobile ≥ 90 on home, darshan, chalisa and parichay; no overflow at 360 px or at 130% text; content is written in your own words (nothing copied from the reference site).

### Phase C: Operations backend + staff admin (L) → **P0 launch**
| # | Task |
|---|---|
| C1 | Postgres + Drizzle: schema for timings, overrides, notices, crowd, shringar, events, site settings, staff users, audit log; first migration; seed from `content/ramdoot/demo.ts` **marked demo** |
| C2 | Staff auth: Argon2id + TOTP/passkey mandatory; sessions; role model (PRD ADM-10); `lib/authz.ts` with a `can(role, action)` check used by every action |
| C3 | Append-only `AuditLog` written in the same transaction as each mutation |
| C4 | `/admin` mobile-first: five task tiles (shringar photo upload → resize → storage; notice; crowd; timings and overrides editor with a preview of "today"; events) |
| C5 | Publish → `updateTag`/`revalidateTag` for the affected pages + schedule JSON; verify that static pages refresh within 60 s |
| C6 | Security headers (CSP nonce, HSTS, frame-ancestors none), rate limiting on admin login, `noindex` on `/admin` |
| C7 | Backups/PITR on; restore drill documented in `docs/runbooks/database.md` (§4) |

**DoD:** a staff member posts a shringar photo and a notice from a phone in < 1 min; a timing override shows on every surface; the audit log records all of it; a restore drill succeeded. **→ P0 launch** (after the owner confirms the facts and the legal pages).

---

> ### ⛔ Gate G1: legal (PRD §8)
> Phases D–G may be **built and tested in gateway test mode** before G1. The production feature flags (`FEATURE_SEVA_BOOKING`, `FEATURE_DONATIONS`, `FEATURE_PRASAD_SHOP`) stay `false` until the owner checks off G1.1–G1.10 in `docs/owner-todo.md`. Independent mode forces them off in code.

### Phase D: Devotee identity, basket and payments core (L)
| # | Task |
|---|---|
| D1 | Phone OTP: send/verify server actions; hashed OTP, 5-minute expiry, 5 attempts, per-phone and per-IP rate limits; WebOTP; DLT template |
| D2 | `Devotee`, `Consent` (purpose, version, timestamp, channel), `Address`, `SavedName` tables + migrations |
| D3 | `lib/money.ts`: integer paise only, never floats; price is always recomputed on the server from DB packages/products |
| D4 | Basket: client store (localStorage, 24 h TTL) → server `Checkout` snapshot at checkout (re-price, re-validate capacity) |
| D5 | Razorpay: create the order from the checkout snapshot; the client handler only redirects; **the webhook is the source of truth**: signature verify, idempotency (unique `gateway_payment_id`), mark paid → enqueue fulfilment |
| D6 | Line-level fulfilment with automatic partial refunds (sold out after payment) |
| D7 | `/tokri`, `/tokri/checkout`, `/tokri/safal/[id]` (DESIGN §4.5); gateway script **only** on checkout (allowlisted in `verify.mjs`) |
| D8 | Tests: price tampering rejected; duplicate webhook is a no-op; capacity race (100 parallel checkouts for 10 slots → exactly 10); refund path |

**DoD:** in test mode a mixed basket pays once and produces correct per-line records; every D8 test passes.

### Phase E: Puja booking (L)
| # | Task | IDs |
|---|---|---|
| E1 | `SevaService`, `Package`, `Availability` (atomic capacity decrement with `UPDATE … WHERE booked < capacity`), `Booking` state machine | SEVA-10/12 |
| E2 | `/seva` catalogue + `/seva/[slug]` three-step flow (DESIGN §4.1–4.2) | SEVA-11 |
| E3 | Admin: booking list, **pujari worksheet** (tablet + print), mark done, proof upload (batch or single) | SEVA-13 |
| E4 | Proof delivery: signed URL (7-day link, re-issuable from khata until 90 days) → WhatsApp + email; purge job at 90 days | SEVA-14 |
| E5 | Reschedule/cancel rules + refunds; audit | SEVA-15 |
| E6 | Event-linked sevas (UTSAV-12); optional counter QR (SEVA-16) | |

**DoD:** the full flow book → worksheet → done → proof → WhatsApp works in test; SLA breaches show red on the dashboard.

### Phase F: Donations + receipts (M–L)
| # | Task | IDs |
|---|---|---|
| F1 | `/daan` one-screen form (DESIGN §4.3); purposes from the DB; 80G fields only when `RAMDOOT_TRUST_HAS_80G` | DAAN-10/11 |
| F2 | Receipt serials: gap-free per FY via a DB sequence-table row lock inside the payment-confirmation transaction; format `DN/2027-28/000123` | DAAN-12 |
| F3 | Receipt PDF (Devanagari font embedded; golden-file test for the layout); delivered by email/WhatsApp; kept in khata | DAAN-12 |
| F4 | Indian-source-only guard when there is no FCRA (declaration + gateway international cards off) | DAAN-13 |
| F5 | Accounts screens: ledger, fund totals, reconciliation against the gateway settlement report, CSV + Form 10BD data export; receipt cancellation = reversing entry with a reason | DAAN-15 |

**DoD:** 1,000 simulated donations give 1,000 consecutive serials with no gaps or duplicates; puja and prasad lines never get 80G text (tested).

### Phase G: Prasad (M)
| # | Task | IDs |
|---|---|---|
| G1 | `Product` (FSSAI fields, stock), `/prasad`, `/prasad/[slug]`, pincode serviceability (shipping partner API or an uploaded pincode list) | PRASAD-10 |
| G2 | Delivery vs **temple pickup** (pickup QR, counter scan screen in admin) | PRASAD-11 |
| G3 | Gift shipping, order list, dispatch, tracking updates via webhook → notification | PRASAD-12 |
| G4 | Invoice/bill-of-supply document per the CA's GST decision | BASKET-03 |

### Phase H: My khata, notifications, live (M–L) → **P1 launch**
| # | Task | IDs |
|---|---|---|
| H1 | `/khata` tabs, booking stepper, receipts, orders, "again" actions | ACC-10…12 |
| H2 | DPDP rights: data export (JSON + PDF summary), correction, account deletion (anonymise, keep statutory financial rows), consent withdrawal | ACC-13 |
| H3 | Notification service: templates in hi/en, transactional vs opt-in topics, quiet hours, per-channel opt-out | NOTIFY |
| H4 | Aarti reminders (web push + WhatsApp opt-in), scheduled 15 min before from the timings engine (overrides respected) | DARSHAN-04 |
| H5 | `/live` with a click-to-load facade, schedule, reminder bells (flag `FEATURE_LIVE_DARSHAN`) | DARSHAN-12 |
| H6 | Retention jobs (proof 90 d, baskets 24 h, OTP logs 30 d); breach runbook `docs/runbooks/breach.md` | PRD §9 |
| H7 | Load test: 50× normal traffic on content plus 200 checkouts/min; peak-day runbook | NFR |

**DoD (P1 launch):** PRD §12 P1 checklist fully ticked, G1 signed off, then flags on in production one module at a time (donations → seva → prasad), each with a 48 h watch.

### Phase I: Engagement (P2, ongoing)
Monthly daan (UPI Autopay) · event registration + waitlist · Ram naam lekhan (rate-limited, bot-protected) · path sankalp sync · panchang (licensed source) · yatra planner · transparency dashboard (fund utilisation) · PWA offline paths + install · Form 10BE certificates.

## 3. Test strategy

| Layer | What | Tool |
|---|---|---|
| Unit | timings (all override types, IST midnight), money (paise), receipt serials, capacity, authz matrix, consent | `node --test` (existing `tests/*.test.mjs`), add vitest only if needed |
| Integration | server actions with a throwaway Postgres (Docker/testcontainers); webhook signature + idempotency; refunds | |
| E2E | the five PRD §11 flows in hi + en at 390 and 1440 px; gateway test mode | Playwright |
| Visual | pixel diff vs `reference/*.png` and the previous build, reduced motion | Playwright screenshots |
| Perf | Lighthouse mobile median of 5 per key page; JS budget check in `verify.mjs` | |
| Security | `pnpm audit`, header check, authz negative tests (every admin action as every role), OTP brute-force test | |
| a11y | axe in Playwright on every page; manual screen-reader pass on checkout | |

## 4. Risks

| Risk | Impact | Mitigation |
|---|---|---|
| No trust authorisation | P1 can't launch | Ship P0 in independent mode; money flags are forced off in code |
| Wrong 80G/GST treatment | Tax liability | CA sign-off (G1.3/G1.6); 80G behind a flag; puja and prasad never get 80G |
| Festival traffic spike | Downtime at the most important moment | Static CDN pages, DB-enforced capacity, queue, a load test before Magh Mela / Hanuman Jayanti |
| Proof not delivered (pujari workflow) | Trust loss, refunds | Worksheet designed for the pujari, SLA alerts, batch upload |
| Double charge or booking | Money and trust loss | Webhook-as-truth, idempotency keys, tests D8 |
| Conflicting facts (like the reference site) | Credibility | Fact registry + timing engine + tests |
| DLT/WhatsApp template delays | OTP/notifications blocked | Start registrations in Phase B; email fallback |
| Copyright on audio/photos | Takedowns | Own recordings, licences logged in `AudioTrack.licence` / `Media.credit` |

## 5. Owner actions to start now (go into `docs/owner-todo.md`)

1. Decide **official vs independent**; obtain written authorisation if official (G1.1).
2. Trust documents: legal name, registration, PAN, 12A/80G, FCRA status, bank account; open a Razorpay account under the trust.
3. Seva list from the temple: names, what is done, who, days, capacity, prices, proof method.
4. Prasad source and FSSAI; delivery or pickup only at first.
5. Approved history text and sources; office hours and phone; confirmed distances and timings.
6. DLT registration (SMS) and WhatsApp Business account with templates.
7. CA + lawyer review of the policies and receipts.
8. Brand name, domain, logo; photography and live-stream permission.

## 6. First prompt for the next session

```
Read docs/portal/01-PRD.md, 02-DESIGN.md and 03-IMPLEMENTATION-PLAN.md, plus the kit DESIGN.md
and reference/01-homepage.png. Implement Phase A only (A1–A7). Show me the list of files you will delete
before deleting them. Run the verify block, log in changes/CHANGELOG.md, then stop and summarise.
```
