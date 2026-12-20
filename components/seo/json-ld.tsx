import { facts } from "@/content/facts";
import { templeTimings } from "@/content/temple/timings";
import { localePath, type Locale } from "@/lib/i18n";
import { openingHoursSpec, type TimingConfig } from "@/lib/timings";
import { absUrl } from "@/lib/seo";
import { brand } from "@/lib/site";

/**
 * Renders schema.org JSON-LD. Serialised with `<`, `>` and `&` hex-escaped so no value can
 * close the script tag (security rule: JSON in <script> is escaped). Server-rendered.
 * `templeSchema` gives the HinduTemple node with opening hours from the timings config.
 */
export function JsonLd({ data }: { data: Record<string, unknown> | Record<string, unknown>[] }) {
  const json = JSON.stringify(data).replace(/</g, "\\u003c").replace(/>/g, "\\u003e").replace(/&/g, "\\u0026");
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: json }} />;
}

const SITE_ID = `${brand.url}/#website`;

export function websiteSchema(locale: Locale) {
  return {
    "@type": "WebSite",
    "@id": SITE_ID,
    url: absUrl("/"),
    name: brand.name[locale],
    description: brand.seo.description[locale],
    inLanguage: ["hi-IN", "en-IN"],
  };
}

export function breadcrumbSchema(items: { name: string; path: string }[]) {
  return {
    "@type": "BreadcrumbList",
    itemListElement: items.map((it, i) => ({ "@type": "ListItem", position: i + 1, name: it.name, item: absUrl(it.path) })),
  };
}

/** WebSite + BreadcrumbList (+ any extra nodes) for an inner page. `crumbs` are paths without the locale prefix. */
export function pageGraph(locale: Locale, homeName: string, crumbs: { name: string; path: string }[], ...extra: Record<string, unknown>[]) {
  const trail = [{ name: homeName, path: "/" }, ...crumbs].map((c) => ({ name: c.name, path: localePath(locale, c.path) }));
  return graph(websiteSchema(locale), breadcrumbSchema(trail), ...extra);
}

/** HinduTemple (Plan B8). Address, phone and geo only when confirmed (never a placeholder). */
export function templeSchema(locale: Locale, config: TimingConfig = templeTimings) {
  const c = brand.contact;
  return {
    "@type": "HinduTemple",
    "@id": `${brand.url}/#temple`,
    name: brand.name[locale],
    url: absUrl(localePath(locale, "/")),
    description: brand.seo.description[locale],
    openingHoursSpecification: openingHoursSpec(config),
    publicAccess: true,
    isAccessibleForFree: true,
    address: c.address.isPlaceholder
      ? { "@type": "PostalAddress", addressLocality: "Prayagraj", addressRegion: "Uttar Pradesh", addressCountry: "IN" }
      : { "@type": "PostalAddress", streetAddress: c.address[locale], addressLocality: "Prayagraj", addressRegion: "Uttar Pradesh", addressCountry: "IN" },
    ...(c.phone.isPlaceholder ? {} : { telephone: c.phone.en }),
    ...(facts.geo ? { geo: { "@type": "GeoCoordinates", latitude: facts.geo.lat, longitude: facts.geo.lng } } : {}),
    ...(c.mapsUrl ? { hasMap: c.mapsUrl } : {}),
  };
}

export function graph(...nodes: Record<string, unknown>[]) {
  return { "@context": "https://schema.org", "@graph": nodes };
}
