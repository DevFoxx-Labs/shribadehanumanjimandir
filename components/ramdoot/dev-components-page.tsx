import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ComponentGallery } from "@/components/ramdoot/component-gallery";
import { RamdootShell } from "@/components/ramdoot/shell";
import { localeAlternates, ogLocale, type Locale } from "@/lib/i18n";
import { devPagesEnabled } from "@/lib/site";

const PATH = "/dev/components";

/** Shared by app/dev/components (hi) and app/en/dev/components (en). */
export function devComponentsMetadata(locale: Locale): Metadata {
  return {
    title: locale === "hi" ? "घटक सूची (डेवलपर)" : "Component gallery (developer)",
    description: locale === "hi" ? "रामदूत डिज़ाइन सिस्टम के सभी घटक।" : "Every component of the Ramdoot design system.",
    alternates: localeAlternates(locale, PATH),
    openGraph: { locale: ogLocale[locale] },
    // Developer page: never indexed (also disallowed in robots.txt).
    robots: { index: false, follow: false },
  };
}

export function DevComponentsPage({ locale }: { locale: Locale }) {
  // Fail closed: production builds 404 unless ENABLE_DEV_PAGES=true.
  if (!devPagesEnabled()) notFound();
  return (
    <RamdootShell locale={locale}>
      <ComponentGallery locale={locale} path={PATH} />
    </RamdootShell>
  );
}
