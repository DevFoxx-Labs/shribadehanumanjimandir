import type { MetadataRoute } from "next";
import { localePath } from "@/lib/i18n";
import { sitePaths } from "@/lib/page-index";
import { absUrl } from "@/lib/seo";
import { brand } from "@/lib/site";

/**
 * Every built public page (lib/page-index.ts: ready routes, their detail pages, legal notices), in Hindi and English,
 * each with hreflang alternates. A page enters the sitemap when its route is flipped to ready.
 */
export default function sitemap(): MetadataRoute.Sitemap {
  const paths = sitePaths();
  return paths.flatMap((path) => {
    const languages = { "hi-IN": absUrl(localePath("hi", path)), "en-IN": absUrl(localePath("en", path)) };
    return [
      { url: languages["hi-IN"], lastModified: brand.contentUpdated, alternates: { languages }, priority: path === "/" ? 1 : 0.8 },
      { url: languages["en-IN"], lastModified: brand.contentUpdated, alternates: { languages }, priority: path === "/" ? 0.9 : 0.7 },
    ];
  });
}
