# Design document: Shri Bade Hanuman Ji Mandir Portal

| | |
|---|---|
| **Version** | 2.0 · 20 Dec 2026 |
| **Visual target** | `../ramdoot-devotional-kit/ramdoot-devotional-kit/reference/01-homepage.png` (your drawing), plus `02` path, `03` seva booking, `04` mobile, `06–08` other pages, and `reference/prototype/*.html` |
| **Tokens and base components** | Kit [DESIGN.md](../ramdoot-devotional-kit/ramdoot-devotional-kit/DESIGN.md) §2–§3 (already in `app/globals.css` lines ~505+ and `components/ramdoot/*`) |
| **Scope** | This document adds what v1.0 lacked: the one-click interaction model, IA, the checkout/account/admin screens, states, and the rules that resolve conflicts with the inherited GymYard template |

> **Rule of precedence:** on visuals, this doc and kit DESIGN.md beat the GymYard-era rules in the root `CLAUDE.md`. That file still describes the dark lime theme, Inter/Archivo and "images never sit in boxes". Those rules apply to the leftover `app/(kit)` pages only, which get removed in Phase A of the plan. See §11.

---

## 1. Design principles

1. **Mandir first, then software.** It should feel like walking into a lit temple at Sandhya aarti: cream paper, sindoor, maroon, gold ornament used sparingly. Calm, never loud.
2. **One tap to any seva.** The six core jobs (PRD §2) have fixed, identical entry points on every page. A devotee never has to search for "how do I donate".
3. **Say it before you charge.** Price, what is done, when, by whom, proof, cancellation and receipt type are visible **before** the pay button. No surprises at checkout.
4. **Hindi first, elderly-proof.** Big type, high contrast, simple words, large targets, audio. Every screen must work for a 70-year-old on a ₹8,000 Android phone.
5. **Truth in one place.** Timings, distances and prices are rendered from one source. A design never contains a hard-coded fact.
6. **Respect.** Deity imagery rules (kit DESIGN §5). No dark patterns: no fake scarcity, no pre-ticked donations, no guilt copy.

## 2. Information architecture

Hindi slugs at `/`, English mirrors at `/en/…` (same slugs). Kept from `lib/routes.ts`; new routes are marked ✚.

```mermaid
flowchart TD
  H["/ Home (Action Hub)"]
  H --> P["/parichay Bio & history"]
  P --> P1["/parichay/itihas Timeline"]
  P --> P2["/parichay/mahatva Significance"]
  P --> P3["/parichay/niyam Rules"]
  P --> P4["/parichay/trust ✚ Trust & transparency"]
  H --> D["/darshan Timings & aarti"]
  D --> L["/live Live darshan"]
  D --> AA["/aarti Aarti collection"]
  H --> S["/seva Puja catalogue ✚"]
  S --> SD["/seva/[slug] Puja detail + booking ✚"]
  H --> DA["/daan Donation ✚"]
  H --> PR["/prasad Prasad ✚"]
  PR --> PRD["/prasad/[slug] Product ✚"]
  H --> U["/utsav Events calendar"]
  U --> UD["/utsav/[slug] Event detail"]
  H --> Y["/yatra Plan your visit ✚"]
  H --> PA["/path Path library"]
  PA --> PAD["/path/[slug] Chalisa, Bajrang Baan…"]
  H --> RD["/ram-darbar"]
  H --> G["/gallery"]
  H --> LK["/lekh Articles"] --> LKD["/lekh/[slug]"]
  H --> F["/prashn FAQ"]
  H --> C["/sampark Contact & help"]
  H --> T["/tokri ✚ Seva Basket"] --> CO["/tokri/checkout ✚"] --> OK["/tokri/safal/[id] ✚ Success"]
  H --> K["/khata ✚ My account"]
  K --> K1["/khata/bookings"] & K2["/khata/receipts"] & K3["/khata/orders"] & K4["/khata/settings (DPDP rights)"]
  H --> LG["/legal/* privacy · terms · refund · shipping · cookies · grievance"]
  ADM["/admin ✚ Staff (noindex, 2FA)"]
```

**Navigation model**

| Surface | Contents |
|---|---|
| **TopStrip** | Message + IST date/time (GLB-01) + crowd level dot (new) |
| **Header (desktop)** | Logo · होम · परिचय ▾ · दर्शन व आरती ▾ · पाठ व भजन ▾ · सेवा व पूजा ▾ (पूजा, प्रसाद, दान) · उत्सव · लेख · संपर्क · EN/हिन्दी · basket chip (when not empty) · gold **दान करें** |
| **Header (mobile)** | Logo · search · basket chip · menu. The drawer holds the full nav plus the text-size control. |
| **Bottom tab bar (mobile)** | होम · समय · **लाइव** (raised centre) · सेवा · दान. When live darshan is off, the centre becomes **पाठ**. |
| **Footer** | Kit DESIGN §3 Footer + the trust block (official mode) + legal links + Grievance Officer |

A switched-off module (feature flag) is **removed** from every surface. It is not greyed out.

## 3. Home page: the Action Hub (maps to `reference/01-homepage.png`)

Section order top to bottom. What is new or changed against your drawing is in **bold**.

| # | Section | Component | Notes |
|---|---|---|---|
| 1 | Top strip | `TopStrip` | **+ crowd dot** (सामान्य / अधिक / बहुत अधिक) |
| 2 | Header | `Header` | basket chip, gold दान करें |
| 3 | Hero: carousel (1.6fr) + **Today card** (1fr) | `Hero`, `TodayCard` | The today card holds the status, the next aarti with countdown, **today's special** line, and a **2×3** quick-action grid: लाइव दर्शन · पूजा बुक करें · दान करें · प्रसाद मँगाएँ · हनुमान चालीसा · यात्रा योजना. CTA: पूरा दर्शन व आरती समय. |
| 4 | **Personal strip** (returning devotee, P1) | `PersonalStrip` ✚ | "आपकी पूजा शनिवार को · वीडियो जल्द" / "फिर से बुक करें". Hidden for first-time visitors. |
| 5 | Notices ticker | `Ticker` | |
| 6 | Stats band + mantra strip | `StatsBand`, `MantraStrip` | |
| 7 | Darshan & aarti timings | `TimingCard` ×2 | "अभी" pill; override note; reminder link (P1) |
| 8 | **सेवा, पूजा व प्रसाद** | `SevaCard` ×4 | Chola & sindoor · Sundarkand · Prasad · Daan & bhandara; "₹ X से" + action. In P0 or independent mode these become info cards (kit HOME-05). |
| 9 | Shri Ram Darbar band | `RamDarbarBand` | |
| 10 | Listen, read, sing (5 audio cards) | `AudioCard` | |
| 11 | Upcoming festivals (4) | `FestivalCard` | **+ "कैलेंडर में जोड़ें"** |
| 12 | Plan your visit | `MapCard`, `HowToReach` | The map is **click-to-load** (a static image first; no third-party iframe until tapped) |
| 13 | **Temple bio teaser** | `BioTeaser` ✚ | 3-line intro + timeline preview (3 milestones) + "पूरा परिचय पढ़ें". Replaces the reference's repeated history blocks. |
| 14 | Photo gallery (bento) | `Gallery` | |
| 15 | Articles (3) | `ArticleCard` | |
| 16 | Devotees' questions (4) | `FAQ` | |
| 17 | WhatsApp band | `WhatsAppBand` | |
| 18 | Footer | `Footer` | |

**Mobile (390 px):**
- The hero is 230 px.
- The today card collapses into a status row, a next-aarti chip and a **horizontally scrollable 6-action row** (icon 48 px + label).
- Sections stack in the same order.
- The bottom tab bar is fixed.

## 4. Key screens (new)

### 4.1 Puja catalogue `/seva`
- Hero line: "घर बैठे संकल्प: मंदिर में आपके नाम से पूजा".
- Filter chips: सभी · मंगलवार/शनिवार · उत्सव विशेष · मंदिर में उपस्थित होकर.
- A grid of `SevaCard`s, each showing: title, one-line "what is done", the next available date, "₹ X से", proof badge (🎥 वीडियो / 📷 फोटो, rendered as Hugeicons, not emoji).
- **Trust strip** under the grid: who performs the puja, how proof arrives, the cancellation summary, the registered trust name.

### 4.2 Puja detail and booking `/seva/[slug]` (maps to `reference/03-seva-booking-page.png`)
Two columns on desktop (content 1.6fr, sticky summary 1fr); one column on mobile with a **sticky bottom bar** (total + continue).

| Step | UI | Rules |
|---|---|---|
| Header card | Art, title, "क्या होता है" (inclusion ticks), who, where, duration, proof type and SLA | Never claims a guaranteed result |
| ① पैकेज | `PackageSelector` (3 cards, "लोकप्रिय" tag) | Default = none selected; no pre-selection of the expensive one |
| ② तिथि | `DatePicker` (14 days, allowed weekdays only; full = "भर गया"; cut-off passed = hidden); slot chips if the seva has slots | Capacity comes from the server on open and again on submit |
| ③ संकल्प | Devotee name*, + add family names (max 5), gotra (optional, with a "पता नहीं? 'कश्यप' गोत्र मान्य है" hint only if the trust approves), wish (optional, 200 chars), WhatsApp number* | DPDP inline notice under the fields |
| ④ (optional) जोड़ें | `AddOnList`: send prasad home, 11× chalisa, gau-seva share | Add-ons that are donations are labelled "दान" |
| Summary | `BookingSummary`: lines, total, cancellation rule, proof promise, trust box | Two buttons: **टोकरी में जोड़ें** (outline) · **अभी भुगतान करें** (primary) |

### 4.3 Donation `/daan` (one screen; kit mobile screen 04)
1. Purpose chips: selected = maroon fill. Each purpose has a one-line "आपका दान कहाँ जाता है".
2. Amount grid 3×2 plus custom: selected = sindoor border + peach background. **No amount is pre-selected.**
3. "मासिक दान" toggle (P2).
4. Name, mobile, "80G रसीद चाहिए?" → reveals PAN and address (only when 80G is on).
5. Anonymous / "किसी के नाम से" (dedication).
6. Consent notice → gold **₹ X दान करें** button (sticky on mobile).
7. Footer box: trust name, registration, 80G line (conditional), "विदेशी योगदान स्वीकार नहीं" when there is no FCRA.

### 4.4 Prasad `/prasad` and `/prasad/[slug]`
- **Product card:** image (prasad only, never a deity image as the product), name, weight, ₹, a "मंदिर से लें / घर मँगाएँ" toggle.
- **Product page:** gallery, ingredients, shelf life, FSSAI no., "offered at the sanctum" (only if true), a pincode check (→ estimated date or "यहाँ डिलीवरी उपलब्ध नहीं: मंदिर से लें"), quantity stepper, add to basket. A "उपहार भेजें" checkbox reveals the recipient and a message.

### 4.5 Seva Basket `/tokri` and checkout `/tokri/checkout`
- **Basket:** grouped by type with a coloured icon tile:
  - पूजा (sindoor)
  - प्रसाद (marigold)
  - दान (gold)
  - Each line can be edited or removed; a **document preview** says "आपको मिलेंगे: 1 दान रसीद (80G), 1 पूजा पुष्टि, 1 प्रसाद बिल".
- **Checkout (one page, progressive):**
  1. मोबाइल → OTP (6 boxes, auto-read on Android via WebOTP, resend after 30 s).
  2. ईमेल (optional).
  3. पता: only if there is a delivery or 80G item; saved addresses as cards.
  4. Consent: required processing notice (text) + an **unticked** optional "WhatsApp पर आरती/उत्सव सूचना" checkbox.
  5. Pay: UPI first (UPI apps / QR on desktop), then cards and netbanking; a lock icon and "सुरक्षित भुगतान: <gateway>".
- **Success `/tokri/safal/[id]`:**
  - A diya animation (reduced-motion: static).
  - One card per document with a download button.
  - The next step for each item ("शनिवार 6:30 PM पूजा · वीडियो WhatsApp पर").
  - "आरती रिमाइंडर चालू करें?" (opt-in).
  - A "khata बनाएँ" nudge is unnecessary: the phone OTP already created the account.

### 4.6 Temple bio `/parichay`
- Article layout: a sticky TOC on the left (desktop) and the content on the right.
- **Timeline** component: a vertical gold line with nodes. Each node shows a date or era, a title, text and a source badge ("स्रोत: …" or "परंपरा"). Legends sit in their own cards with a "किंवदंती" label so they are never confused with history.
- Fact panel: deity form, size, location, daily seva cycle.
- Trust card (official mode): trust name, registration, office hours and phone, link to the transparency page.

### 4.7 Events `/utsav` and `/utsav/[slug]`
- A list/month toggle. Events are grouped by month with a `FestivalCard` header style.
- **Event detail:** hero, date/countdown, programme timeline (time + item), changed darshan timings (from overrides), crowd advice, linked sevas ("इस उत्सव पर विशेष पूजा"), ICS button, and a registration CTA (P2).

### 4.8 My khata `/khata`
- Tabs: पूजा · रसीदें · प्रसाद · सूचनाएँ · सेटिंग्स.
- **Booking card:** status stepper (पुष्टि → निर्धारित → संपन्न → वीडियो भेजा), proof player (until the link expires), "फिर से बुक करें".
- **Receipts:** a list with FY filters and PDF download.
- **Settings:** saved names and addresses, notification opt-ins per channel, **मेरा डेटा डाउनलोड करें**, **खाता हटाएँ** (with an explanation of which financial records are kept and why), Grievance Officer contact.

### 4.9 Staff admin `/admin` (mobile-first, separate visual density)
- **Home:** five big task tiles: आज का श्रृंगार · सूचना जोड़ें · भीड़ स्तर · आज की सूची · प्रमाण अपलोड. Below the tiles, today's operations dashboard (PRD ADM-13).
- **Worksheet:** a list grouped by slot showing name, family names, gotra and package, with a big ✓ per row, a "सब संपन्न" batch action and a print view (A4, large type, no colours needed).
- **Tables** (bookings, donations, orders) are dense, filterable and exportable.
- Every destructive or money action opens a confirm dialog with a reason field.
- The visual style is the same tokens, but with denser spacing (8 px grid) and no decorative ornament.

## 5. Component inventory

**Built (M1, `components/ramdoot/`):** TopStrip, Header, LanguageToggle, NavLink, BottomTabBar, Buttons, SectionHeading, TodayCard, Ticker/Bands, StatsBand, MantraStrip, TimingCard, SevaCard, PackageSelector, DatePicker, FormField, BookingSummary, VerseCard, ReaderToolbar, AudioBar, PathCounter, RamDarbarBand, Cards (Audio/Festival/Article), Visit (Map/HowToReach), Gallery, FAQ, WhatsApp band/FAB, Footer, LivePlayer, DonationForm.

**New (this doc):**

| Component | Purpose | Key states |
|---|---|---|
| `ActionHub` | The six quick actions; reads feature flags | flags off → item removed |
| `CrowdDot` | Crowd level in TopStrip and TodayCard | 3 levels + text label |
| `PersonalStrip` | Returning-devotee status | hidden / upcoming / proof ready |
| `BasketChip` + `BasketDrawer` | Count + quick view | empty (hidden) / n items / expired |
| `BasketLine` | A line per type with an icon tile | editable / sold out / price changed |
| `DocPreview` | "You will receive…" list | per item type, 80G conditional |
| `OtpInput` | 6-digit with WebOTP | idle / sending / sent (resend timer) / error / locked |
| `AddressCard` / `AddressForm` | Saved + new, with a pincode lookup | serviceable / not serviceable |
| `ConsentNotice` | DPDP notice + an optional opt-in | required text, optional unticked box |
| `PaymentMethods` | UPI-first chooser | — |
| `SuccessCard` | Per-document result + download | generating / ready / failed (retry) |
| `StatusStepper` | Booking lifecycle | 4–5 steps, refunded/cancelled branch |
| `Timeline` | History and event programme | source badge / tradition badge |
| `ProductCard` / `PincodeCheck` / `QtyStepper` | Prasad | out of stock / pickup only |
| `PurposeChips` / `AmountGrid` | Daan | — |
| `TextSizeControl` | A− A A+ site-wide, persisted | 3 steps |
| `AdminTaskTile`, `Worksheet`, `DataTable`, `ConfirmWithReason` | Staff | — |

All icons come from `@hugeicons/core-free-icons` through `components/icon.tsx`. Decorative icons are `aria-hidden`; icon-only buttons get an `aria-label` in the current language.

## 6. States every screen must design

| State | Pattern |
|---|---|
| Loading | Skeletons in card shape (cream-2 shimmer; static under reduced motion). Never a spinner over the whole page. |
| Empty | A diya or flag illustration (never a deity image) + one line + an action ("अभी कोई पूजा नहीं · पूजा देखें") |
| Error (network) | Inline banner in sindoor-dark text on peach: "कनेक्शन नहीं है। दोबारा कोशिश करें". Form data is kept. |
| Error (payment failed) | Basket kept; "पैसे कटे हैं? 24 घंटे में अपने-आप वापस" + help link |
| Sold out / cut-off passed | Date tile disabled with "भर गया"; the next available date is suggested |
| Module off | The module is absent; a direct URL shows a respectful "यह सेवा शीघ्र" page, `noindex` |
| Temple closed | TodayCard: muted status "मंदिर अभी बंद है · अगला दर्शन 5:00 AM" |
| Festival override | Saffron banner on timing surfaces: "आज हनुमान जयंती: 24 घंटे दर्शन" |
| Offline (PWA) | Path texts still work; money actions are disabled with an explanation |

## 7. Content and copy

- Simple, respectful Hindi with honorifics (श्री, जी, माता). English is a translation, not a rewrite.
- **Allowed:** "मान्यता है कि…", "परंपरा अनुसार…". **Not allowed:** "निश्चित फल", "मनोकामना अवश्य पूर्ण", fear-based copy, fake urgency ("केवल 2 स्लॉट बचे!" unless it is literally true from the server).
- Formats: times "6:30 PM" (or "सायं 6:30" in body text), dates "24 नवंबर 2026", money "₹ 2,100", Indian digit grouping (1,08,432).
- Button verbs: बुक करें · दान करें · मँगाएँ · टोकरी में जोड़ें · भुगतान करें · डाउनलोड करें.
- Every fact on screen (timings, distances, prices, phone numbers) is a CMS binding, shown as `{…}` in mockups, never typed into a design.

## 8. Accessibility

- WCAG 2.2 AA. Contrast is checked for every token pair used for text (sindoor `#D9531E` on cream fails for body text, so use `sindoor-dark` `#B23D10` for text and sindoor only for large text and fills).
- Text size: 3 steps (100 / 115 / 130%), persisted, and layouts must not break at 130% and 360 px.
- Targets ≥ 48 px. Focus rings: 2 px sindoor-dark plus a 2 px offset on cream.
- Forms: visible labels (never placeholder-only), errors linked with `aria-describedby`, OTP with `autocomplete="one-time-code"`.
- The countdown has `aria-live="off"` and a readable label ("अगली आरती 24 मिनट में"), so it doesn't announce every second.
- Ticker: pausable, static under reduced motion.
- Live video has captions where available; every audio path has its text alongside.

## 9. Motion

CSS-only, `transform`/`opacity` only, all inside `prefers-reduced-motion: no-preference`, 200–300 ms ease-out.

| Motion | Where |
|---|---|
| Gentle section fade/rise on scroll (`reveal`) | Content sections |
| LIVE dot pulse | Live badge |
| Countdown tick | TodayCard (text only, no layout shift) |
| Basket chip bump (scale 1 → 1.12 → 1) | On add |
| Diya flicker (2-frame opacity) | Success page |
| **Never** | Animating the hero LCP image's opacity; parallax on deity images; confetti |

## 10. Performance budgets (design-side)

| Item | Budget |
|---|---|
| Hero image (mobile / desktop) | ≤ 90 KB / ≤ 180 KB AVIF/WebP; one `fetchPriority="high"` image |
| Other images | Lazy, `sizes` correct, ≤ 1920 px source |
| Fonts | Self-hosted, subset Devanagari + Latin + ₹; ≤ 3 families (Noto Serif Devanagari, Tiro Devanagari Hindi, Mukta); `display: swap`; preload only the heading weight |
| JS on content pages | ≤ 120 KB gz; the countdown, ticker and basket chip are small client islands |
| Third parties | None on content pages. Maps and video are click-to-load facades. The gateway script loads only on `/tokri/checkout`. |

## 11. Conflicts with inherited rules, and their resolution

| Root `CLAUDE.md` rule (GymYard era) | Resolution for this portal |
|---|---|
| Dark only; ink/lime tokens | Use Ramdoot light tokens (`--color-sindoor`…). Remove the GymYard tokens once `app/(kit)` is deleted (Plan Phase A). |
| Inter + Archivo fonts | Noto Serif Devanagari, Tiro, Mukta (`lib/ramdoot-fonts.ts`). Keep them self-hosted and subset. |
| "Images never sit in boxes" | Your reference uses rounded framed art (hero, gallery, article cards). **Your drawing wins.** Use a 22 px radius, no borders, and the bottom gradient only for text. |
| No cookies, no third-party ever | Still true on content pages. Checkout and account may set strictly-necessary cookies, and `/tokri/checkout` and `/live` may load their one provider script. `verify.mjs` gets an explicit per-route allowlist. |
| Mascot cutouts / GymYard scenes | Not used. Deity art follows kit GRAPHICS_PROMPTS and DESIGN §5. |

→ Update the root `CLAUDE.md` in Plan Phase A so future work doesn't follow the GymYard rules.

## 12. Design acceptance

- [ ] Home matches `reference/01-homepage.png` at 1440 px and `04-mobile.png` at 390 px (pixel diff reviewed, reduced motion).
- [ ] The six core jobs are reachable in 1 tap from every page at 360, 390, 768 and 1440 px.
- [ ] Puja booking, donation and prasad each reach the pay button in ≤ 3 screens. A repeat booking takes ≤ 2.
- [ ] Every new component is on `/dev/components` in hi + en with all §6 states.
- [ ] Contrast audit passes; text size 130% at 360 px has no overflow.
- [ ] No hard-coded fact appears in any component (grep check plus tests).
