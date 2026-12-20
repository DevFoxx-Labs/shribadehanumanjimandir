import { Mukta, Noto_Serif_Devanagari, Tiro_Devanagari_Hindi } from "next/font/google";

/*
 * Ramdoot fonts (DESIGN.md §2.2). next/font downloads them at build time and
 * serves them from our own origin — no request to Google at runtime (CSP font-src 'self').
 * Only the devanagari + latin subsets: ₹ (U+20B9) is inside Google's devanagari range,
 * so no latin-ext file is pulled in.
 * Applied by components/ramdoot/shell.tsx, so only Ramdoot pages preload them.
 */

export const notoSerifDeva = Noto_Serif_Devanagari({
  variable: "--font-noto-serif-deva",
  subsets: ["devanagari", "latin"],
  weight: ["600", "700"],
  display: "swap",
});

export const tiro = Tiro_Devanagari_Hindi({
  variable: "--font-tiro",
  subsets: ["devanagari", "latin"],
  weight: "400",
  display: "swap",
  preload: false, // verses / mantras only
});

export const mukta = Mukta({
  variable: "--font-mukta",
  subsets: ["devanagari", "latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

export const ramdootFontVars = `${notoSerifDeva.variable} ${tiro.variable} ${mukta.variable}`;
