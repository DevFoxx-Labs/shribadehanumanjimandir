import type { Metadata } from "next";
import { localeAlternates, localePath, ogLocale, type Locale } from "@/lib/i18n";
import { brand } from "@/lib/site";

type PageMetaInput = {
  locale: Locale;
  /** Path without the locale prefix, e.g. "/darshan". The English URL is derived ("/en/darshan"). */
  path: string;
  /** Page title without the brand; omit on the home page to use the brand's SEO title. */
  title?: string;
  description: string;
};

/**
 * One place that builds per-page metadata: own canonical, og:url (= canonical), title,
 * description, hreflang hi-IN / en-IN / x-default (Hindi), og:locale. Never set
 * openGraph.url in a layout: every page passes its own path here.
 */
/**
 * The site-wide share image (app/opengraph-image.jpg, from scripts/make-og-image.mjs). A page's
 * own `openGraph` replaces the inherited file image, so every page names it here.
 */
const shareImage = (locale: Locale, file: "opengraph-image" | "twitter-image") => ({
  url: `/${file}.jpg`,
  width: 1200,
  height: 630,
  type: "image/jpeg",
  alt: `${brand.name[locale]}, ${brand.shortTagline[locale]}`,
});

export function pageMeta({ locale, path, title, description }: PageMetaInput): Metadata {
  // `absolute` so English pages carry the English brand name (the root template is Hindi).
  const fullTitle = title ? `${title} · ${brand.name[locale]}` : brand.seo.title[locale];
  return {
    title: { absolute: fullTitle },
    description,
    alternates: localeAlternates(locale, path),
    openGraph: {
      type: "website",
      siteName: brand.name[locale],
      locale: ogLocale[locale],
      alternateLocale: [ogLocale[locale === "hi" ? "en" : "hi"]],
      url: localePath(locale, path),
      title: fullTitle,
      description,
      images: [shareImage(locale, "opengraph-image")],
    },
    twitter: { card: "summary_large_image", title: fullTitle, description, images: [shareImage(locale, "twitter-image")] },
  };
}

/** Absolute URL for structured data, sitemap and llms.txt. */
export function absUrl(path = "/"): string {
  return `${brand.url}${path === "/" ? "" : path}`;
}
