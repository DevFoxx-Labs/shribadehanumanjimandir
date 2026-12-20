import { ArrowRight02Icon, CallIcon } from "@hugeicons/core-free-icons";
import type { Metadata } from "next";
import { Icon } from "@/components/icon";
import { Faq } from "@/components/ramdoot/faq";
import { NavLink } from "@/components/ramdoot/nav-link";
import { OrnateHeading } from "@/components/ramdoot/ornate-heading";
import { CtaBand, Invocation } from "@/components/ramdoot/page-blocks";
import { PageHero } from "@/components/ramdoot/page-hero";
import { SitePage } from "@/components/ramdoot/site-page";
import { buttonVariants } from "@/components/ui/button";
import { JsonLd, pageGraph } from "@/components/seo/json-ld";
import { pictures } from "@/content/temple/images";
import { faqGroups, prashnPage as p, type FaqCtx } from "@/content/temple/prashn";
import { aartiLabels, templeTimings } from "@/content/temple/timings";
import { formatClock, formatRange } from "@/lib/format";
import { getMessages, type Locale } from "@/lib/i18n";
import { pageMeta } from "@/lib/seo";
import { brand } from "@/lib/site";

const PATH = "/prashn";

export function prashnMetadata(locale: Locale): Metadata {
  return pageMeta({ locale, path: PATH, title: p.meta.title[locale], description: p.meta.description[locale] });
}

/** Times for the answers, only from the timings config (never typed into the FAQ text). */
function faqCtx(): FaqCtx {
  const base = templeTimings.base;
  const darshan = base.darshan.map((s) => formatRange(s.start, s.end)).join(", ");
  const aarti = (l: Locale) => base.aarti.map((a) => `${aartiLabels[a.id]?.[l] ?? a.id} ${formatClock(a.time)}`).join(", ");
  return { darshan, aartis: { hi: aarti("hi"), en: aarti("en") }, disclaimer: brand.disclaimer };
}

/** सामान्य प्रश्न (Plan B6, PRD PAR-50): grouped FAQ with FAQPage JSON-LD of the same answers. */
export function PrashnPage({ locale }: { locale: Locale }) {
  const m = getMessages(locale);
  const ctx = faqCtx();
  const crumbs = [{ name: p.hero.title[locale], path: PATH }];
  const faqSchema = {
    "@type": "FAQPage",
    inLanguage: locale === "hi" ? "hi-IN" : "en-IN",
    mainEntity: faqGroups.flatMap((g) =>
      g.items.map((it) => ({ "@type": "Question", name: it.q[locale], acceptedAnswer: { "@type": "Answer", text: it.a(ctx)[locale] } })),
    ),
  };
  return (
    <SitePage locale={locale} path={PATH} active="faq">
      <JsonLd data={pageGraph(locale, m.nav.home, crumbs, faqSchema)} />
      <PageHero locale={locale} m={m} title={p.hero.title[locale]} lead={p.hero.lead[locale]} image={{ src: pictures.ghats.src, alt: pictures.ghats.alt[locale] }} crumbs={crumbs} />
      {faqGroups.map((g, gi) => (
        <section key={g.id} id={g.id} aria-labelledby={`${g.id}-title`} className="mx-auto max-w-[1180px] scroll-mt-24 px-4 pt-10 xl:px-0">
          <OrnateHeading id={`${g.id}-title`} title={g.title[locale]} />
          <div className="mt-6">
            <Faq
              openFirst={gi === 0}
              items={g.items.map((it) => ({
                q: it.q[locale],
                a: it.a(ctx)[locale],
                more: it.link ? (
                  <NavLink route={it.link.route} hash={it.link.hash} locale={locale} comingSoon={m.comingSoon} className="inline-flex items-center gap-1 text-[15px] font-semibold text-sindoor-dark underline-offset-4 hover:underline">
                    {it.link.label[locale]}
                    <Icon icon={ArrowRight02Icon} size={16} />
                  </NavLink>
                ) : undefined,
              }))}
            />
          </div>
        </section>
      ))}
      <CtaBand icon={CallIcon} title={p.stillTitle[locale]} lead={p.stillLead[locale]}>
        <NavLink route="contact" locale={locale} comingSoon={m.comingSoon} className={buttonVariants({ variant: "gold", size: "lg" })}>
          {m.nav.contact}
          <Icon icon={ArrowRight02Icon} size={18} />
        </NavLink>
      </CtaBand>
      <Invocation text={m.jaiShriHanuman} />
    </SitePage>
  );
}
