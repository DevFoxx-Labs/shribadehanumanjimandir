import type { Metadata } from "next";
import { Discover } from "@/components/home/discover";
import { ExplorePrayagraj } from "@/components/home/explore-prayagraj";
import { GalleryStrip } from "@/components/home/gallery-strip";
import { HomeHero } from "@/components/home/hero";
import { OnlineOfferings } from "@/components/home/online-offerings";
import { PlanDarshan } from "@/components/home/plan-darshan";
import { QuickBar } from "@/components/home/quick-bar";
import { SevaBand } from "@/components/home/seva-band";
import { VisitorGuide } from "@/components/home/visitor-guide";
import { SitePage } from "@/components/ramdoot/site-page";
import { graph, JsonLd, templeSchema, websiteSchema } from "@/components/seo/json-ld";
import { getTimingConfig } from "@/lib/data/public";
import { getMessages, type Locale } from "@/lib/i18n";
import { pageMeta } from "@/lib/seo";
import { brand } from "@/lib/site";

/** Shared by app/page.tsx (hi) and app/en/page.tsx (en). */
export function homeMetadata(locale: Locale): Metadata {
  return pageMeta({ locale, path: "/", description: brand.seo.description[locale] });
}

/**
 * Home (Plan B1, owner's home design 2026-12-20): hero → quick actions → discover → plan darshan →
 * puja & seva → online offerings (switched-on modules only) → Prayagraj → visitor guide → gallery.
 * Copy lives in content/temple/home.ts, times in content/temple/timings.ts.
 */
export async function HomePage({ locale }: { locale: Locale }) {
  const config = await getTimingConfig();
  const m = getMessages(locale);
  return (
    <SitePage locale={locale} path="/" active="home">
      <JsonLd data={graph(websiteSchema(locale), templeSchema(locale, config))} />
      <HomeHero locale={locale} m={m} />
      <QuickBar locale={locale} m={m} />
      <Discover locale={locale} m={m} />
      <PlanDarshan locale={locale} />
      <SevaBand locale={locale} m={m} />
      <OnlineOfferings locale={locale} m={m} />
      <ExplorePrayagraj locale={locale} m={m} />
      <VisitorGuide locale={locale} m={m} />
      <GalleryStrip locale={locale} m={m} />
    </SitePage>
  );
}
