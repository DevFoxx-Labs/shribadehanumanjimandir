# Owner TODO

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
