import type { Metadata } from "next";
import { OrnateHeading } from "@/components/ramdoot/ornate-heading";
import { Invocation } from "@/components/ramdoot/page-blocks";
import { SitePage } from "@/components/ramdoot/site-page";
import { JsonLd, pageGraph } from "@/components/seo/json-ld";
import { RamNaamLekhan } from "@/components/ramnaam/lekhan";
import { ramNaamText as t } from "@/content/temple/ram-naam";
import { getRamNaamPages } from "@/lib/data/public";
import { getMessages, type Locale } from "@/lib/i18n";
import { pageMeta } from "@/lib/seo";
import { commerceReady } from "@/lib/site";

const PATH = "/ram-naam";

export function ramNaamMetadata(locale: Locale): Metadata {
  return pageMeta({ locale, path: PATH, title: t.meta.title[locale], description: t.meta.description[locale] });
}

/**
 * राम नाम लेखन (Plan I, PRD RAM-02). Static: the site total comes from a cached getter (falls
 * back to hidden without a database); writing happens in the browser, a full page is counted by
 * a server action with proof-of-work. 404 unless FEATURE_RAM_NAAM + DB + key (proxy.ts).
 */
export async function RamNaamPage({ locale }: { locale: Locale }) {
  const m = getMessages(locale);
  const pages = await getRamNaamPages();
  const crumbs = [{ name: t.meta.title[locale], path: PATH }];
  return (
    <SitePage locale={locale} path={PATH}>
      <JsonLd data={pageGraph(locale, m.nav.home, crumbs)} />
      <section className="bg-linear-to-b from-maroon-dark to-brown px-4 py-9 text-center text-on-dark sm:py-12">
        <h1 className="font-head text-[32px] font-bold text-gold-light sm:text-[42px]">{t.hero.title[locale]}</h1>
        <p className="mx-auto mt-2 max-w-[560px] text-[16px] leading-[1.6]">{t.hero.lead[locale]}</p>
      </section>
      <div className="mx-auto grid w-full max-w-[720px] gap-6 px-4 py-8">
        <OrnateHeading title={t.meta.title[locale]} lead={t.intro[locale]} />
        <RamNaamLekhan locale={locale} initialSitePages={pages} accounts={commerceReady(process.env)} />
      </div>
      <Invocation text={m.jaiShriHanuman} />
    </SitePage>
  );
}
