# Owner TODO

## 2026-12-22 — Launch hardening (CI, keys, share image): please do

- [ ] Push the branch and open the first CI run (GitHub Actions). Send me the failures, especially Semgrep findings and Lighthouse numbers (gaps #87, #88). The Postgres race tests run there for the first time (gap #24).
- [ ] When CI is green: GitHub → Settings → Branches → protect `master`: require the `checks`, `secrets`, `sast` and `build-verify` jobs, require a pull request, no force-push.
- [ ] Turn on GitHub secret scanning + push protection and Dependabot alerts for the repository.
- [ ] Decide npm or pnpm for good (gap #4); I'll then drop the other lock file.
- [ ] Keep `AUTH_ENCRYPTION_KEY` in two places (password manager + an offline copy). Rotate it every 12 months and at once if it may have leaked (docs/runbooks/key-rotation.md).
- [ ] Ask the trust's CA how long donation records (with PANs) must be kept: the old encryption key must be kept that long after a rotation.

## 2026-12-22 — Phase I batch 3 (Form 10BE, donation figures): please do

- [ ] Run migrations `0013_phase_i_tenbe.sql` and `0014_phase_i_tenbe_guards.sql` on staging, then production, through the pipeline.
- [ ] After the trust files Form 10BD each year: record the ARN in `/admin/hisaab/10be`, download each donor's Form 10BE from the income-tax portal and attach it (an accounts or admin user).
- [ ] Try one real portal-generated 10BE PDF on staging and tell me if it is refused (gap #81).
- [ ] Get an AiSensy template approved for "your Form 10BE is ready" and set `AISENSY_CAMPAIGN_TENBE_READY`.
- [ ] Decide when to switch on the public figures: `FEATURE_TRANSPARENCY=true` (needs donations on). Have the CA look at the page text first ("online receipts only, not audited").
- [ ] Lawyer review of Privacy Notice 1.9 (10BE copies, public figures).

## 2026-12-22 — Phase I batch 2 (event sign-ups + waitlist): please do

- [ ] Decide when to switch on event sign-ups: `FEATURE_EVENTS=true` (needs official mode and a money module with all its keys, because sign-in comes from there; gap #75). Run migration `0012_phase_i_events.sql` on staging, then production, through the pipeline.
- [ ] Get four AiSensy WhatsApp templates approved (confirmed, waitlisted, promoted from the waitlist, cancelled by the temple) and set `AISENSY_CAMPAIGN_EVENT_CONFIRMED`, `…_WAITLISTED`, `…_PROMOTED`, `…_CANCELLED`.
- [ ] Lawyer review of Privacy Notice 1.8 and Terms 1.6 (event sign-up data, 90-day deletion, the sign-up terms).
- [ ] Tell the office which staff roles may manage events (now: admin, temple staff, seva manager).
- [ ] Next Phase I batch: monthly daan + Form 10BE, or the transparency dashboard (both need the CA).

## 2026-12-22 — Phase I batch 1 (PWA, planner, sankalp, Ram naam): please do

- [ ] Decide when to switch on Ram naam lekhan: `FEATURE_RAM_NAAM=true` (needs `DATABASE_URL` + `AUTH_ENCRYPTION_KEY`; official mode). Run migration `0011_phase_i.sql` on staging, then production, through the pipeline.
- [ ] Lawyer review of Privacy Notice 1.7 and Cookie Policy 1.7 (sankalps, Ram naam totals, one-day tokens, abuse-limit keys, the `rd-offline-v1` offline cache).
- [ ] Panchang: name a licensed data provider, or ask the pandit to supply tithi/festival data (nothing is built until then).
- [ ] Next Phase I batch: choose between event registration + waitlist, monthly daan + Form 10BE, and the transparency dashboard (CA input needed for the last two).
- [ ] Test "Add to home screen" and offline texts on an iPhone and an Android phone.

## 2026-12-22 — Phase H (khata, reminders, live): please do

- [ ] **Web push keys:** run `npx web-push generate-vapid-keys` once and put them in production env: `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` (secret), `VAPID_SUBJECT=mailto:<trust email>`. Keep the private key in the password manager: changing it later drops every browser subscription.
- [ ] **Live darshan:** the temple's **written permission** for the stream, the YouTube channel (or a scheduled video ID) to enter in `/admin/live`, then `FEATURE_LIVE_DARSHAN=true`.
- [ ] **Aarti reminders:** confirm the aarti times with the temple office (they drive the reminders), then `FEATURE_AARTI_REMINDERS=true` (needs a money module on + VAPID keys and/or Resend).
- [ ] **Cron:** `/api/jobs/run` every **minute** (reminders and messages depend on it).
- [ ] **Lawyer** reviews **Privacy 1.6, Terms 1.5, Cookies 1.6** (reminders, push services, YouTube, erasure wording "kept as the law requires") and the **breach runbook** `docs/runbooks/breach.md` (Board intimation, CERT-In).
- [ ] **Staging load test** before launch, with numbers from your last festival's traffic (see `docs/runbooks/peak-day.md`); send me the output.
- [ ] Fill the breach runbook's contact table in your private copy (not in git).

## 2026-12-20 — Phase G (prasad): please do

- [ ] Give the temple's **FSSAI licence/registration number** → `RAMDOOT_FSSAI_NO` (prasad stays off without it; it is printed on product pages, bills and the Shipping Policy).
- [ ] **CA decision:** `RAMDOOT_GST_MODE` = `bill_of_supply` or `tax_invoice`; if tax invoice, the trust's **GSTIN** and **state** (`RAMDOOT_GSTIN`, `RAMDOOT_GST_STATE`), the **HSN** and **GST rate** for each product and for the delivery fee (SAC), and whether a credit note is needed on cancellation (gap #49) and how mixed-state gift baskets are billed (gap #52).
- [ ] In `/admin/prasad`: upload the real **pincode list** (pincode, days) you can ship to, set the **delivery fee** (and free-above amount, if any), the **pickup counter location**, then add the real **products** (weight, ingredients, shelf life, price; a sanctum line only if true), set stock and publish.
- [ ] Choose the **courier** you ship with (it receives recipient name, phone and address; it is described generically in the Privacy Notice — tell me its name if you want it listed).
- [ ] Get six AiSensy WhatsApp templates approved → `AISENSY_CAMPAIGN_PRASAD_PLACED`, `_DISPATCHED`, `_DELIVERED`, `_READY`, `_CANCELLED`, `_REFUNDED` (params in `.env.example`).
- [ ] Lawyer reviews **Privacy 1.5, Terms 1.4, Refund 1.4, Cookies 1.5 and the new Shipping Policy 1.0** (food returns, 48-hour photo claim, gift-recipient data).
- [ ] Then set `FEATURE_PRASAD_SHOP=true` in production.

## 2026-12-20 — Phase F (donations and receipts): please do

- [ ] Give the trust's **registration number** and **PAN** (`RAMDOOT_TRUST_REG_NO`, `RAMDOOT_TRUST_PAN`): donations stay off without them.
- [ ] If the trust has a valid **80G** approval: the URN and its date (`RAMDOOT_TRUST_80G_URN`, `RAMDOOT_TRUST_80G_URN_DATE`), then `RAMDOOT_TRUST_HAS_80G=true`. Otherwise leave it false: no 80G text appears.
- [ ] A **CA** signs off the receipt wording (80G clause; say if a "no goods or services in return" line is needed on the PDF — the /daan page has it, the PDF does not) and maps the **Form 10BD** CSV columns (gap #43).
- [ ] **Razorpay dashboard:** turn **international cards off** (the code also refunds foreign-source payments). Confirm the trust has no FCRA registration, or tell me if it does (gap #41).
- [ ] Get an AiSensy WhatsApp template approved for receipts (params: name, amount, purpose, receipt no, link) → `AISENSY_CAMPAIGN_RECEIPT`.
- [ ] Lawyer reviews **Privacy 1.4, Terms 1.3, Refund 1.3, Cookies 1.4** (donations sections, PAN retention "as the Income-tax law requires").
- [ ] Confirm the amount limits (₹1 – ₹5,00,000) and quick amounts (₹101 … ₹5,100) (gap #44).
- [ ] Create the real donation purposes in `/admin/daan` (e.g. what the temple actually funds) and switch them on.
- [ ] Give the accounts staff the `accounts` role only (ledger, exports, receipt cancel).
- [ ] When all the above is done: `FEATURE_DONATIONS=true`, deploy, run a ₹1 test donation in test mode, check the receipt number, PDF, email/WhatsApp and the next day's reconciliation (gap #46).

## 2026-12-20 — Phase E (online puja booking): please do

- [ ] Confirm the temple's real list of online sevas: names, what is done, who performs it, where, days, start time, daily capacity, packages and prices. Staff then enter them at `/admin/seva` (nothing is pre-filled).
- [ ] Decide, per seva, the booking cut-off, the self-service cancel/reschedule cut-off and the refund % on cancellation (shown to devotees before they pay).
- [ ] Resend: verify the sending domain (SPF/DKIM/DMARC), then set `RESEND_API_KEY` and `RESEND_FROM`.
- [ ] AiSensy: get WhatsApp templates approved by Meta for confirmed, rescheduled, cancelled, refunded and proof-ready (params: name, seva, date, code, link); create one API campaign each and set `AISENSY_API_KEY` + `AISENSY_CAMPAIGN_*`.
- [ ] R2: add a CORS rule on the bucket allowing `PUT` and `HEAD` from your site origin (`SITE_URL`), header `content-type`.
- [ ] Lawyer review of Privacy 1.3, Terms 1.2, Refund 1.2 and Cookies 1.3.
- [ ] Give staff the roles they need (`seva_manager`, `pujari`, `accounts`, `temple_staff`) in `/admin/staff`.
- [ ] When all of the above and Phase D's keys are done: set `FEATURE_SEVA_BOOKING=true`, then book one test-mode seva yourself end to end (pay, worksheet, done, proof, WhatsApp + email).

## 2026-12-20 — Phase D (devotee sign-in, basket, payments core): please do

Nothing here goes live until a money module is switched on, and that waits for the legal gate G1 (section "Before the portal can take money" below). These steps prepare it.

- [ ] **Razorpay account under the trust** (KYC to the trust, G1.2). Turn on MFA.
  - Create **test-mode** keys first. Set `RAZORPAY_KEY_ID` (`rzp_test_…`) and `RAZORPAY_KEY_SECRET`.
  - Add a webhook at `https://<your domain>/api/webhooks/razorpay` for the events `payment.captured`, `order.paid`, `refund.processed` and `refund.failed`.
  - Set its secret as `RAZORPAY_WEBHOOK_SECRET`.
  - Switch off international cards unless the trust has FCRA (DAAN-13).
- [ ] **MSG91 + DLT** (G1.9):
  - Register the sender ID and an OTP template on DLT.
  - Create the MSG91 Flow template with a variable named `otp`.
  - For Android auto-fill, end the SMS with `@<your domain> #<the otp>`.
  - Set `MSG91_AUTH_KEY` and `MSG91_OTP_TEMPLATE_ID`. Turn on MFA.
- [ ] **Test SMS to your own phone:** with the keys set, request a code at `/tokri/checkout` and check it arrives (known-gaps #23). MSG91 says "success" even when the setup is wrong.
- [ ] **Cron:** set `CRON_SECRET` (≥ 32 random characters). Schedule `GET /api/jobs/run` every minute with `Authorization: Bearer <CRON_SECRET>`; Vercel Cron does this from `vercel.json`. Without it, refunds aren't sent and expired holds aren't released until the next run.
- [ ] **Test-mode payment** once Phase E/F/G adds a catalogue (known-gaps #27, #30). Check:
  - a UPI payment;
  - a payment you close without paying;
  - the webhook marks the checkout paid;
  - a refund arrives.
- [ ] **Lawyer review:** Privacy Notice 1.2, Cookie Policy 1.2, Refund Policy 1.1 and Terms 1.1. These add devotee data, Razorpay and MSG91 as processors, the checkout cookie and the basket storage key.
- [ ] **CA:** confirm how long paid checkout records must be kept (the statutory period). The Privacy Notice says "statutory period" until then.

## 2026-12-20 — Phase C (staff admin + database): please do

Steps 1–5 are needed before staff can use `/admin`. Until then it stays a 404 and the public site works without it.

- [ ] **Database:** create managed Postgres in an **India region** (e.g. Neon / Supabase / AWS RDS in Mumbai).
  - Turn on MFA on that account.
  - Set `DATABASE_URL` (with `sslmode=require`) on the host.
  - Set `RAMDOOT_DATABASE_PROVIDER` (e.g. "Neon, AWS Mumbai"), which the Privacy Notice names.
- [ ] **Encryption key:** generate `AUTH_ENCRYPTION_KEY` with `node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"`.
  - Set it on the host.
  - Keep a copy in your password manager. Losing it means every staff member sets up 2FA again.
- [ ] **Photos:** create a **private** Cloudflare R2 bucket, plus an API token scoped to that bucket only (Object Read & Write).
  - Set `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY` and `R2_BUCKET`.
  - Turn on MFA on Cloudflare.
- [ ] **Migrate + first admin**, from your machine pointed at production:
  - `npm run db:migrate -- --confirm=<db host>`
  - `npm run staff:create -- you@… "Your Name" admin` (it asks for a temporary password).
  - Then set `FEATURE_ADMIN=true` and redeploy.
- [ ] **First sign-in** on your phone at `/admin`: set up 2FA, change the password, then add staff from `/admin/staff`.
- [ ] **Backups:** turn on PITR (≥ 7 days) and daily snapshots, plus a weekly encrypted off-site dump (`docs/runbooks/database.md` §3).
- [ ] **Restore drill** before launch (`docs/runbooks/database.md` §4). Record it in the change log.
- [ ] **Test on a phone:** post one shringar photo and one notice. Check that `/darshan` shows them within a minute. This is Phase C's DoD; R2 couldn't be tested here.
- [ ] **Single instance:** deploy the site as one server instance until a shared cache handler exists (known-gaps #19).
- [ ] **Lawyer review** of the Privacy Notice 1.1 and Cookie Policy 1.1 (staff accounts, database and photo processors, staff cookie).

## 2026-12-20 — Phase B4–B9 (path, festivals, articles, FAQ, contact, legal): please do

- [ ] **Pandit proofread** of the Hanuman Chalisa and Hanuman ji aarti, text and both meanings (`content/path/hanuman-chalisa.ts`, `hanuman-aarti.ts`; known-gaps #12). Also approve which texts come next (Bajrang Baan, Sankatmochan Ashtak, Sundarkand, Shri Ramchandra Kripalu, Ram Raksha Stotra).
- [ ] **Festival dates** for 2027 from the temple panchang (Hanuman Jayanti, Bada Mangal, Ram Navami, Magh Mela, Deepotsav; Kumbh years). Each date turns on the festival's .ics and Event rich result.
- [ ] **Contact env values**: `RAMDOOT_ADDRESS`, `RAMDOOT_PHONE`, `RAMDOOT_EMAIL`, `RAMDOOT_MAPS_URL`, `RAMDOOT_WHATSAPP_CHANNEL_URL`, and office hours (`facts.officeHours`). Call, mail, map and WhatsApp buttons appear only once these are set.
- [ ] **Grievance Officer**: `GRIEVANCE_OFFICER_NAME`, `GRIEVANCE_OFFICER_EMAIL`, and confirm the promised times (acknowledge 48 h, resolve 30 days, in `lib/site.ts`).
- [ ] **Legal facts**: `RAMDOOT_HOSTING_PROVIDER` (provider + server country), `RAMDOOT_LOG_RETENTION`, `RAMDOOT_MAIL_RETENTION`, `RAMDOOT_TRUST_NAME`.
- [ ] **Lawyer review** of the five notices in `content/legal/index.ts` (privacy, terms, cookies, refund + shipping, grievance). Then set `LEGAL_REVIEWED=true` to remove the "draft" line. This is not legal advice.
- [ ] **Run Lighthouse** (mobile, median of 5) once Node 24 + pnpm are installed (known-gaps #4, #9).

## 2026-12-20 — Phase B pages: facts to confirm

- [ ] **Facilities** (Visitor Guide): drinking water, footwear/cloak room, parking, divyang access, toilets, first aid. For each one, tell me available / not available. They show "to be confirmed" until then.
- [ ] **Distances**: airport, Prayagraj Junction, Prayagraj Sangam station, Civil Lines bus stand, and Triveni Sangam / Akshayavat / the Fort. The design's figures (≈ 15 km, ≈ 8 km, ≈ 1–3 km) were not used because they are unverified.
- [ ] **Temple rules**: photography, offerings, belongings, footwear. The page shows general etiquette until then.
- [ ] **Seva list**: which pujas and sevas are really offered, on which days, at what fee. The Puja & Seva page shows no prices and no booking until puja booking is switched on (Plan E).
- [ ] **History**: an approved history text with sources. The About page shows a short traditional account plus a "pending" note.
- [ ] **Bhog time** (the design shows 12:00 PM) and whether there is any VIP/priority darshan. Neither is shown now.
- [ ] **Real photos** for the gallery (known-gaps #8). Every gallery image is currently a labelled AI artwork.

## 2026-12-20 — Home design: please confirm

- [ ] **Timings** taken from your design: open 5:00 AM – 10:00 PM, Mangala aarti 5:30 AM, Sandhya aarti 7:00 PM. The other website says 4:30 AM. Confirm with the temple office; the only place to change them is `content/temple/timings.ts`.
- [ ] **Pincode**: the design shows 211006, the other website 211001. The address shows only once you set `RAMDOOT_ADDRESS`.
- [ ] **Photos**: send real, permitted photos (hero ≥ 1600 px wide; temple gate, ghats, Triveni Sangam, Akshayavat, the Fort, darshan, aarti). The current images are AI crops from the mockup (known-gaps #8).
- [ ] **Logo**: the design's temple-shikhar mark as SVG or PNG (known-gaps #7).
- [ ] Booking, donation, prasad and live darshan stay hidden until their flags are `"true"` and the trust details are set (fail closed). That is why the home page has no "Book Puja" or "Donate" buttons yet.
- [ ] Your other mockups in Downloads (Darshan, Puja & Seva, Gallery, About, Visitor Guide) will be used for the Phase B pages. Tell me if any of them is outdated.

## 2026-12-20 — Phase A done: set up your machine and environment

- [ ] Install Node ≥ 23.6 (or Node 24 LTS) and pnpm 11 (`corepack enable`), then delete `package-lock.json` and `node_modules` and run `pnpm install` (known-gaps #4).
- [ ] In the deploy environment set `SITE_URL` and **`RAMDOOT_STATUS=official`**. Without it the footer shows the "independent guide" disclaimer, which is the fail-closed default.
- [ ] Fill the temple contact facts (`RAMDOOT_ADDRESS`, `RAMDOOT_EMAIL`, `RAMDOOT_PHONE`, `RAMDOOT_WHATSAPP_CHANNEL_URL`, `RAMDOOT_MAPS_URL`) and the Grievance Officer (`GRIEVANCE_OFFICER_NAME`, `GRIEVANCE_OFFICER_EMAIL`). See `.env.example`.
- [ ] Confirm the distances, office hours and map coordinates in `content/facts.ts` from the temple office (never from another website).

## 2026-12-20 — Before the portal can take money (PRD v2 §8, Plan §5)

- [x] Decide official vs independent: **official portal** (owner, 2026-12-20).
- [ ] Written authorisation from the temple trust/administration to run the official portal and collect money in its name (G1.1).
- [ ] Trust details: legal name, registration, PAN, 12A/80G, FCRA status, bank account; a Razorpay account in the trust's name.
- [ ] Real seva list: what is done, who does it, days, daily capacity, prices, proof method.
- [ ] Prasad source + FSSAI licence; delivery or temple pickup only at first.
- [ ] Approved history text + sources; office hours, phone, confirmed timings and distances.
- [ ] DLT SMS registration; WhatsApp Business templates.
- [ ] CA + lawyer review (80G, GST, refund/shipping policies, receipts).
- [ ] Brand name, domain, logo; live-stream and photography permission.

## 2026-11-24 — New site from gymyard-landing-kit (superseded)

The GymYard template was removed on 2026-12-20. Its items now live in the 2026-12-20 sections above: env facts, lawyer review, domain + `SITE_URL`. Graphics follow `docs/ramdoot-devotional-kit/…/GRAPHICS_PROMPTS.md`.
