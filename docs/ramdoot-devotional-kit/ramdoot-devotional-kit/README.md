# Ramdoot — Shri Hanuman ji & Ram Darbar Devotional Portal · Dev Kit

Reference analysed: https://www.shribadehanumanji.com/ (structure and features only; no content, photos or branding copied).

## Files
| File | What |
|---|---|
| `PRD.md` | Full product requirements: reference analysis, compliance, modules, data model, flows, milestones M0–M9 |
| `FEATURE_LIST.md` | Every feature tagged Reference/Extra and P0/P1/P2 |
| `DESIGN.md` | Design system: tokens, type, components, screens, imagery rules |
| `DIAGRAMS.md` | Mermaid: sitemap, seva booking sequence, Chalisa flow, architecture, ER |
| `BRAND_GUIDE.md` | Name options, logo concept + prompt, colours, fonts, voice, do/don't |
| `REFERENCE_PARITY.md` | Page-by-page checklist: every element of the reference site → where it is in this kit (100% coverage) |
| `GRAPHICS_PROMPTS.md` | 147 complete image prompts (Hanuman ji + Ram Darbar only): heroes, leela art, cut-outs, backgrounds, festivals, paath covers, social, UI, wallpapers + placement map |
| `reference/*.png` | UI reference renders: 01 home, 02 Chalisa, 03 seva booking, 04 mobile, 05 sitemap, 06 aarti collection, 07 home extra sections, 08 festivals · gallery · blog · contact · FAQ |
| `reference/prototype/` | Static HTML/CSS of those screens (open `home.html` in a browser) |

## Start in Claude Code (VS Code)
1. Put this folder at the root of an empty project as `/docs`.
2. First prompt:
```
Read docs/README.md, docs/PRD.md, docs/DESIGN.md, docs/BRAND_GUIDE.md and docs/DIAGRAMS.md.
Look at docs/reference/*.png and docs/reference/prototype/*.html as the visual target.
Set up Next.js (App Router, TypeScript, Tailwind, shadcn/ui) with the tokens from DESIGN.md and the fonts
Noto Serif Devanagari, Tiro Devanagari Hindi and Mukta. Keep the brand name configurable in lib/site.ts (default "रामदूत").
Use docs/REFERENCE_PARITY.md as the checklist so every page and widget of the reference exists.
Then do milestone M0 and M1 from PRD.md, and stop for my review.
```
3. Continue one milestone at a time (M2…M9) as listed in PRD.md.
4. Generate images with `GRAPHICS_PROMPTS.md` and save them using the paths in its section 11.

## Before launch, confirm these
- Is this the official temple site (needs written authorisation) or an independent devotional portal (show the disclaimer)?
- Trust registration, 80G, FCRA before accepting donations; FSSAI before selling prasad.
- Bhajan audio rights; use own recordings or licensed tracks only.
- Final brand name and logo (currently a placeholder).
