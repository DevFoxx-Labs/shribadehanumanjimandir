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
    },
    twitter: { card: "summary_large_image", title: fullTitle, description },
  };
}

/** Absolute URL for structured data, sitemap and llms.txt. */
export function absUrl(path = "/"): string {
  return `${brand.url}${path === "/" ? "" : path}`;
}
