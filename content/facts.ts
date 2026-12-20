/**
 * Fact registry (PRD v2 §12 "no conflicting facts", Plan A4): the ONE place for every temple
 * fact a page shows (contact, location, office hours, distances). Components read facts from
 * here; tests/facts.test.mjs fails if a component hard-codes a time, distance or phone number.
 * Darshan and aarti times are not here: they come from the timings engine (lib/timings.ts).
 *
 * `null` = not yet confirmed by the temple office. Never fill a value from another website
 * (the reference site contradicts itself); the owner confirms each one (docs/owner-todo.md).
 * Unconfirmed values render as a visible "[… — पुष्टि बाकी]" placeholder via `factText`.
 */
import type { Localized, Locale } from "@/lib/i18n";
import { brand, type Fact } from "@/lib/site";

type Bi = Localized<string>;

export type Distance = {
  id: string;
  /** Where from, in both languages. */
  from: Bi;
  /** Road distance in km; null until confirmed. */
  km: number | null;
  /** Typical travel time, e.g. { hi: "15–20 मिनट", en: "15–20 min" }; null until confirmed. */
  travel: Bi | null;
};

export type Facility = {
  id: string;
  label: Bi;
  /** Short detail, e.g. { hi: "सीमित", en: "limited" }. */
  detail?: Bi;
  /** true = confirmed available · false = confirmed not available (hidden) · null = not confirmed yet (shown with a placeholder tag). */
  available: boolean | null;
};

export const facts = {
  /** Env-backed business facts (lib/site.ts), re-exported so pages have one import. */
  contact: brand.contact,
  /** Short location line for cards (from the owner's home design); the full postal address is env (contact.address). */
  area: { hi: "त्रिवेणी संगम के पास, प्रयागराज, उत्तर प्रदेश", en: "Near Triveni Sangam, Prayagraj, Uttar Pradesh" } as Bi,
  /** WGS84 coordinates of the temple entrance; null until confirmed (used for maps + JSON-LD geo). */
  geo: null as { lat: number; lng: number } | null,
  /** Temple office hours for receipts and help, e.g. { hi: "प्रातः 9 से सायं 6 बजे", en: "9 AM – 6 PM" }. */
  officeHours: null as Bi | null,
  distances: [
    { id: "prayagraj-junction", from: { hi: "प्रयागराज जंक्शन रेलवे स्टेशन", en: "Prayagraj Junction railway station" }, km: null, travel: null },
    { id: "prayagraj-sangam-station", from: { hi: "प्रयागराज संगम रेलवे स्टेशन", en: "Prayagraj Sangam railway station" }, km: null, travel: null },
    { id: "airport", from: { hi: "प्रयागराज हवाई अड्डा (बमरौली)", en: "Prayagraj Airport (Bamrauli)" }, km: null, travel: null },
    { id: "civil-lines-bus", from: { hi: "सिविल लाइंस बस स्टैंड", en: "Civil Lines bus stand" }, km: null, travel: null },
  ] satisfies Distance[],
  /** Facilities for devotees (owner's Visitor Guide design); each one needs the temple office's confirmation. */
  facilities: [
    { id: "water", label: { hi: "पेयजल", en: "Drinking water" }, available: null },
    { id: "footwear", label: { hi: "जूता/सामान घर", en: "Footwear & cloak room" }, available: null },
    { id: "parking", label: { hi: "पार्किंग (निकट)", en: "Parking (nearby)" }, available: null },
    { id: "access", label: { hi: "दिव्यांग सुगमता", en: "Divyang accessibility" }, available: null },
    { id: "toilets", label: { hi: "स्वच्छ शौचालय", en: "Clean toilets" }, available: null },
    { id: "first-aid", label: { hi: "प्राथमिक चिकित्सा", en: "First aid" }, available: null },
  ] satisfies Facility[],
} as const;

/** "पुष्टि बाकी" / "to be confirmed" tag for a fact that isn't confirmed yet. */
export const unconfirmedTag: Bi = { hi: "पुष्टि बाकी", en: "to be confirmed" };

/** A fact for display: its value, or the visible placeholder when it isn't confirmed yet. */
export function factText(value: Bi | Fact | null, locale: Locale, what: Bi): string {
  if (value === null) return locale === "hi" ? `[${what.hi} — पुष्टि बाकी]` : `[${what.en} — to be confirmed]`;
  return value[locale];
}

/** "7 किमी" / "7 km", or the placeholder. */
export function distanceText(d: Distance, locale: Locale): string {
  if (d.km === null) return factText(null, locale, { hi: "दूरी", en: "Distance" });
  const km = d.km.toLocaleString("en-IN");
  return locale === "hi" ? `${km} किमी` : `${km} km`;
}
