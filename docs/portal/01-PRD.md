# PRD: Shri Bade Hanuman Ji Mandir Portal, a one-click temple ecosystem

| | |
|---|---|
| **Version** | 2.0 · 20 Dec 2026 |
| **Status** | Draft for owner review |
| **Companion docs** | [02-DESIGN.md](02-DESIGN.md) (how it looks and behaves) · [03-IMPLEMENTATION-PLAN.md](03-IMPLEMENTATION-PLAN.md) (how and in what order we build) |
| **Builds on** | Ramdoot kit: [PRD v1.0](../ramdoot-devotional-kit/ramdoot-devotional-kit/PRD.md), [DESIGN.md](../ramdoot-devotional-kit/ramdoot-devotional-kit/DESIGN.md), [REFERENCE_PARITY.md](../ramdoot-devotional-kit/ramdoot-devotional-kit/REFERENCE_PARITY.md), visual target `reference/01-homepage.png` |
| **Brand** | Working name. The brand lives in `lib/site.ts` (currently "रामदूत"), so it can be renamed in one place. |

> **Precedence.** This PRD v2.0 overrides kit PRD v1.0 on **scope, priority and product model**. Every `PAR-*`, `GLB-*`, `HOME-*` and `PATH-*` requirement in v1.0 is still valid unless a row below changes it. For visual questions, DESIGN wins.

---

## 1. Problem

A devotee who wants to do anything for this temple has to use 4–6 different places:
- Google for the timings, which conflict between pages.
- The temple office in person for a puja, a donation or a receipt.
- A WhatsApp channel for updates.
- Instagram for darshan.
- Word of mouth for prasad.

The current reference site, shribadehanumanji.com, is an **unofficial information guide**:
- It cannot book a puja, accept a donation or send prasad.
- It shows no phone number, no office hours and no live darshan.
- It has no privacy, refund or 80G information.
- Its own facts contradict each other (darshan start 4:30 vs 5:00, Sangam station 1.5 vs 2.5 km, two different origin stories).

Devotees far from Prayagraj, such as NRIs, elderly devotees and people in other cities, have **no way to take part** except travelling.

## 2. Vision and the "one click" principle

> **Everything a devotee wants to do for Shri Bade Hanuman Ji is one tap away from any screen and done within three screens, in Hindi first, without creating an account.**

Six core jobs are the whole product:

| # | Job (devotee's words) | Module | Entry point (always visible) |
|---|---|---|---|
| 1 | "Is the temple open? When is the next aarti?" | **Darshan** (timings, live) | Today card on the home page · `समय` tab |
| 2 | "I want a puja done in my name" | **Seva** (puja booking) | `पूजा बुक करें` quick action · `सेवा` nav |
| 3 | "I want to donate" | **Daan** | Gold `दान करें` button in the header · `दान` tab |
| 4 | "Send me prasad" | **Prasad** | `प्रसाद मँगाएँ` quick action |
| 5 | "What's happening and when?" | **Utsav** (events and festivals) | Festival strip · `उत्सव` nav |
| 6 | "Tell me about the temple / help me visit" | **Parichay + Yatra** (bio, history, visit) | `परिचय` nav · "Plan your visit" |

Everything else (path library, gallery, articles, FAQ, Ram Darbar) supports these six jobs.

**Measures of "one click":**
- Every core job has a ≤ 1-tap entry from every page (header, mobile tab bar or the home hub).
- A puja booking, donation or prasad order takes ≤ 3 screens from entry to payment.
- Repeat devotees take ≤ 2 screens ("Book again" and "Donate again").
- No forced sign-up. Phone OTP happens once, at payment.

## 3. Goals, non-goals, metrics

### 3.1 Goals (first 12 months after P1 launch)
| Goal | Metric | Target |
|---|---|---|
| Trustworthy facts | Timing and fact conflicts across the site | **0** (one source of truth, test-enforced) |
| Reach | Monthly visitors; share from organic search | _[owner target]_; ≥ 60% organic |
| Utility | Sessions that reach timings, live or path | ≥ 70% |
| Seva conversion | Puja page → paid | ≥ 8% |
| Donation conversion | Donation page → paid | ≥ 10% |
| Fulfilment | Pujas with proof delivered ≤ 24 h after performing | ≥ 98% |
| Prasad | Orders dispatched ≤ 48 h | ≥ 95% |
| Speed | Mobile LCP p75 / INP p75 / CLS | < 2.0 s / < 200 ms / < 0.05 |
| Staff effort | Post a daily shringar photo + notice from a phone | < 1 min |
| Support load | Office calls about timings or receipts | −50% vs baseline |

### 3.2 Non-goals (deliberate)
- **No paid darshan, VIP queue or "fast-track" passes.** Darshan stays free and equal for everyone.
- No astrology, horoscope or **guaranteed-result claims** ("your wish will be fulfilled"). Puja pages describe what is done, not what it will cause.
- No ads, no affiliate links, no third-party trackers without consent (see §9).
- No marketplace of other temples. Single temple, single trust.
- No native app in year one. A PWA covers install, offline path texts and push.

## 4. Users

| Persona | Context | Must have |
|---|---|---|
| **Pilgrim planning a visit** | First time, mobile, searches in Hindi, often during Magh Mela or Kumbh | Today's timings, crowd advice, how to reach, rules, stay |
| **Local daily devotee** | Visits Tue/Sat, follows aarti | Live aarti, reminders, today's shringar, chalisa |
| **Remote devotee or NRI** | Can't visit; wants participation | Puja in their name with **video proof**, prasad delivery, donation receipt |
| **Elderly devotee** | Low vision, low digital literacy, WhatsApp-first | Large text, audio, simple Hindi, WhatsApp confirmations, a call-back option |
| **Family organiser** | Books for parents or children, events | Several sankalp names, "book again", a gift prasad to another address |
| **Temple office / trust staff** | On a phone, busy, mixed literacy | Update timings and notices fast, see today's puja list, upload proof |
| **Pujari** | At the sanctum, no laptop | A printed or tablet list of today's sankalps, mark each one done |
| **Accounts / trustee** | Monthly closing, audits | Donation ledger, 80G data (Form 10BD), reconciliation with the gateway, exports |

## 5. Scope by phase

| Phase | Name | Ships | Gate to start |
|---|---|---|---|
| **P0** | **Information ecosystem** | All content pages (bio, history, darshan and aarti, events, path library, visit, gallery, articles, FAQ, contact, legal), the today card and countdown, notices, bilingual hi/en, SEO, a staff CMS for timings and notices | None. Ships in **independent** or **official** mode |
| **P1** | **Seva and money** | Puja booking with proof, donations with receipts and 80G, prasad (delivery + temple pickup), **Seva Basket** (one checkout), devotee "My khata", WhatsApp/email notifications, live darshan, aarti reminders | **G1 legal gate** (§8) passed |
| **P2** | **Engagement** | Recurring daan, event registration (akhand path, bhandara volunteers), Ram naam lekhan, path sankalp sync, panchang, yatra planner, transparency dashboard, PWA offline | P1 stable for 30 days |

## 6. Functional requirements

IDs are new where marked **(new)**. Other IDs refer to kit PRD v1.0.

### 6.1 Global shell: `GLB` (v1.0 GLB-01…07 still apply)
- **GLB-10 (new) [P0] Action Hub.** The six core jobs (§2) appear the same way everywhere:
  - **Desktop:** the header nav plus a gold `दान करें` button.
  - **Mobile:** a bottom tab bar `होम · समय · लाइव · सेवा · दान`.
  - **Home:** the today card's 2×3 quick-action grid.
  - Modules that are switched off (feature flag off) **disappear**. They do not show disabled.
- **GLB-11 (new) [P1] Basket chip.** When the Seva Basket has items, a basket chip with a count appears in the header and the tab bar. The basket survives reload (localStorage) and expires after 24 h.
- **GLB-12 (new) [P0] Help everywhere.** Every page has a WhatsApp button and a "मदद चाहिए?" link to help: FAQ, office hours, phone, email, grievance officer.
- **GLB-13 (new) [P0] Official/independent mode.** `RAMDOOT_STATUS` (already in `lib/site.ts`) switches the disclaimer, the footer trust block and whether P1 modules **can** be enabled. Independent mode forces the money flags off.

### 6.2 Home: `HOME` (v1.0 HOME-01…11; visual = `reference/01-homepage.png`)
- **HOME-20 (new) [P0] Today card is the hub:**
  - open/closed status;
  - the next aarti with a countdown;
  - today's special (for example "मंगलवार: विशेष चोला दर्शन", from overrides);
  - six quick actions: लाइव दर्शन · पूजा बुक करें · दान करें · प्रसाद मँगाएँ · हनुमान चालीसा · यात्रा योजना.
- **HOME-21 (new) [P1] Personalised strip** for returning devotees (from localStorage, or the account if signed in): "आपकी पूजा: शनिवार 6:30 PM · वीडियो आने वाला है", or "फिर से बुक करें". Never shows personal data on a shared device unless the devotee is signed in.
- **HOME-22 (new) [P0] Section order** = DESIGN §4.1. Content is rendered once only; no duplicated history blocks (a fault of the reference site).

### 6.3 Temple bio and history: `PARICHAY` (replaces v1.0 ABOUT; adds to PAR-95/96)
- **PARICHAY-01 [P0] `/parichay`:** the complete bio of the temple:
  - the deity (the reclining form, size, iconography);
  - location and its link to Triveni Sangam;
  - **history as a timeline**;
  - legends, **clearly labelled "परंपरा / किंवदंती"** (legend) and kept separate from documented history;
  - spiritual significance, architecture, daily seva cycle, the sacred-flood tradition (the Ganga reaching the sanctum).
- **PARICHAY-02 [P0] Sources.** Each historical claim has an optional source field (book, archive, trust record). Claims without a source render as tradition, not fact. **One canonical version of each story.** The reference site has two conflicting origin stories; we publish one, approved by the trust.
- **PARICHAY-03 [P0, official mode] `/parichay/trust`:** the trust's legal name, registration, trustees or mahant lineage (only what the trust approves), office address and hours, 12A/80G status, and an **annual transparency note** (P2: donation utilisation by fund).
- **PARICHAY-04 [P0]** `/parichay/niyam` (rules and etiquette) and `/parichay/mahatva` (significance), from v1.0.

### 6.4 Darshan and timings: `DARSHAN` (v1.0 DARSHAN-01…05 still apply)
- **DARSHAN-10 (new) [P0] One schedule engine.** Weekly base schedule, plus weekday overrides (Tue/Sat), plus date-range overrides (Magh Mela, Kumbh, Hanuman Jayanti, eclipse closures), plus one-off closures. **Every** timing on the site (header, today card, /darshan, /aarti, the chalisa sidebar, JSON-LD `openingHoursSpecification`) reads this one source. A build-time test fails if any page hard-codes a time.
- **DARSHAN-11 (new) [P0] Crowd advisory:** a level set by staff (सामान्य / अधिक / बहुत अधिक) with a note. It shows on the today card and on /darshan.
- **DARSHAN-12 [P1] Live darshan `/live`** (v1.0 DARSHAN-03): a click-to-load stream embed, with the schedule and reminders. It needs the temple's written permission (§8).

### 6.5 Puja and seva booking: `SEVA` [P1] (adds to v1.0 SEVA-01…05)
- **SEVA-10 Catalogue `/seva`.** Each seva has:
  - its name, the deity or occasion, **exactly what is done**, **who performs it**, where and when;
  - its duration, packages (price in ₹, inclusions), allowed days (for example chola only on Tue/Sat) and a daily **capacity**;
  - a booking cut-off (for example 18:00 the previous day), proof type (video or photo), proof SLA, and whether the devotee can attend in person;
  - its cancellation rule.
- **SEVA-11 Three-screen flow:**
  1. **Choose:** package and date. Only valid dates show; full days show "भर गया".
  2. **Sankalp:** devotee name (required); up to 5 family names (optional); gotra (optional); wish/manokamna (optional); WhatsApp number (required). Then "Add to basket" or "Pay now".
  3. **Pay:** see BASKET.
- **SEVA-12 Booking states:** `pending_payment → confirmed → scheduled → performed → proof_sent → closed`, with `cancelled` and `refunded` branches. Every change is audit-logged and notifies the devotee.
- **SEVA-13 Pujari worksheet:** a printable or tablet list per day and slot of sankalp names, gotra and package. A "done" tap per item; a proof upload per batch, or per booking for premium packages.
- **SEVA-14 Proof delivery:** the video or photo is stored privately and delivered as an **expiring link** by WhatsApp and email. It is deleted 90 days after delivery (DPDP minimisation).
- **SEVA-15 Reschedule/cancel:** self-service until the cut-off. After the cut-off, through the office. Refunds go back to the original method through the gateway. The rules appear before payment.
- **SEVA-16 In-person sevas:** a booking can generate an **entry QR** for the office counter. This is **not** a darshan queue pass (non-goal §3.2).

### 6.6 Donation: `DAAN` [P1] (adds to v1.0 DAAN-01…04)
- **DAAN-10 `/daan` on one screen:**
  - **Purpose chips:** मंदिर सेवा · भंडारा · गौ-सेवा · दीप-दान · उत्सव सेवा · जीर्णोद्धार (renovation). Each purpose can be switched on or off in the CMS.
  - **Amount chips:** ₹101 · 251 · 501 · 1,100 · 2,100 · 5,100, or a custom amount.
  - Name, mobile, an optional PAN for 80G, and an optional address for 80G.
  - **Anonymous** and **"in the name of"** (dedication) options.
- **DAAN-11 80G correctness:**
  - The 80G text and the PAN field appear **only** if `RAMDOOT_TRUST_HAS_80G=true`.
  - **Puja fees and prasad are not donations.** They never get an 80G receipt and are listed separately in the basket.
- **DAAN-12 Receipt:** an instant PDF with a gap-free serial per financial year (for example `DN/2027-28/000123`), the trust's legal name, registration and PAN, and the 80G clause when applicable. Sent by email and WhatsApp, and kept in My khata.
- **DAAN-13 Foreign contributions:**
  - Without FCRA registration, accept **INR from Indian sources only**: an Indian mobile plus a declaration checkbox, and international cards disabled at the gateway.
  - With FCRA registration, payments go to the designated FCRA account through a separate gateway account.
- **DAAN-14 [P2] Monthly daan** through UPI Autopay or e-mandate, cancellable in one tap.
- **DAAN-15 Ledger:** fund-wise totals, gateway reconciliation, CSV export, Form 10BD export data, and an annual 10BE certificate per donor (data, plus a PDF in P2).

### 6.7 Prasad: `PRASAD` [P1, needs FSSAI]
- **PRASAD-10 Catalogue:**
  - besan and boondi laddoo boxes, sindoor, raksha-sutra, chameli oil, a chalisa booklet and pictures;
  - weight, ingredients, shelf life, the FSSAI licence number, and an "offered at the sanctum on <date>" statement only if it is true.
- **PRASAD-11 Two fulfilment modes:**
  - (a) **home delivery:** a pincode serviceability check and estimated delivery date, then a shipping partner and tracking;
  - (b) **temple pickup:** pay online and collect at the counter with a QR, which cuts the queue at the prasad counter.
- **PRASAD-12 Gift prasad:** ship to a different name and address, with a short message.
- **PRASAD-13 Policy:** food is not returnable. A damaged or wrong item is replaced or refunded with photo proof within 48 h. The policy is shown before payment.

### 6.8 Seva Basket and checkout: `BASKET` (new) [P1]
- **BASKET-01 One basket holds three item types:** puja bookings, prasad and donations. A devotee can book a chola, add laddoo delivery and add ₹501 bhandara daan in **one payment**.
- **BASKET-02 Checkout is one screen:**
  - phone (OTP) → email (optional, for receipts) → address only if a delivery item exists → a DPDP consent notice → pay.
  - UPI is shown first.
  - Amounts are recalculated on the server. **The client never decides the price.**
- **BASKET-03 One payment, separate documents:**
  - one gateway order;
  - a **separate donation receipt** (with 80G if applicable);
  - a **puja booking confirmation**;
  - a **prasad tax invoice or bill of supply** (GST treatment confirmed by the CA).
  - A partial failure, such as a sold-out slot after payment, triggers an automatic refund of that line only, with a message.
- **BASKET-04 Idempotency:** a double-click, a retry or a webhook replay never creates two bookings or charges twice.
- **BASKET-05 Abandoned basket:** no marketing messages unless the devotee opted in (§9).

### 6.9 Events and festivals: `UTSAV` (v1.0 UTSAV-01…03 and PAR-40/41 still apply)
- **UTSAV-10 [P0] Calendar `/utsav`:** upcoming events (festivals, weekly Tue/Sat programmes, Sundarkand, akhand path, bhandara) in list and month views. Each event has a date or recurrence, a programme schedule, timing overrides (linked to DARSHAN-10), crowd advice and a countdown.
- **UTSAV-11 [P0]** "Add to calendar" (ICS download) needs no third party.
- **UTSAV-12 [P1]** Event-linked seva: for example "Hanuman Jayanti: special chola", where the booking window and capacity come from the event.
- **UTSAV-13 [P2] Registration** for events: free sign-ups (bhandara volunteers, akhand path participants), with capacity and a waitlist.

### 6.10 Visit and yatra: `YATRA` (v1.0 YATRA-01…03 and PAR-15/16 still apply)
- **YATRA-10 [P0] `/yatra`:**
  - how to reach (one verified distance table, owned by the CMS);
  - parking, accessibility (wheelchair route, senior/divyang counter during melas), shoe stand, drinking water, washrooms;
  - nearby tirth;
  - stays (labelled "प्रायोजित" if paid);
  - mela-season advisories.
  - The map is click-to-load (§9).

### 6.11 Path library, gallery, articles, FAQ
v1.0 PATH-01…05, RAM-01…03, MEDIA-01…03 and PAR-20…61, 80, 90 still apply.
- **Change:** blog and article claims about miracles or results must be phrased as belief or tradition ("मान्यता है कि…"), following DESIGN §6 and the consumer-protection rules.
- **FAQ:** keep the FAQ page and its content. Skip the FAQPage schema (no rich result for non-government/health sites since 2023).

### 6.12 Devotee account, "My khata": `ACC` [P1]
- **ACC-10** Sign-in with a phone OTP (rate-limited, DLT-registered SMS template, with WhatsApp OTP as an alternative).
- **ACC-11** My bookings (status, proof link while valid), donations and receipts (download), prasad orders and tracking, reminders, saved sankalp names (opt-in), and saved addresses.
- **ACC-12** "Book again", "Donate again" and "Order again", each prefilled. This is what brings a repeat devotee down to 2 screens.
- **ACC-13** DPDP rights in the account: export my data, correct it, delete my account, withdraw consent, and a grievance link. Deleting an account keeps the **financial records the law requires** (receipts and invoices) in a minimal, anonymised form for the statutory period.

### 6.13 Notifications: `NOTIFY` [P1] (adds to v1.0 NOTIFY)
- **Transactional** messages need no marketing consent: booking confirmation, the puja performed with proof, receipts, prasad shipped or delivered, refunds.
- **Optional** messages need explicit opt-in per channel: aarti reminders, festival alerts, the daily shringar.
- Channels: WhatsApp (BSP, approved templates), email and web push. SMS is used only for OTP.
- Quiet hours: 21:30–06:00 IST, except an explicitly chosen Mangala aarti reminder.

### 6.14 Staff and admin: `ADM` (adds to v1.0 ADM-01…04)
- **ADM-10 Roles:**
  - Admin;
  - Content editor;
  - Temple staff (timings, notices, crowd level, shringar photo, live);
  - Seva manager (bookings, worksheet, proof);
  - Prasad manager (orders, dispatch);
  - Accounts (donations, receipts, refunds, exports; read-only for bookings);
  - Pujari (worksheet only).
  - Least privilege: every action is permission-checked on the server.
- **ADM-11 Mobile-first staff screens** for the five daily tasks: post the shringar photo, post a notice, change the crowd level, open today's worksheet, upload proof.
- **ADM-12 Security:**
  - 2FA (TOTP or a passkey) is mandatory for every staff account.
  - The session times out after 30 min idle.
  - An append-only audit log records who, what, when, before and after.
  - Money actions (refund, receipt cancellation) need an Accounts role plus a reason.
- **ADM-13 Daily operations dashboard:** today's bookings by slot, capacity left, proofs pending (SLA breach in red), prasad to dispatch, donations today, refunds pending.

### 6.15 SEO and analytics: `SEO` (adds to v1.0 SEO-01…03)
- Structured data: `HinduTemple` (PlaceOfWorship) with geo and `openingHoursSpecification` from DARSHAN-10; `Event` for festivals; `Article`; `BreadcrumbList`. No FAQPage.
- Analytics: privacy-first, cookieless and self-hosted, or none at launch (§9). Event names follow v1.0 SEO-03, plus `basket_add`, `checkout_start`, `checkout_paid`.

## 7. Non-functional requirements

| Area | Requirement |
|---|---|
| **Performance** | Lighthouse mobile ≥ 90 on every public page. LCP p75 < 2.0 s on 4G, INP < 200 ms, CLS < 0.05. The JS budget is ≤ 120 KB gz on content pages; checkout may be larger. The hero is one `fetchPriority="high"` image; everything else is lazy. Fonts are self-hosted and subset (Devanagari + Latin). |
| **Peak load** | Hanuman Jayanti and Magh/Kumbh Mela bring **20–50×** normal traffic. Content pages are static on the CDN. Booking capacity is enforced in the database (row lock / atomic decrement). The gateway handles payment spikes, and webhooks are queued. |
| **Availability** | 99.9% for public pages; 99.5% for checkout. Timings and live darshan must stay up during festivals. A status banner can be raised from the CMS. |
| **Security** | OWASP ASVS L2 for checkout, account and admin: CSP with nonces, HSTS, strict cookies (`HttpOnly; Secure; SameSite=Lax`), CSRF on mutations, server-side validation (zod) on every input, rate limits on OTP, checkout and forms. Payment webhooks have signatures verified and are idempotent. No card data touches us. Secrets live only in server env. Dependencies are audited in CI. |
| **Database safety** | Every schema change is a forward migration in git. No destructive migration without a backup plus owner sign-off. Point-in-time recovery is on. Production data is never used in dev. Money rows (payments, receipts) are **never deleted**; corrections are reversing entries. |
| **Accessibility** | WCAG 2.2 AA. A text size control (3 steps) is saved per device. Tap targets ≥ 48 px. Open/closed status is not shown by colour alone. Every form works with a screen reader. Audio is available for the main paths. |
| **i18n** | Hindi is the default at `/`, English at `/en/…`, with `hreflang` (`hi-IN`, `en-IN`, x-default). Every content item has both fields; a missing translation falls back to Hindi with a visible note. Numbers use the Indian format (₹ 2,100 · 1,08,432). |
| **Respect** | Deity imagery follows kit DESIGN §5. No ads. No deity images in error states. |
| **Observability** | Error tracking (Sentry, PII scrubbed), uptime checks on `/`, `/darshan`, the checkout API and webhooks, and a payment-mismatch alert. |

## 8. Legal and compliance gates

**G1 must pass before any P1 money flag is switched on in production.** Each item is an owner task in `docs/owner-todo.md`.

| # | Requirement | Why |
|---|---|---|
| G1.1 | **Written authorisation** from the temple trust/administration to run the official portal and collect money in its name (or run under your own registered trust in your own name) | Representation; the reference site's disclaimer shows the risk |
| G1.2 | Payments settle **only** into the trust's bank account; the gateway KYC is in the trust's name | Charitable-trust law; 80G |
| G1.3 | 12A/80G registration numbers verified (if 80G is claimed); Form 10BD/10BE process agreed with the CA | Income Tax Act |
| G1.4 | FCRA status decided: no FCRA → Indian-source INR only (DAAN-13) | FCRA 2010 |
| G1.5 | **FSSAI** licence or registration for prasad sale/shipping; label requirements met | FSS Act 2006 |
| G1.6 | GST treatment of prasad, puja fees and shipping confirmed by the CA | GST |
| G1.7 | Privacy Policy, Terms, **Refund & Cancellation Policy**, Shipping Policy, Grievance Officer (name, email, response within the statutory time) published in hi + en | DPDP Act 2023 and Rules 2025; Consumer Protection (E-Commerce) Rules 2020 |
| G1.8 | Live stream and photography permission (written), respecting sanctum rules | Temple rules, consent |
| G1.9 | DLT registration for SMS OTP sender and templates; WhatsApp Business templates approved | TRAI; Meta |
| G1.10 | Audio rights: own recordings or licences | Copyright Act |

*A lawyer and a CA must confirm G1 before launch. This PRD is not legal advice.*

## 9. Privacy and data protection (DPDP)

- **Notice and consent:** every form that collects personal data shows a short bilingual notice (what is collected, why, how long it is kept, your rights, a grievance contact) and links to the Privacy Policy. Consent for marketing is a **separate, unticked** checkbox.
- **Minimisation:**
  - Gotra, family names and wish are optional.
  - PAN is only collected for 80G.
  - An address is only collected for delivery or 80G.
  - Date of birth and religion are never asked for.
- **Third parties' data:** sankalp names of family members are used only to perform the puja. They are not used for marketing and are purged 90 days after proof is delivered, unless the devotee saved them to their account.
- **Children:** sankalp names may include minors (supplied by a parent). We store no other data about them and never profile them.
- **Retention:**

  | Data | Kept for |
  |---|---|
  | Proof media | 90 days after delivery |
  | Abandoned baskets | 24 h |
  | OTP logs | 30 days |
  | Financial records | The statutory period (CA to confirm, typically 8 years) |
  | Audit logs | 3 years |

- **Processors:** the gateway, WhatsApp BSP, email, SMS, hosting, database, storage and error tracking, each with a DPA, listed in the Privacy Policy. Storage in India where available.
- **Breach:** an incident runbook covering notice to the Data Protection Board and to affected devotees as the Rules require.
- **Cookies:**
  - Public pages set **none**, as today.
  - Checkout and account use **strictly necessary** session cookies only, documented in the Cookie Policy.
  - Any analytics or tracker needs a consent banner with equal Accept/Reject prominence **before** it ships (existing project rule).
- **Third-party scripts:** allowed **only** on the routes that need them (the gateway checkout script on `/tokri/checkout`, the stream player on `/live` after a click). `scripts/verify.mjs` keeps failing on any third-party script elsewhere.

## 10. Data model (logical)

Extends kit DIAGRAMS §ER.

| Group | Entities |
|---|---|
| Content | Page, Section, HistoryEvent(timeline), Legend, Source, Article, Author, FAQ, GalleryAlbum/Media(credit, is_art), PathText→Verse, AudioTrack(licence), Stay, Place |
| Timings | Schedule(weekly), ScheduleOverride(weekday/date-range/closure), AartiSlot(bhog), CrowdLevel, Notice(priority, expiry) |
| Events | Event(recurrence, programme[], override_ref), EventRegistration [P2] |
| Seva | SevaService, Package(price, inclusions), Availability(date, capacity, booked), Booking(status, sankalp{}, proof_media, slot), WorksheetEntry |
| Prasad | Product(FSSAI fields, stock), Order, Shipment, PickupCode |
| Money | Basket(transient), Checkout, Payment(gateway ids, status), Refund, DonationReceipt(serial, fy, 80G flag), Invoice |
| People | Devotee(phone, email, consents[]), SavedName, Address, Subscription(channel, topic), StaffUser(role, 2FA) |
| System | SiteSettings, FeatureFlag, AuditLog(append-only), Consent log |

## 11. Key flows (acceptance-level)

1. **Search → timings:** Google "bade hanuman ji darshan time" → `/darshan` shows the open/closed status, the next aarti countdown, the crowd level and overrides → "Plan your visit" → map.
2. **Remote chola + prasad + daan in one payment:** home → `पूजा बुक करें` → chola "विशेष" → Saturday → sankalp → add to basket → `प्रसाद` laddoo (delivery) → `दान` ₹501 bhandara → checkout (OTP, address, consent) → UPI → three documents on WhatsApp/email → Saturday: the pujari marks it done → proof video link on WhatsApp the same day.
3. **Repeat devotee:** WhatsApp "पूजा संपन्न" message → link → My khata → "फिर से बुक करें" → next Tuesday → pay. **2 screens.**
4. **Staff morning:** phone → admin → "आज का श्रृंगार" photo → post (< 1 min) → it appears on the home page and the WhatsApp channel.
5. **Festival override:** staff add "Hanuman Jayanti 24-hour darshan" for one date → every timing surface updates → the event page shows it → JSON-LD hours update.

## 12. Launch acceptance (P0, then P1)

**P0**
- [ ] Every P0 page exists in hi + en; the toggle keeps the same page; hreflang is valid.
- [ ] One timing source; tests cover a normal day, Tue/Sat, a date-range override, a closure and midnight rollover (IST).
- [ ] No conflicting facts: a single fact registry (distances, address, timings) is test-checked.
- [ ] Lighthouse mobile ≥ 90 on home, darshan, chalisa and parichay; no overflow at 360 px.
- [ ] Legal pages are live; the official/independent disclaimer is correct; `pnpm verify` passes.

**P1**
- [ ] G1 is fully signed off.
- [ ] In gateway test mode: booking, donation, prasad and a mixed basket each succeed. Duplicate webhooks don't double-book. Sold-out-after-pay refunds that line.
- [ ] Receipts: gap-free serials per FY; 80G text only when the flag is on; never on puja or prasad.
- [ ] Proof flow: worksheet → done → upload → WhatsApp link → expiry → purge job.
- [ ] Staff 2FA is enforced and the audit log covers every admin mutation.
- [ ] DPDP: notice on every form, export/delete works, the retention jobs run.

## 13. Open questions for the owner

1. **Official or independent?** Do you have, or can you get, written authorisation from the Shri Bade Hanuman Ji Mandir trust or administration? This decides whether P1 (puja, daan, prasad) can exist at all.
2. Which **registered entity** receives the money (legal name, registration, PAN, 12A/80G, FCRA)?
3. Which sevas the temple actually performs, with real prices, days, daily capacity, and who performs them and records the proof.
4. Is prasad made at the temple or by a vendor? FSSAI holder? Do we deliver or only offer pickup at first?
5. The canonical history: which version and which sources does the trust approve?
6. The final brand name, domain and logo.
7. Live stream: permission, camera operator, platform.
8. Languages beyond Hindi and English?
