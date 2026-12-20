# "रामदूत" Devotional Portal — Design Recipe (UI spec)

> **For Claude Code:** how the site **looks**. `PRD.md` = what to build and the milestones. References:
> `reference/01-homepage.png` · `02-hanuman-chalisa-page.png` · `03-seva-booking-page.png` · `04-mobile.png`, plus `reference/prototype/*.html` (+ `site.css`, `deco.js`, `fonts/`).
> The arch/halo/gada/diya drawings in the prototypes are **respectful placeholders** for real darshan photos or commissioned art of Shri Hanuman ji and Shri Ram Darbar. **Never ship placeholders.**
> Mobile-first and responsive: one codebase from 360 px to 1920 px. Hindi is the default language; every component must work with long Devanagari strings and in English.

## 0. Quick-start prompt (paste into Claude Code)
```
Read PRD.md, DESIGN.md, BRAND_GUIDE.md and everything in ./reference first.
Set up Next.js (App Router) + TypeScript + Tailwind + shadcn/ui with i18n (Hindi default at /, English at /en),
load the fonts from DESIGN.md §2.2 via next/font, add the tokens from §2.1, and keep the brand in lib/site.ts.
Implement milestones M0 and M1 only: build every component in §3 on a /dev/components page in Hindi and English,
and compare with the reference PNGs at 1440px and 390px. Then stop and summarise.
```

## 1. Mood
Warm, sacred, calm and trustworthy, like walking into a lit temple at Sandhya aarti. **Sindoor orange** (Hanuman ji's colour) and **maroon** carry the brand; **gold** is for ornament; **cream paper** is the background. Generous spacing, rounded cards, classical Devanagari headings, and ornament used sparingly (thin gold rules, small ✦, garlands only in hero art). Never loud, never gimmicky.

## 2. Tokens

### 2.1 Colour
| Token | Hex | Use |
|---|---|---|
| `sindoor` | `#D9531E` | primary buttons, links, active states, accents |
| `sindoor-dark` | `#B23D10` | hover, timings text, emphasis |
| `saffron` | `#F28C28` | ticker gradient, highlights |
| `marigold` | `#F6B13C` | live/now highlights on dark, mala beads, countdown accents |
| `gold` | `#C8962E` | ornament rules, gold buttons (donate), borders on dark |
| `gold-light` | `#E9C77B` | text/lines on maroon, halo strokes |
| `maroon` | `#6E1E14` | headings, mantra strip, dark sections |
| `maroon-dark` | `#4A120B` | top strip, Ram Darbar band |
| `brown` | `#2E1609` | stats band, footer, audio player |
| `cream` | `#FBF4E8` | page background |
| `cream-2` | `#F5EBDA` | chips, icon tiles, active nav pill |
| `paper` | `#FFFDF8` | cards, header |
| `ink` | `#2B1A10` | body text |
| `ink-2` | `#5B4636` | secondary text |
| `muted` | `#8C7765` | meta |
| `line` | `#E8D9C2` | borders, dashed dividers |
| `tulsi` | `#3E7B4F` | "open now", success, included-items ticks |
| `whatsapp` | `#25D366` (band `#1E7F4E`→`#13603A`) | WhatsApp only |

Text on maroon/brown uses `#FFE7B8` (headings) and `#E9CFAE`/`#D8BC97` (body). Keep AA contrast.

### 2.2 Typography
- **Headings:** **Noto Serif Devanagari** 600/700 (`--head`). English headings use the same family (it has Latin).
- **Sacred text & mantras:** **Tiro Devanagari Hindi** 400 (`--deco`): chalisa verses, dohas, mantra strip.
- **UI & body:** **Mukta** 400–700 (`--body`); Inter as the Latin fallback.
- Devanagari needs generous line-height: body 1.7–1.75, verses 1.7–1.75, headings 1.2–1.3. Never use letter-spacing on Devanagari.

| Style | Desktop | Mobile | Font |
|---|---|---|---|
| H1 page | 44/1.2 | 28/1.25 | head 700 maroon |
| H2 section | 40/1.25 | 26/1.3 | head 700 maroon, centred |
| Eyebrow | 13 | 12 | body 600 sindoor, with gold hairlines on both sides |
| Card title | 19–22 | 17–19 | head 700 maroon |
| Verse | 27/1.75 | 20/1.7 | deco 400 maroon-dark, centred |
| Body | 16–17.5/1.75 | 15/1.65 | body 400 ink-2 |
| Timings value | 16 | 15 | body 700 sindoor-dark |
| Stats | 36 | 26 | head 700 on brown |

### 2.3 Layout & shape
- Container 1200 px (desktop), 16 px padding (mobile). Section spacing 72 px (desktop), 40 px (mobile).
- Radius: cards 18 px, hero/art 22 px, buttons and chips 999 px (pill), inputs 12 px, icon tiles 10–14 px.
- Shadow: `0 1px 0 rgba(110,30,20,.04), 0 12px 30px -24px rgba(110,30,20,.35)` on cards.
- Breakpoints: 640 / 768 / 1024 / 1280.
- Motion: gentle 200–300 ms fades; the countdown ticks every second; LIVE dot pulse; no flashy animation. Respect reduced motion.

## 3. Components
| Component | Spec |
|---|---|
| **TopStrip** | 34 px maroon gradient bar: message (with a bold marigold "जय श्री राम") + a date/time pill on the right. |
| **Header** | 78 px paper header: circular sindoor gradient logo mark (dhwaja/flag icon; replace with the final logo) + name (head 24 px maroon) + tagline; nav pills (active = cream-2 bg + sindoor-dark text); EN/हिन्दी segmented toggle; gold "दान करें" pill button. Mobile: logo + search + menu; bottom tab bar. |
| **Button** | Pill. Primary sindoor; outline sindoor-dark; gold gradient (`#F0C56A→#C8962E`, dark text) only for donations; sizes 34/42/52 px. |
| **Eyebrow + H2** | Centred eyebrow with gold hairlines, then H2 in maroon, then an optional lead paragraph. |
| **TodayCard** | Status line with a tulsi dot ("मंदिर अभी खुला है · संध्या दर्शन" / closed state in muted), a next-aarti box (cream gradient, maroon title, countdown boxes hh:mm:ss), a 2×2 quick-action grid (icon tile + label), and a full-width primary button. |
| **Ticker** | 44 px saffron→marigold gradient band, a maroon pill "ताज़ा सूचना", scrolling notices separated by ✦ (pause on hover; static on reduced motion). |
| **StatsBand** | Brown band, 4 equal cells with thin dividers, value (head 36 px #FFE7B8) + label. |
| **MantraStrip** | Maroon band, centred mantra in deco 26 px + a small explanation. |
| **TimingCard** | Paper card, title with an icon (sun/flame), rows with dashed dividers: label left, time right (700 sindoor-dark), a "अभी" tulsi pill on the current slot. |
| **SevaCard** | Icon tile (peach gradient), title, short description, "₹ X से" + a link; optional "लोकप्रिय" tulsi tag. |
| **PackageSelector** | 3 selectable cards (radio top-right; selected = sindoor border + #FFF6EC bg + soft ring; "लोकप्रिय" tag). |
| **DatePicker (weekday-restricted)** | 7 day tiles; allowed special days highlighted (cream-orange with "विशेष"/"आज"); selected = sindoor fill; disallowed = 45% opacity. |
| **Form fields** | 46 px, 12 px radius, 1.5 px line border, label 13.5 px 600 above; Hindi placeholders. |
| **BookingSummary** | Sticky card: rows, total (maroon 22 px with a top rule), payment method chips, a primary pay button with a lock icon, a proof promise line (tulsi), and a cream trust box with organisation/registration/80G text. |
| **VerseCard** | Paper card, a numbered sindoor circle on the left edge, type label (दोहा/चौपाई), verse centred in deco, a dashed divider, then "अर्थ:" meaning. The **active verse** has a marigold 2 px border, a soft ring and a highlighter on the text. |
| **ReaderToolbar** | Sticky: segmented (पाठ+अर्थ / केवल पाठ / English meaning), A− / A+, night mode, share. |
| **AudioBar** | Brown rounded bar: marigold play/pause, title, verse position, time, progress, repeat count (11×), speed. Mobile: docked above the tab bar. |
| **PathCounter** | Big "3 / 11", mala beads (filled = orange→maroon gradient), "+ एक पाठ पूरा हुआ" button. |
| **RamDarbarBand** | Maroon→brown band: art left, eyebrow (marigold), H2 (#FFE7B8), text, a doha with a marigold left rule, a 2×2 link grid, and a Ram naam counter box. |
| **AudioCard** | Art thumb 150 px, title, meta, a play button + progress. |
| **FestivalCard** | Sindoor→maroon header with a big tithi/month and a small sub, body with title, description and a link. |
| **MapCard + HowToReach** | Map (embed) with a sindoor pin label and an "open in Google Maps" button; a list with icon tiles and distances; rule chips. |
| **Gallery** | Bento: 1 big (2 rows) + 4 small, rounded 16 px, captions on a dark translucent pill. |
| **ArticleCard** | Image 190 px, category (sindoor), title (head 20), excerpt, author + read time. |
| **FAQ** | 2-column cards, the question 600 17 px, a +/− in sindoor, the answer below. |
| **WhatsAppBand** | Green gradient band with an icon, a title (head 30, white), a sub and a white pill button. Floating WhatsApp FAB on all pages. |
| **Footer** | Brown; logo, about, 4 link columns, contact, a bottom bar with legal links + the disclaimer (official/independent) + trust/FSSAI numbers. |
| **LivePlayer** | 16:9 rounded video, red LIVE badge with a dot, viewer count pill, title + today's shringar line, then the aarti schedule list with bell toggles (reminders). |
| **DonationForm (mobile)** | Purpose chips (selected = maroon), amount grid 3×2 (selected = sindoor border + cream bg), inputs (name, PAN), WhatsApp opt-in checkbox, fixed bottom pay button. |

## 4. Screens
- **Home** (`reference/01`): TopStrip → Header → Hero (carousel 1.6fr + TodayCard 1fr) → Ticker → StatsBand → MantraStrip → Timings (2 cards) → Seva (4 cards) → RamDarbarBand → Path & bhajan (5 AudioCards) → Festivals (4) → Plan your visit (map + how to reach + rules) → Gallery → Articles (3) → FAQ (4) → WhatsAppBand → Footer. On mobile: hero 230 px, status, next aarti row with a countdown chip, a 4-icon quick-action row, the mantra strip, then sections stacked; bottom tab bar (होम, समय, **लाइव** raised centre button, पाठ, दान).
- **Path page** (`reference/02`): breadcrumb → header (art 320 px + title, description, meta chips, AudioBar) → 2 columns (verses + sticky sidebar: PathCounter, significance, other paths). Mobile: verses full-width, AudioBar docked.
- **Seva booking** (`reference/03`): breadcrumb → 2 columns: left (service header card with art + inclusions; steps 1–4: package, date, sankalp, add-ons), right sticky BookingSummary.
- **Live darshan** (mobile screen 02): LivePlayer + schedule with reminders.
- **Donation** (mobile screen 04).
- **Other pages** (same system): Darshan & aarti timings (full table + overrides calendar), About/history (article layout with a TOC), Festivals (calendar list + detail page), Yatra & stay (map + listing cards), Gallery (albums), Blog (list + article with related), FAQ, Contact (form + map), Ram Darbar hub, Ram naam lekhan (a writing page with a counter and certificate), Account (bookings, receipts).

## 5. Imagery rules
- **Only** Shri Hanuman ji and Shri Ram Darbar (Shri Ram, Mata Sita, Lakshman ji, Hanuman ji) as deity imagery, plus temple, diya, aarti, flag, gada, Sangam/ghat scenes.
- **Real darshan photos** (with the temple's permission) for the hero/today's shringar; **commissioned or AI art** (labelled "चित्र/कलाकृति") for Ram Darbar, path page covers and festival banners.
- Treat deity images with respect: never crop through the face or the feet of a deity awkwardly, never place them on the floor or at the bottom of a page next to shoes or ads, never use them in 404/joke states (use a diya or flag there), never distort or recolour them garishly, and never overlay text across the face.
- Use the gradient overlay (transparent → rgba(30,10,4,.85)) only at the bottom of hero images for text.
- Every image needs alt text in Hindi and English ("श्री हनुमान जी का दिव्य श्रृंगार दर्शन").

## 6. Content style
Simple, respectful Hindi (शुद्ध yet easy), short sentences, honorifics (श्री, जी, माता). Avoid fear-based or guaranteed-result claims. Times are written "6:30 PM" (or "सायं 6:30") consistently, dates as "24 नवंबर 2026", and prices as "₹ 2,100".

## 7. Accessibility & elderly-friendly UX
A−/A+ (3 steps) site-wide; minimum body 16 px on mobile; tap targets ≥ 48 px; high contrast; audio alternatives for paths; clear "मंदिर खुला/बंद" text (not colour alone); simple forms with large inputs; WhatsApp as a preferred channel.

## 8. Design acceptance
- [ ] `/dev/components` shows all §3 components in Hindi and English.
- [ ] Home, path and seva pages match the references at 1440 px; mobile screens at 390 px; no overflow at 360 px.
- [ ] The countdown and open/closed status update live; reduced motion is respected.
- [ ] All placeholders replaced by real photos/licensed art with alt text and credits.
