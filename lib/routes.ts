/**
 * Routes (PRD GLB-02 nav, home design 2026-12-20). `ready: false` = the page is built in a
 * later phase; NavLink renders it as non-linked, aria-disabled text (dimmed, "जल्द आ रहा है"
 * tooltip) instead of a dead link. Flip to true in the phase that ships the page
 * (docs/portal/03-IMPLEMENTATION-PLAN.md); the sitemap and llms.txt then list it automatically.
 */
import type { Locale, Localized } from "@/lib/i18n";
import { brand } from "@/lib/site";
import type { Messages } from "@/messages/hi";

export type RouteKey = keyof Messages["nav"];
export type Feature = keyof typeof brand.features;

export const routes: Record<RouteKey, { path: string; ready: boolean }> = {
  home: { path: "/", ready: true },
  about: { path: "/parichay", ready: true },
  darshan: { path: "/darshan", ready: true },
  path: { path: "/path", ready: true },
  seva: { path: "/seva", ready: true },
  offerings: { path: "/online-seva", ready: false },
  prasad: { path: "/prasad", ready: true },
  utsav: { path: "/utsav", ready: true },
  articles: { path: "/lekh", ready: true },
  yatra: { path: "/yatra", ready: true },
  gallery: { path: "/gallery", ready: true },
  faq: { path: "/prashn", ready: true },
  contact: { path: "/sampark", ready: true },
  ramDarbar: { path: "/ram-darbar", ready: true },
  timings: { path: "/darshan", ready: true },
  live: { path: "/live", ready: true },
  daan: { path: "/daan", ready: true },
  ramNaam: { path: "/ram-naam", ready: true },
  karyakram: { path: "/karyakram", ready: true },
  paardarshita: { path: "/paardarshita", ready: true },
};

/**
 * Routes that belong to a switchable module (CLAUDE.md "Module switches"): the route is on only
 * when at least one listed module is on. A switched-off module's route is removed from every
 * surface (NavLink renders nothing, nav lists, sitemap and llms.txt skip it), never shown disabled.
 */
const routeModules: Partial<Record<RouteKey, Feature[]>> = {
  daan: ["donations"],
  prasad: ["prasadShop"],
  live: ["liveDarshan"],
  ramNaam: ["ramNaam"],
  karyakram: ["events"],
  paardarshita: ["transparency"],
  offerings: ["sevaBooking", "donations", "prasadShop", "liveDarshan"],
};

/** True unless the route belongs to a module that is switched off (fail closed: brand.features). */
export function routeOn(key: RouteKey): boolean {
  const modules = routeModules[key];
  return !modules || modules.some((f) => brand.features[f] === true);
}

/** True when the feature is switched on (exactly `true`). */
export function featureOn(feature: Feature | undefined): boolean {
  return feature === undefined || brand.features[feature] === true;
}

/** Paths of built, switched-on pages (sitemap, llms.txt). */
export function publicPaths(): string[] {
  return [...new Set((Object.keys(routes) as RouteKey[]).filter((k) => routes[k].ready && routeOn(k)).map((k) => routes[k].path))];
}

/** Header order (home design): Home · About · Darshan · Puja & Seva · Online Offerings · Visitor Guide · Gallery. */
export const headerNav: RouteKey[] = (["home", "about", "darshan", "seva", "offerings", "yatra", "gallery"] as RouteKey[]).filter(routeOn);

/** Mobile bottom tab bar (DESIGN §4): होम, समय, लाइव (raised centre), पाठ, दान. */
export const tabNav: RouteKey[] = (["home", "timings", "live", "path", "daan"] as RouteKey[]).filter(routeOn);

type FooterLink = { label: Localized<string>; route: RouteKey; hash?: string };

/** Footer link columns (home design): one definition for the site chrome and the component gallery. */
const footerLinks = {
  quick: [
    { label: { hi: "मंदिर परिचय", en: "About the Temple" }, route: "about" },
    { label: { hi: "मंदिर का इतिहास", en: "Temple History" }, route: "about", hash: "itihas" },
    { label: { hi: "पूजा व सेवा", en: "Puja & Seva" }, route: "seva" },
    { label: { hi: "यात्री मार्गदर्शिका", en: "Visitor Guide" }, route: "yatra" },
    { label: { hi: "सामान्य प्रश्न", en: "FAQs" }, route: "faq" },
    { label: { hi: "संपर्क", en: "Contact" }, route: "contact" },
  ],
  explore: [
    { label: { hi: "ऑनलाइन सेवा", en: "Online Offerings" }, route: "offerings" },
    { label: { hi: "लाइव दर्शन", en: "Live Darshan" }, route: "live" },
    { label: { hi: "प्रयागराज दर्शन", en: "Explore Prayagraj" }, route: "yatra", hash: "nearby" },
    { label: { hi: "गैलरी", en: "Gallery" }, route: "gallery" },
    { label: { hi: "उत्सव", en: "Festivals" }, route: "utsav" },
    { label: { hi: "राम दरबार", en: "Ram Darbar" }, route: "ramDarbar" },
    { label: { hi: "लेख", en: "Articles" }, route: "articles" },
    { label: { hi: "दान का हिसाब", en: "Donation Figures" }, route: "paardarshita" },
  ],
} satisfies Record<"quick" | "explore", FooterLink[]>;

export function footerColumns(locale: Locale, m: Messages) {
  const col = (title: string, links: FooterLink[]) => ({ title, links: links.filter((l) => routeOn(l.route)).map((l) => ({ label: l.label[locale], route: l.route, hash: l.hash })) });
  return [col(m.footer.quickLinks, footerLinks.quick), col(m.footer.exploreMore, footerLinks.explore)];
}
