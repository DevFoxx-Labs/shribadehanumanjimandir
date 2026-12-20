/**
 * Artwork registry. Sources: the owner's AI artworks in public/images/*.png (originals),
 * converted to WebP in assets/ramdoot/art/ (≤ 1672 px, q80) so next/image can serve
 * AVIF/WebP srcsets. Every piece is AI art, so it is labelled "कलाकृति" on screen
 * (DESIGN.md §5) and has Hindi + English alt text.
 * `focus` = object-position that keeps the face in frame when the slot crops (§5: never crop
 * through the face).
 */
import type { StaticImageData } from "next/image";
import abhayaGlow from "@/assets/ramdoot/art/abhaya-glow.webp";
import abhayaStorm from "@/assets/ramdoot/art/abhaya-storm.webp";
import blessingNamaste from "@/assets/ramdoot/art/blessing-namaste.webp";
import heroStormyPeaks from "@/assets/ramdoot/art/hero-stormy-peaks.webp";
import meditating from "@/assets/ramdoot/art/meditating.webp";
import sereneStanding from "@/assets/ramdoot/art/serene-standing.webp";
import warriorGadaRaised from "@/assets/ramdoot/art/warrior-gada-raised.webp";
import warriorGadaShoulder from "@/assets/ramdoot/art/warrior-gada-shoulder.webp";
import type { Localized } from "@/lib/i18n";

export type ArtPiece = { src: StaticImageData; alt: Localized<string>; focus: string };

export const art = {
  heroStormyPeaks: {
    src: heroStormyPeaks,
    alt: { hi: "पर्वत शिखर पर गदा के साथ खड़े श्री हनुमान जी, पीछे घिरे बादल (कलाकृति)", en: "Shri Hanuman ji standing with his gada on a mountain peak under storm clouds (artwork)" },
    focus: "80% 30%",
  },
  blessingNamaste: {
    src: blessingNamaste,
    alt: { hi: "हाथ जोड़े प्रणाम मुद्रा में श्री हनुमान जी (कलाकृति)", en: "Shri Hanuman ji with folded hands in pranam (artwork)" },
    focus: "50% 18%",
  },
  warriorGadaShoulder: {
    src: warriorGadaShoulder,
    alt: { hi: "कंधे पर गदा धारण किए श्री हनुमान जी (कलाकृति)", en: "Shri Hanuman ji with the gada on his shoulder (artwork)" },
    focus: "50% 15%",
  },
  warriorGadaRaised: {
    src: warriorGadaRaised,
    alt: { hi: "वीर मुद्रा में गदा उठाए श्री हनुमान जी (कलाकृति)", en: "Shri Hanuman ji in a heroic stance, gada raised (artwork)" },
    focus: "50% 15%",
  },
  abhayaGlow: {
    src: abhayaGlow,
    alt: { hi: "अभय मुद्रा में आशीर्वाद देते श्री हनुमान जी, दिव्य आभा (कलाकृति)", en: "Shri Hanuman ji giving blessings in abhaya mudra, with a divine glow (artwork)" },
    focus: "50% 15%",
  },
  meditating: {
    src: meditating,
    alt: { hi: "ध्यानमग्न श्री हनुमान जी, पास में गदा (कलाकृति)", en: "Shri Hanuman ji in meditation, his gada beside him (artwork)" },
    focus: "50% 20%",
  },
  abhayaStorm: {
    src: abhayaStorm,
    alt: { hi: "गदा पर हाथ रखे, आशीर्वाद देते श्री हनुमान जी (कलाकृति)", en: "Shri Hanuman ji blessing devotees, one hand on his gada (artwork)" },
    focus: "50% 18%",
  },
  sereneStanding: {
    src: sereneStanding,
    alt: { hi: "शांत भाव में गदा के साथ खड़े श्री हनुमान जी (कलाकृति)", en: "Shri Hanuman ji standing serenely with his gada (artwork)" },
    focus: "50% 15%",
  },
} satisfies Record<string, ArtPiece>;

export type ArtId = keyof typeof art;
