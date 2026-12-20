# PRD — "रामदूत" (placeholder name): Shri Hanuman ji & Ram Darbar devotional portal

| | |
|---|---|
| **Product** | Bilingual (Hindi-first + English) devotional website + PWA: darshan & aarti info, live darshan, path/stotra library with audio, seva/puja booking, prasad, donations, festivals, yatra guide, articles |
| **Document** | PRD v1.0 · 24 Nov 2026 |
| **Companion docs** | `DESIGN.md` · `FEATURE_LIST.md` · `REFERENCE_PARITY.md` · `DIAGRAMS.md` · `BRAND_GUIDE.md` · `GRAPHICS_PROMPTS.md` (Hanuman ji & Ram Darbar art + cut-outs) · `reference/` |
| **Owner** | _[Your name / Trust name]_ |

> **For Claude Code:** this PRD says **what** to build and in which order; `DESIGN.md` says **how it looks**. Visual questions → DESIGN.md wins; behaviour/scope/data → PRD wins. Build milestone by milestone (§12). Use the requirement IDs in commits and tests.
>
> **Brand name:** "रामदूत / Ramdoot" is a placeholder. Keep it in `lib/site.ts` (name, tagline, logo, contact, trust details) so it can be renamed in one place.

---

## 0. Reference analysis: shribadehanumanji.com (Nov 2026)

**What it is:** an **unofficial devotee-guide portal** for Shri Bade Hanuman Mandir (Lete Hue Hanuman Ji / Bandhwa Hanuman), near Triveni Sangam, Prayagraj. The site itself states it is not the temple administration's official website.

**Structure seen:**
- **Top banner:** a welcome message; darshan is open daily, with advice to check aarti times.
- **Header:** a logo (ॐ), Home, परिचय, दर्शन, लेख, सेवाएँ, संपर्क, an EN/हिन्दी toggle and a "दर्शन समय" button.
- **Hero:** a darshan photo carousel. Below it, a "ताज़ा आलेख" news ticker.
- **Stats band:** प्राचीन, 20+ फ़ीट idol, 4 पहर aarti, 365 days darshan.
- **Mantra strip:** "ॐ हनुमते नमः".
- **Homepage content:** an intro and history, a Sanatan pilgrimage guide, spiritual significance, and a "why visit" section.
- **Timings:**
  - Darshan in 4 slots (morning, afternoon, evening, night).
  - Aarti: Mangal, mid-morning, Sandhya and night.
  - Some times are inconsistent (4:30 vs 5:00 AM).
- **Temple services cards:** darshan timings, donations (info at the temple office only), Bhakt Niwas/stay, and live aarti updates ("coming soon").
- **Regular programmes:** Tuesday/Saturday darshan, Sandhya aarti, the Magh Mela season and Hanuman Jayanti.
- **Seva & offerings info:** sindoor, flowers, laddoo, chalisa path and nishan.
- **Festivals:** Hanuman Jayanti, Magh Mela and Kumbh.
- **Visit information:**
  - Temple rules: dress, shoes, no photography in the sanctum, queue.
  - How to reach: railway stations, airport, Civil Lines.
  - Nearby places: Sangam, the fort, Alopi Devi and Patalpuri.
  - Pilgrim tips: best time, offerings, Sangam bathing.
- **Media and articles:**
  - A gallery.
  - A blog with authors, dates and read time: history, Prayagraj sightseeing, Varanasi/Ayodhya day trips, Neem Karoli Baba, the Magh Mela 2027 guide, Chhath and Kartik Purnima.
  - FAQs: best time, dress code, photography.
- **Location:** address, a Google Maps embed and an Apple Maps link.
- **Footer:** a WhatsApp channel, quick links, contact email and a disclaimer.
- **Pages:** /about, /darshan, /aarti, /hanuman-chalisa, /gallery, /festivals, /blog, /services(#stay), /faqs, /contact.
- **Not available:** puja booking, online donation, prasad ordering, live stream or payments.

**Our product = all of the above + what devotees actually want:**
- Live darshan/aarti streaming.
- Online seva/puja booking (chola, Sundarkand, sankalp) with video proof.
- Prasad delivery and online donations with receipts and 80G.
- A full path/stotra library with audio, meaning, a counter and an 11-path sankalp.
- A Ram Darbar section and a digital "Ram naam lekhan".
- Aarti reminders (WhatsApp/push), a panchang/festival calendar, a yatra planner with stays, devotee accounts with booking history, and an admin to keep timings and content correct.

**Visual direction:** devotional warm palette (cream, sindoor orange, maroon, gold), Devanagari serif headings, and respectful imagery of **Shri Hanuman ji and Shri Ram Darbar (Shri Ram, Mata Sita, Lakshman ji, Hanuman ji)** only.

---

## 1. Important decisions & compliance (read before building)

1. **Official vs independent.**
   - **If the portal is about a specific real temple**, either (a) get written authorisation from the temple administration/trust and present it as official, or (b) keep it clearly **independent/unofficial** (like the reference) and **do not collect donations or sell temple services in the temple's name**.
   - Booking, donation and prasad modules (SEVA, DAAN, PRASAD) are only enabled if you are the temple trust, are authorised by it, or offer services from **your own registered trust/organisation** under your own name.
2. **Donations:** collect them only into the bank account of a registered trust or society. Show its legal name, registration number, PAN, and 80G/12A details only if valid. No foreign donations without FCRA registration. Issue receipts for every donation.
3. **Prasad (food):** selling or shipping food needs an **FSSAI** registration/licence. Show it in the footer and on the product pages, along with shelf-life and ingredients.
4. **Online puja/seva:** describe exactly what is done, by whom and when. Provide the promised video/photo proof, a clear cancellation/refund policy, and no exaggerated claims of guaranteed results (consumer protection law).
5. **Live streaming & photos:** needs the temple's permission. Respect "no photography in the sanctum" rules.
6. **Sacred texts:** Hanuman Chalisa, Bajrang Baan, Sundarkand, Ram Raksha Stotra and similar are ancient public-domain texts, so the text can be published. **Audio recordings and modern bhajans are copyrighted**: record your own or license them.
7. **Deity imagery:** use real darshan photos (with permission) or commissioned/AI-generated **respectful** art labelled as art. See GRAPHICS_PROMPTS.md for iconography and do's and don'ts.
8. **Privacy:** DPDP Act 2023 for devotee data (names, gotra, phone, addresses), with consent and deletion on request.

*Get a CA/lawyer to confirm trust, 80G, FCRA, FSSAI and GST obligations before enabling payments.*

## 2. Goals & metrics (first 12 months)
| Goal | Metric | Target |
|---|---|---|
| Reach | Monthly visitors | _[target]_; 60% from Google search |
| Utility | Users who view timings / aarti / chalisa pages | ≥ 70% of sessions |
| Engagement | Path/audio plays per week; WhatsApp channel joins | _[target]_ |
| Trust | Bookings completed with proof delivered within 24 h | ≥ 98% |
| Seva conversion | Booking page → paid | ≥ 8% |
| Donations | Donation page → paid | ≥ 10% |
| Speed | Mobile LCP p75 | < 2.0 s on 4G |
| Accuracy | Timings updated within 1 h of any change | 100% |

## 3. Users
- **Pilgrim planning a visit** (often first-time, on mobile, searching in Hindi): needs timings, how to reach, rules, crowd tips and stay options.
- **Daily devotee (local or remote):** morning shringar darshan, live aarti, reading the chalisa with audio, reminders.
- **Devotee abroad / far away:** live darshan, online chola/sankalp, prasad by post, donations.
- **Elderly devotees:** large text, simple Hindi, audio-first, WhatsApp updates.
- **Admin / temple staff / trust volunteers:** update timings, notices, festival info, the live stream, bookings, proof videos, donations and receipts.

## 4. Scope by phase
| Phase | Includes |
|---|---|
| **P0 — Launch** | All reference content pages (home, about/history, darshan & aarti timings, chalisa, festivals, services/stay, gallery, blog, FAQ, contact, location), bilingual hi/en, path library (text + meaning), WhatsApp channel, SEO, CMS/admin, notices ticker, legal pages |
| **P1 — Seva & money** (only per §1) | Seva/puja booking with proof videos, donations with receipts/80G, prasad shop, live darshan (YouTube/other stream embed), audio player, aarti reminders (WhatsApp + push), devotee accounts |
| **P2 — Engagement** | Ram naam lekhan, 11/21/108-path sankalp tracker, panchang & tithi, festival countdowns, yatra planner (itineraries, stays), audio downloads/offline (PWA), quiz/kids corner, community bhandara sign-ups, native app (optional) |

---

## 5. Functional requirements

### 5.1 Global — `GLB`
- **GLB-01 [P0]** Top strip (maroon): CMS message + today's date and time (IST, Hindi). Optionally the tithi [P2].
- **GLB-02 [P0]** Header: logo + name + tagline; nav **होम · परिचय ▾ (इतिहास, महत्व, मंदिर नियम) · दर्शन व आरती ▾ (समय, लाइव दर्शन, आज का श्रृंगार) · पाठ व भजन ▾ (चालीसा, बजरंग बाण, सुंदरकांड, आरती, राम स्तुति…) · सेवा व पूजा · उत्सव · लेख · संपर्क**. On the right: the EN/हिन्दी toggle and a gold **दान करें** button (P1). Mobile: hamburger + search + a bottom tab bar (होम, समय, लाइव, पाठ, दान).
- **GLB-03 [P0]** "ताज़ा सूचना" ticker (saffron) from CMS notices, with priority and expiry.
- **GLB-04 [P0]** Floating WhatsApp button (join the channel / chat).
- **GLB-05 [P0]** Bilingual: Hindi default (`/`), English at `/en/...`. Every content item has hi + en fields; `hreflang`; the toggle keeps the same page.
- **GLB-06 [P0]** Footer: about line, quick links (दर्शन, पाठ, सेवा), contact (address, email, phone), WhatsApp, a disclaimer (official/independent per §1), trust registration & FSSAI numbers (when applicable), legal links.
- **GLB-07 [P0]** Accessibility for elderly users: a font-size control (A−/A+) saved per device, high-contrast reading mode, and large tap targets.

### 5.2 Homepage — `HOME` (see `reference/01-homepage.png`)
- **HOME-01** Hero: a darshan carousel (real photos/art) with an H1 overlay + a right-side **"आज के दर्शन" card**: open/closed status computed from today's schedule, the next aarti with a live countdown, quick actions (लाइव दर्शन, पूजा बुक करें, हनुमान चालीसा, प्रसाद) and a "पूरा दर्शन व आरती समय" button.
- **HOME-02** Notices ticker (GLB-03).
- **HOME-03** Stats band (CMS-editable) and a mantra strip.
- **HOME-04** Darshan & aarti timing cards, highlighting the current slot ("अभी"), a note on festival changes, and "आरती रिमाइंडर WhatsApp पर" (P1).
- **HOME-05** Seva cards (chola & sindoor, Sundarkand path, prasad, donation & bhandara) with "from ₹" prices (P1; in P0 show the info cards like the reference: timings, donation info, bhakt niwas, live updates).
- **HOME-06** **Shri Ram Darbar section:** art, an intro, a doha, links (Ram stuti, Ram Raksha Stotra, Ram katha, Ram Navami) and a Ram naam lekhan counter (P2).
- **HOME-07** Path & bhajan audio cards (5) with inline play.
- **HOME-08** Festival calendar cards (next 4) with a link to /utsav.
- **HOME-09** Plan your visit: a map (embed + Google/Apple Maps links), how to reach (distances), temple rules chips, nearby places.
- **HOME-10** Gallery (bento), latest articles (3), FAQ (4), and a WhatsApp CTA band.
- **HOME-11** History / spiritual significance / why visit (content blocks from the CMS, like the reference).

### 5.3 About & significance — `ABOUT` [P0]
`/parichay` (history), `/mahatva` (spiritual significance, symbolism), `/niyam` (rules & etiquette), `/kyon-aayein` (why visit). Rich text with images, a table of contents and reading time. FAQ schema where relevant.

### 5.4 Darshan & aarti — `DARSHAN`
- **DARSHAN-01 [P0]** `/darshan` and `/aarti`: weekly schedule tables (day-wise overrides for Tuesday/Saturday), festival/special-day overrides (date ranges, e.g. Magh Mela), a "today" view with a current/next highlight and countdown, and a notes field. **One source of truth** in the CMS. No conflicting times anywhere on the site.
- **DARSHAN-02 [P0]** "आज का श्रृंगार" (today's shringar) photo posted daily by admin, with a date stamp; archive by date [P1].
- **DARSHAN-03 [P1]** **Live darshan** `/live`: an embedded stream (YouTube Live / other provider) with a LIVE badge, viewer count (from the provider), the schedule, and "notify me" for the next aarti. A fallback when offline: the last recorded aarti plus the next live time.
- **DARSHAN-04 [P1]** **Aarti reminders:** subscribe per aarti (Mangala, Sandhya…), by WhatsApp (via a BSP with opt-in templates) or web push, sent 15 minutes before.
- **DARSHAN-05 [P0]** Crowd tips: best times, Tuesday/Saturday notes, festival advisories.

### 5.5 Path & bhajan library — `PATH` (see `reference/02-hanuman-chalisa-page.png`)
- **PATH-01 [P0]** Text library: Hanuman Chalisa, Bajrang Baan, Hanuman Ashtak (Sankatmochan), Hanuman ji ki Aarti, Sundarkand (chapter-wise), Shri Ram Stuti (Shri Ramchandra Kripalu), Ram Raksha Stotra, Hanuman Bahuk [P2], and Ram naam mahima. Each is a page: `/path/hanuman-chalisa`.
- **PATH-02 [P0]** Verse-by-verse layout: type (doha/chaupai), number, the text in a large Devanagari serif, Hindi meaning, English meaning (toggle), and a "only text" mode. Font size, a dark/night reading mode, share a verse (image card), copy, and a PDF download.
- **PATH-03 [P1]** Audio player: synced verse highlighting ("अभी चल रही है"), repeat (1/11/21/108), speed, a sleep timer, and background play (PWA media session). **Only owned/licensed recordings.**
- **PATH-04 [P1]** Path sankalp counter (e.g. 3/11) with a mala visual. Stored on the device; synced to the account if logged in [P2].
- **PATH-05 [P0]** Each path page has structured data (Article/CreativeWork) and is SEO-optimised for "hanuman chalisa lyrics in hindi with meaning" type queries.

### 5.6 Shri Ram Darbar — `RAM`
- **RAM-01 [P0]** `/ram-darbar`: the significance of Ram Darbar (Shri Ram, Mata Sita, Lakshman ji, Hanuman ji), iconography explained, key prasangs, and links to stutis.
- **RAM-02 [P2]** **Ram naam lekhan:** the user types/taps "राम" to fill a digital page (108 per page). Shows a personal total and a site-wide total (aggregated, rate-limited, bot-protected). Certificate image at milestones (1,008 / 11,000).
- **RAM-03 [P1]** Ram Navami, Vivah Panchami and Diwali content hubs.

### 5.7 Seva & puja booking — `SEVA` [P1, only per §1] (see `reference/03-seva-booking-page.png`)
- **SEVA-01** Catalogue: chola & sindoor arpan (Tue/Sat), Sundarkand path (at the temple or at home), Hanuman Chalisa 11/108 path, sankalp puja, deep daan, bhandara seva. Each with packages (e.g. ₹1,100 / ₹2,100 / ₹5,100), what's included, when it's performed, and proof (video/photo).
- **SEVA-02** Booking flow: package → date (only allowed weekdays/slots; cut-off times; capacity per day) → sankalp details (name, gotra optional, family names up to 5, WhatsApp number, manokamna optional) → add-ons (prasad delivery, extra path, gau seva) → payment → confirmation (WhatsApp + email + receipt).
- **SEVA-03** Admin: daily booking sheet for the pujari (printable list of names and sankalps), status updates (scheduled → performed → proof uploaded), and a proof video/photo upload that triggers a WhatsApp message to the devotee.
- **SEVA-04** Cancellation/reschedule rules, refunds via the gateway, and an audit trail.
- **SEVA-05** "Home puja" bookings collect an address and preferred time, and a coordinator call is scheduled.

### 5.8 Prasad shop — `PRASAD` [P1, FSSAI required]
- **PRASAD-01** Products: besan/boondi laddoo boxes, sindoor, raksha-sutra, chameli oil, framed Ram Darbar/Hanuman ji pictures, Hanuman Chalisa booklet. Weight, ingredients, shelf life, FSSAI number, and delivery estimate by pincode.
- **PRASAD-02** Cart & checkout (UPI first), shipping via Shiprocket/India Post, tracking, and no returns on food (state it clearly).

### 5.9 Donations — `DAAN` [P1, registered trust only]
- **DAAN-01** `/daan`: purposes (bhandara, gau seva, mandir seva, deep daan, festival seva), preset amounts (₹101, ₹501, ₹1,100, ₹2,100, ₹5,100, custom), one-time or **monthly** (UPI Autopay/e-mandate) [P1].
- **DAAN-02** Donor details: name, mobile, email, PAN (for 80G), address (for 80G), anonymous option, dedicate in someone's name.
- **DAAN-03** Instant receipt PDF with a serial number, trust details, and the 80G section text when applicable. Annual statement. WhatsApp thank-you.
- **DAAN-04** Admin: donations ledger, export for accounts, 80G reporting data (Form 10BD inputs), and fund-wise totals.

### 5.10 Festivals & panchang — `UTSAV`
- **UTSAV-01 [P0]** `/utsav`: Hanuman Jayanti, Ram Navami, Diwali, Magh Mela, Kumbh, Kartik Purnima, Tuesdays/Saturdays, and more, each with a date, significance, temple programme, crowd/timing changes and a countdown.
- **UTSAV-02 [P2]** Daily panchang (tithi, nakshatra, sunrise/sunset) from a reliable panchang API or a licensed dataset, for the temple's location.
- **UTSAV-03 [P1]** Add to calendar (ICS) and reminders.

### 5.11 Yatra guide & stay — `YATRA`
- **YATRA-01 [P0]** How to reach (train, air, bus, local transport, with distances), parking, accessibility (wheelchair access, elderly tips), nearby temples/places with a map, and day-trip guides (from Varanasi, Ayodhya, etc. as blog content).
- **YATRA-02 [P0]** Bhakt Niwas / stay listings: dharamshalas, hotels (name, distance, price range, phone, map). Paid/sponsored listings must be labelled.
- **YATRA-03 [P2]** Itinerary planner (1-day/2-day) and a "Sangam snan + darshan" guide during Mela seasons.

### 5.12 Gallery, articles & FAQ — `MEDIA`
- **MEDIA-01 [P0]** Gallery with albums (shringar, festivals, temple, Ram Darbar art), a lightbox and captions (with credit). Videos [P1].
- **MEDIA-02 [P0]** Blog/articles `/lekh`: categories (इतिहास, कथा, यात्रा गाइड, उत्सव, संत), author pages, date, read time, related posts, and share. Hindi-first SEO.
- **MEDIA-03 [P0]** FAQ page with FAQPage schema.

### 5.13 Devotee account — `ACC` [P1]
Phone OTP login; my bookings (status, proof videos), donations & receipts (download), orders, reminders & subscriptions, path counters & Ram naam totals [P2], and saved addresses. Account deletion.

### 5.14 Notifications — `NOTIFY` [P1]
WhatsApp (BSP, approved templates, opt-in): aarti reminders, booking confirmations and proof, donation receipts, festival alerts. Web push (PWA). Email for receipts. A **daily morning "आज का श्रृंगार दर्शन" broadcast** to the WhatsApp channel (manual or scheduled).

### 5.15 Admin / CMS — `ADM`
- **ADM-01 [P0]** Headless CMS (Payload/Sanity/Strapi), bilingual fields: pages, timings (weekly + overrides), notices, festivals, path texts (verses with meanings), gallery, blog, FAQ, stays, site settings (name, logo, contact, disclaimer, trust/FSSAI info).
- **ADM-02 [P0]** Roles: Admin, Editor (content), Temple staff (timings, notices, shringar photo, live), Seva manager (bookings/proof), Accounts (donations/receipts). Audit log.
- **ADM-03 [P0]** Mobile-friendly admin for staff to post the daily shringar photo and notices from a phone in under 1 minute.
- **ADM-04 [P1]** Bookings dashboard, donations ledger, prasad orders, exports (CSV/Excel), and refunds.

### 5.16 SEO & analytics — `SEO`
- **SEO-01 [P0]** Hindi + English SEO: titles/descriptions, `hreflang`, structured data (HinduTemple/PlaceOfWorship + Place with geo, Event for festivals, FAQPage, Article, BreadcrumbList), sitemaps, OG images (designed templates), and fast pages.
- **SEO-02 [P0]** Local SEO: consistent name/address/phone; Google Business Profile link (only the temple/your org may claim it).
- **SEO-03 [P0]** Analytics: GA4/Plausible events: timings_view, live_play, path_open, audio_play, reminder_subscribe, booking_start/paid, donation_start/paid, whatsapp_join.

### 5.17 Reference parity — `PAR` (verified page-by-page, see `REFERENCE_PARITY.md`, screens 06–08)
All of these are **P0** unless marked otherwise. They make the product a complete like-for-like rebuild of every visible page, section and widget of the reference, with our own words and images.

**Global**
- **PAR-01** Header extras: a location label next to the strip, a "दर्शन समय" pill button (→ /darshan) beside the language toggle, and the invocation "॥ श्री हनुमते नमः ॥" above the H1 on every page hero.
- **PAR-02** WhatsApp channel block reused on every page: an inline card in the content, the footer block and a floating button. Footer = brand block, **10 quick links** (इतिहास व विरासत, दर्शन समय, आरती संग्रह व विधि, श्री हनुमान चालीसा, फोटो व वीडियो, त्योहार, धार्मिक लेख, मंदिर सेवाएँ, अक्सर पूछे जाने वाले प्रश्न, स्थान व संपर्क), location (address, mailto, Maps), disclaimer, © line, closing "॥ जय श्री राम · जय बजरंगबली ॥".
- **PAR-03** Per-page meta: title pattern "<Page> | <Brand>", description, keywords, canonical, robots index/follow, theme-color `#f5efe6`-like cream, OG 1200×630 + Twitter large card, `hi_IN` + alternate `en_IN`, Search Console verification.

**Homepage** (screen 07)
- **PAR-10** CMS blocks: इतिहास (with "पूरा इतिहास पढ़ें"), सनातन तीर्थ मार्गदर्शन, आध्यात्मिक महत्व (with address, email, map link), a second hero with tagline, भक्तों का स्वागत, "यह मंदिर क्यों विशेष है" (4 icon cards). Render each once (no duplicate blocks).
- **PAR-11** "महत्वपूर्ण सूचनाएँ": up to 3 bullet notices from the CMS.
- **PAR-12** "आगामी व नियमित कार्यक्रम" (4 cards: weekly Tue/Sat, evening aarti, mela season, Hanuman Jayanti) and the **मंगलवार / शनिवार** pair (significance, offerings, crowd advice, link to the blog guide). Reused on /darshan and /services.
- **PAR-13** "सेवा व समर्पण" (4: sindoor & flowers, laddoo prasad, Chalisa path → /hanuman-chalisa, nishan/flag offering).
- **PAR-14** "मंदिर के नियम" (6 icon rules: dress, silence & queue, photography, peak days, follow police/staff, cleanliness).
- **PAR-15** "परिक्रमा व पास के तीर्थ" (4 place cards: image, distance, short note) and "तीर्थयात्री दर्शन मार्गदर्शन" (3: quiet hours, what to offer, sacred bath).
- **PAR-16** Map block: embedded map (zoom 16) with a 🚩 overlay card, buttons "वर्तमान लोकेशन से मार्ग" (Google dir URL with destination lat/lng), "Google Maps पर नेविगेट", "Apple Maps", zoom link, "स्थान व संपर्क".

**Aarti collection `/aarti`** (screen 06)
- **PAR-20** Collection model `Paath { slug, title, deity, type: aarti|chalisa|stuti|ashtak|baan, devanagari, transliteration, bhavarth, sections[] (doha/chaupai), image|symbol }`. Page: H1, bell note, total count, **deity selector cards with counts**, **type chips**, quick-select chips, a card grid with "आरती पढ़ें", and a full catalogue section with anchors (`/aarti#<slug>`).
- **PAR-21** "पसंदीदा" (saved) tab with a heart on each item, stored in localStorage (synced to the account in P1).
- **PAR-22** Reader tools (shared with every path page): **Devanagari / English transliteration toggle**, **A / A+ / A++**, Copy, Share (Web Share API + WhatsApp), Save/Download (PDF or image card), and a bhavarth block "पावन भावार्थ एवं आध्यात्मिक रहस्य".
- **PAR-23** Aarti schedule with **bhog per aarti** (Mangala: makhan-mishri, chana, tulsi · Noon: laddoo, fruit, panchamrit · Sandhya: peda, paan, laung-elaichi · Shayan: kesar milk, tulsi) and a festival note, driven by the same timing source as DARSHAN-01.
- **PAR-24** "आरती विधि व सामग्री": 4 numbered steps (lamp/camphor; clockwise 4-2-1-7 rotation; sindoor & chameli oil; receiving the flame).
- **PAR-25** Seed all **22 items**: Hanuman (Lala ki Aarti, Chalisa, Sankatmochan Ashtak, Bajrang Baan), Ram (Ramchandra ji ki Aarti, Shri Ramchandra Kripalu), Ganesh (2), Shiv (Om Jai Shiv Omkara, Shiv Tandav Stotram), Krishna (Kunj Bihari, Achyutam Keshavam), Lakshmi, Durga (2), Vishnu (Om Jai Jagdish Hare), Saraswati, Surya, Shani, Ganga, Gayatri, Khatu Shyam. Texts are traditional; write transliteration and bhavarth yourselves. **Image rule:** only Hanuman ji and Ram Darbar items get artwork; others get a symbol tile (ॐ / diya / lotus).

**Hanuman Chalisa** (extends PATH)
- **PAR-30** Temple bell button (short owned/CC0 bell sound) before recitation.
- **PAR-31** Jaap counter "N / target" with +1, reset, and target presets **7 (निवारण), 11 (शुभ), 100 (सत बार), 108 (महा सिद्धि)**; completion celebration card.
- **PAR-32** Below the text: महात्म्य एवं फल, daily aarti card (→ /aarti), पाठ विधि (3 steps: pure seat & sankalp; 100-path mahima; tulsi & sindoor offering), Tue/Sat benefits (3 ✓ + blog link), a darshan-timings card (open 05:00–22:30) and a temple info card.

**Festivals `/festivals`** (screen 08)
- **PAR-40** Hero with 4 stat badges; **6 festival cards**: Hanuman Jayanti, Magh Mela, Kumbh Mela, Ram Navami, Diwali/Deepotsav, **Budhwa Mangal (Bada Mangal)**. Each has a tag, date text, description, and the buttons "आरती समय" (/aarti) + "दर्शन व्यवस्था" (/darshan). Detail pages per festival (UTSAV-01).
- **PAR-41** "पर्व व स्नान दिवस दर्शन दिशानिर्देश": queue rules, volunteer instructions, a **senior citizen / divyang counter** note, buttons to /darshan and /faqs.

**Gallery** (screen 08)
- **PAR-50** "रील एवं वीडियो दर्शन": Instagram reel embeds (CMS: reel URL, category, title, description) with "इंस्टाग्राम पर देखें/खोलें" + share, and an Instagram follow block (handle in site settings). Lazy-load the embeds (click-to-load for performance/privacy). The image grid is unchanged (lightbox, italic captions, "बड़ा देखें").

**Blog** (screen 08)
- **PAR-60** Listing: topics row (category filter, `?cat=`), **6 posts per page with numbered pagination** (पिछला/अगला, "1–6 प्रदर्शित · पृष्ठ 1 का N"), card = category, title, summary, author, date, read time, "पूरा लेख पढ़ें", and a **pinned post** flag with the "विशेष पिन लेख" badge.
- **PAR-61** Article: breadcrumb, category, H1, author, date, read time, **A/A+/A++**, share, featured image, intro callout, **"मुख्य बिंदु" key-points box**, H2/H3 body, inline CTA card (e.g. → /aarti), **author box** (name, affiliation, icon/photo), 2 related posts. Add Article + BreadcrumbList JSON-LD (the reference has none).

**Services, FAQ, Contact, About**
- **PAR-70** /services: 4 service cards, Tue/Sat blocks (PAR-12), 3 stay cards (`#stay`), **devotee facilities list** (shoe stand, drinking water, prasad & flower shops, volunteers, first aid during melas, sanitation drive) and a mela-planning note.
- **PAR-80** /faqs: seed 8 questions (best time, dress code, photography, offerings, nearby stay, Tue/Sat significance, river/mela connection, nishan offering) with FAQPage schema; the homepage shows the first 3 + "सभी प्रश्न".
- **PAR-90** /contact: H1 + intro, a **"सूचना" notice** (admin/receipt queries → temple office), exact address + Maps, email help with **"ईमेल भेजें" (mailto) + "कॉपी" (clipboard with toast)** + WhatsApp join, distances to 4 transport hubs, the map block (PAR-16), and a temple info card.
- **PAR-95** /about: hero image, history (3 paragraphs), spiritual significance, **पावन किंवदंतियाँ (3 legends)**, **"क्या बनाता है अद्वितीय" (4 H3)**, a blockquote, and a feature card.
- **PAR-96** /about: **portal pledge** section with cards "पूर्णतः निःशुल्क व गैर-व्यावसायिक" and "प्रामाणिकता व संपर्क" (+ email), plus the disclaimer bullet (text follows §1: official or independent).

**Route map (same as reference + ours):** `/` `/about` `/darshan` `/aarti` `/hanuman-chalisa` `/gallery` `/festivals` `/blog` `/blog/[slug]` `/services` (`#stay`) `/faqs` `/contact` + our additions `/paath/[slug]` `/ram-darbar` `/live` `/seva` `/prasad` `/daan` `/account`. Keep the reference-style slugs so the quick links match one-to-one.

---

## 6. Non-functional requirements
- **Performance:** mobile LCP < 2.0 s, CLS < 0.05; images via a CDN (AVIF/WebP); fonts subset to Devanagari + Latin; and the audio player lazy-loaded.
- **Peak load:** festivals (Hanuman Jayanti, Magh/Kumbh Mela) can bring 20–50× traffic. Static/ISR pages on a CDN, the live stream through a third-party provider, and queueing for payments.
- **Availability** 99.9%; timings and live pages must stay up during festivals.
- **Security:** payments via a gateway only (no card data), webhook signature checks, rate limits (OTP, Ram naam counter, forms), admin 2FA, and backups.
- **Accessibility:** WCAG 2.1 AA; large-text mode; audio for all main paths; simple language; works on low-end Android.
- **Respect & content policy:** no ads near deity images or path texts (or no ads at all); no misleading miracle/result promises; deity images never used decoratively in disrespectful places (e.g. footers of shoe/leather ads, 404 jokes).

## 7. Architecture (recommended)
```
Next.js (App Router, TS) + Tailwind + shadcn/ui, i18n (hi default, en)  ── DESIGN.md tokens
├─ CMS: Payload (inside Next.js, Postgres) or Sanity — content, timings, notices, path verses, festivals
├─ Payments: Razorpay / Cashfree (UPI, cards, netbanking, UPI Autopay for monthly daan) — P1
├─ Live: YouTube Live / Cloudflare Stream embed — P1
├─ Messaging: WhatsApp BSP (Interakt / Gupshup / AiSensy) + Web Push (VAPID) + email (Resend/SES)
├─ Audio: owned MP3/AAC on a CDN + Media Session API; verse timestamps in the CMS
├─ Shipping (prasad): Shiprocket / India Post
├─ Panchang (P2): a licensed panchang API
├─ PWA: offline path texts, add to home screen, push
└─ Hosting: Vercel (Mumbai) / AWS; Sentry; Plausible/GA4
```
**Data model:** Page, TimingSchedule (weekday slots), TimingOverride (date range), Aarti, Notice, Festival, PathText → Verse (type, number, text_hi, meaning_hi, meaning_en, audio_start, audio_end), AudioTrack (licence/owner), GalleryAlbum/Media (credit, is_ai_art), Article, Author, FAQ, Stay, SevaService → Package → Slot/Capacity, Booking (sankalp fields, status, proof_media), Product (FSSAI fields), Order, Donation (purpose, PAN, receipt_no, 80G flag), Receipt, Devotee (phone), Subscription (reminder channel), RamNaamCount, PathCounter, SiteSettings, AuditLog.

## 8. Key flows
1. **Search → timings:** Google "bade hanuman ji darshan time" → `/darshan` shows today's open/closed status and the next aarti countdown → map → WhatsApp channel join.
2. **Remote chola booking:** home → सेवा → choose the package → Tuesday → sankalp details → UPI pay → WhatsApp confirmation → the pujari's daily list → proof video uploaded → the devotee gets the video on WhatsApp within 24 h.
3. **Daily devotion:** push/WhatsApp at 6:15 PM "संध्या आरती 15 मिनट में" → `/live` → after the aarti, open chalisa → path 3/11 counter.
4. **Donation:** daan → bhandara → ₹501 → PAN for 80G → pay → receipt PDF + WhatsApp thanks → annual statement.

## 9. Integrations
| Need | Options | Phase |
|---|---|---|
| CMS | Payload / Sanity / Strapi | P0 |
| Maps | Google Maps embed + Apple Maps link | P0 |
| WhatsApp channel / BSP | WhatsApp Channel link (P0), BSP API (P1) | P0/P1 |
| Payments | Razorpay / Cashfree / PayU | P1 |
| Live | YouTube Live / Cloudflare Stream | P1 |
| Push | Web Push (VAPID) / OneSignal | P1 |
| Shipping | Shiprocket / India Post | P1 |
| Panchang | licensed panchang API | P2 |
| Analytics | Plausible / GA4, Search Console | P0 |

## 10. Content checklist (from the reference, to be written in your own words)
History · spiritual significance · why visit · darshan & aarti timings · weekly specials · festivals · rules · how to reach · nearby places · stay · pilgrim tips (best time, offerings) · FAQs · 8+ articles (history & miracles, city sightseeing, day trips from Varanasi/Ayodhya, saints, Mela guide, Chhath, Kartik Purnima) · Ram Darbar significance · path texts with meanings. **Do not copy the reference site's text or photos.** Write original content and use your own/licensed photos.

## 11. Acceptance criteria (launch)
- [ ] All P0 pages exist in Hindi and English; the toggle keeps the same page; `hreflang` is correct.
- [ ] Timings come from one CMS source; the open/closed status and next-aarti countdown are correct for normal days, Tue/Sat, and a festival override (tests with mocked dates).
- [ ] Path pages render all verses with meanings; font size/night mode work; the PDF downloads.
- [ ] The staff mobile flow posts the shringar photo and a notice in under 1 minute.
- [ ] Lighthouse mobile ≥ 90; works at 360 px; large-text mode passes.
- [ ] The disclaimer/official status, contact and (if enabled) trust/FSSAI details appear in the footer.
- [ ] P1: test bookings, donations and prasad orders succeed (gateway test mode); receipts are generated with serial numbers; proof videos are delivered via WhatsApp templates; refunds work.

## 12. Milestones for Claude Code
> Parity items `PAR-*` are part of M1–M4: build them in the same milestone as the page they belong to (check `REFERENCE_PARITY.md` before closing each milestone).

| # | Milestone | IDs | Done when |
|---|---|---|---|
| M0 | Setup | Next.js + TS + Tailwind + shadcn, i18n hi/en, fonts, tokens, `lib/site.ts`, CMS scaffold | Runs; `/dev/components` |
| M1 | Design system | DESIGN.md §3 components | Matches references |
| M2 | Layout & home | GLB-*, HOME-* | `reference/01` matched (desktop + mobile) |
| M3 | Content pages | ABOUT, DARSHAN-01/02/05, UTSAV-01, YATRA-01/02, MEDIA-*, contact | All P0 pages bilingual |
| M4 | Path library | PATH-01/02/05, RAM-01 | `reference/02` matched |
| M5 | CMS & admin | ADM-01…03, SEO-* | Staff can edit timings/notices; SEO validated → **P0 launch** |
| M6 | Live & reminders | DARSHAN-03/04, NOTIFY, PATH-03/04 | Live embed + reminders working |
| M7 | Seva booking | SEVA-* | `reference/03` matched; full booking → proof flow tested |
| M8 | Donations & prasad | DAAN-*, PRASAD-*, ACC | Receipts, 80G data, orders, account |
| M9 | Engagement | RAM-02/03, UTSAV-02/03, YATRA-03, PWA | Each AC passes |

**Prompt for each milestone:**
```
Read PRD.md and DESIGN.md and the matching reference image(s). Implement milestone M<n> only.
List the requirement IDs, build them with tests (timings logic, booking/donation amounts, receipts),
check both Hindi and English, compare with reference/ at 1440px and 390px, then summarise.
Don't start the next milestone.
```

## 13. Open questions
1. Final name, domain and logo; is the portal about one specific temple (which?) or a general Hanuman ji & Ram Darbar portal?
2. Official (authorised by the temple trust) or independent? This decides whether SEVA/DAAN/PRASAD can be enabled.
3. Trust/organisation details (registration, PAN, 80G/12A, bank) and FSSAI status.
4. Who performs the pujas, and how is proof captured daily?
5. Live stream: who operates the camera, which platform, and is there permission?
6. Audio: who records the chalisa/aarti (owned rights)?
7. Languages beyond Hindi/English (e.g. Bhojpuri, Marathi)?
