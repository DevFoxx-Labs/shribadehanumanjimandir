/**
 * Builds the site-wide share image (known-gaps #3): app/opengraph-image.jpg and
 * app/twitter-image.jpg (1200 × 630) plus their alt texts. Run after a brand or art change:
 *   node --import ./scripts/node/register.mjs scripts/make-og-image.mjs
 * Text is shaped by sharp's Pango + HarfBuzz with the self-hosted Mukta font, so Devanagari
 * conjuncts and matras render correctly (satori can't shape them). The art is shown whole
 * ("contain", never cropped through the face) and labelled "कलाकृति" (kit DESIGN §5).
 * Names come from lib/site.ts only.
 */
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import { brand } from "../lib/site.ts";

const root = fileURLToPath(new URL("..", import.meta.url));
const W = 1200;
const H = 630;
const bold = `${root}assets/fonts/mukta/Mukta-Bold.ttf`;
const regular = `${root}assets/fonts/mukta/Mukta-Regular.ttf`;
const colors = { maroon: "#6e1e14", maroonDark: "#4a120b", gold: "#c8962e", goldLight: "#e9c77b", cream: "#fbf4e8" };
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

async function text(markup, fontfile, font, width) {
  const buf = await sharp({ text: { text: markup, fontfile, font, width, rgba: true, dpi: 72, wrap: "word" } }).png().toBuffer();
  return { buf, meta: await sharp(buf).metadata() };
}

const artH = H - 60;
const resized = await sharp(`${root}assets/ramdoot/art/blessing-namaste.webp`).resize({ height: artH, fit: "inside" }).toBuffer();
const artMeta = await sharp(resized).metadata();
const corners = Buffer.from(`<svg width="${artMeta.width}" height="${artMeta.height}"><rect width="${artMeta.width}" height="${artMeta.height}" rx="12" fill="#fff"/></svg>`);
const art = await sharp(resized).composite([{ input: corners, blend: "dest-in" }]).png().toBuffer();
const artLeft = W - artMeta.width - 40;
const frame = Buffer.from(
  `<svg width="${artMeta.width + 8}" height="${artH + 8}"><rect x="1" y="1" width="${artMeta.width + 6}" height="${artH + 6}" rx="14" fill="none" stroke="${colors.gold}" stroke-width="2"/></svg>`,
);

const textW = artLeft - 120;
const invocation = await text(`<span foreground="${colors.goldLight}">${esc(brand.invocation.hi)}</span>`, regular, "Mukta 30", textW);
const nameHi = await text(`<span foreground="${colors.cream}">${esc(brand.name.hi)}</span>`, bold, "Mukta Bold 76", textW);
const tagHi = await text(`<span foreground="${colors.goldLight}">${esc(brand.tagline.hi)}</span>`, regular, "Mukta 38", textW);
const nameEn = await text(`<span foreground="${colors.cream}">${esc(brand.name.en)} · ${esc(brand.shortTagline.en)}</span>`, regular, "Mukta 30", textW);
const label = await text(`<span foreground="${colors.cream}">कलाकृति</span>`, regular, "Mukta 20", 200);

const blocks = [invocation, nameHi, tagHi, nameEn];
const gaps = [18, 10, 34];
const total = blocks.reduce((n, b) => n + b.meta.height, 0) + gaps.reduce((a, b) => a + b, 0);
let y = Math.round((H - total) / 2);
const layers = [];
blocks.forEach((b, i) => {
  layers.push({ input: b.buf, left: 70, top: y });
  y += b.meta.height + (gaps[i] ?? 0);
});

const background = Buffer.from(
  `<svg width="${W}" height="${H}"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${colors.maroon}"/><stop offset="1" stop-color="${colors.maroonDark}"/></linearGradient></defs>` +
    `<rect width="${W}" height="${H}" fill="url(#g)"/><rect x="70" y="${H - 64}" width="120" height="4" rx="2" fill="${colors.gold}"/></svg>`,
);

const out = await sharp(background)
  .composite([
    ...layers,
    { input: art, left: artLeft, top: 30 },
    { input: frame, left: artLeft - 4, top: 26 },
    { input: label.buf, left: artLeft + artMeta.width - label.meta.width - 14, top: 30 + artH - label.meta.height - 10 },
  ])
  .jpeg({ quality: 84, mozjpeg: true })
  .toBuffer();

const alt = `${brand.name.hi} — ${brand.name.en}, ${brand.shortTagline.en}. Shri Hanuman ji with folded hands in pranam (artwork)`; // = art.blessingNamaste.alt.en (art.ts imports images, so it is not loaded here)
for (const name of ["opengraph-image", "twitter-image"]) {
  writeFileSync(`${root}app/${name}.jpg`, out);
  writeFileSync(`${root}app/${name}.alt.txt`, alt);
}
console.log(`app/opengraph-image.jpg + app/twitter-image.jpg: ${W}×${H}, ${(out.length / 1024).toFixed(0)} KB`);
