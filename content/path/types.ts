import type { Localized } from "@/lib/i18n";

type L = Localized<string>;

/** One recitation text for /path/[slug] (PRD PATH-01/02). */
export type PathText = {
  slug: string;
  title: L;
  author: L;
  /** Meta description. */
  description: L;
  intro: L;
  verses: { kind: L; lines: readonly string[]; meaning: L }[];
  /** पाठ विधि (PAR-32), 3 short steps. */
  vidhi: L[];
};
