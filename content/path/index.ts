/**
 * The path library (PRD PATH-01). `texts` have full text and a page at /path/[slug]; `upcoming`
 * are listed without a link until their text is added and proofread (no dead links).
 */
import { hanumanAarti } from "@/content/path/hanuman-aarti";
import { hanumanChalisa } from "@/content/path/hanuman-chalisa";
import type { PathText } from "@/content/path/types";
import type { Localized } from "@/lib/i18n";

export const pathTexts: PathText[] = [hanumanChalisa, hanumanAarti];

export function pathBySlug(slug: string): PathText | undefined {
  return pathTexts.find((t) => t.slug === slug);
}

export const upcomingPaths: Localized<string>[] = [
  { hi: "बजरंग बाण", en: "Bajrang Baan" },
  { hi: "संकटमोचन हनुमानाष्टक", en: "Sankatmochan Hanuman Ashtak" },
  { hi: "सुंदरकांड (अध्याय-वार)", en: "Sundarkand (chapter-wise)" },
  { hi: "श्री रामचंद्र कृपालु भजु मन", en: "Shri Ramchandra Kripalu" },
  { hi: "राम रक्षा स्तोत्र", en: "Ram Raksha Stotra" },
];

export const pathPage = {
  meta: {
    title: { hi: "पाठ व स्तुति", en: "Path & Stuti" },
    description: {
      hi: "श्री हनुमान चालीसा, हनुमान जी की आरती और अन्य पाठ, सरल हिंदी व अंग्रेज़ी अर्थ के साथ; पढ़ने का आकार, रात्रि मोड और पाठ-संकल्प गिनती।",
      en: "Shri Hanuman Chalisa, the Hanuman ji aarti and more, with simple Hindi and English meanings, adjustable text size, night mode and a path counter.",
    },
  },
  hero: {
    title: { hi: "पाठ व स्तुति", en: "Path & Stuti" },
    lead: { hi: "हनुमान जी के पावन पाठ, हर पंक्ति के सरल अर्थ के साथ।", en: "Sacred recitations of Hanuman ji, with a simple meaning for every line." },
  },
  read: { hi: "पाठ पढ़ें", en: "Read" },
  verses: { hi: "पद", en: "verses" },
  upcomingTitle: { hi: "जल्द उपलब्ध", en: "Coming soon" },
  upcomingNote: { hi: "हर पाठ पंडित जी द्वारा जाँच के बाद ही जोड़ा जाता है।", en: "Each text is added only after a pandit has checked it." },
  reader: {
    vidhi: { hi: "पाठ विधि", en: "How to recite" },
    counterTitle: { hi: "पाठ संकल्प", en: "Path sankalp" },
    goal: { hi: "लक्ष्य", en: "Goal" },
    by: { hi: "रचना", en: "By" },
    otherTexts: { hi: "अन्य पाठ", en: "Other texts" },
    aartiCta: { title: { hi: "आज की आरती", en: "Today's aarti" }, lead: { hi: "मंदिर में मंगला व संध्या आरती का समय देखें।", en: "See the temple's Mangala and Sandhya aarti times." }, button: { hi: "आरती समय", en: "Aarti timings" } },
  },
};
