import { ArrowRight02Icon, Calendar03Icon, Clock01Icon, Location01Icon, StarIcon } from "@hugeicons/core-free-icons";
import type { IconSvgElement } from "@hugeicons/react";
import type { Metadata } from "next";
import Image from "next/image";
import { Icon } from "@/components/icon";
import { contentIcons } from "@/components/ramdoot/content-icons";
import { NavLink } from "@/components/ramdoot/nav-link";
import { OrnateHeading } from "@/components/ramdoot/ornate-heading";
import { Invocation, TickList } from "@/components/ramdoot/page-blocks";
import { PageHero } from "@/components/ramdoot/page-hero";
import { SitePage } from "@/components/ramdoot/site-page";
import { buttonVariants } from "@/components/ui/button";
import { JsonLd, pageGraph } from "@/components/seo/json-ld";
import { facts } from "@/content/facts";
import { pictures } from "@/content/temple/images";
import { parichay as p } from "@/content/temple/parichay";
import { templeTimings } from "@/content/temple/timings";
import { formatRange } from "@/lib/format";
import { getMessages, type Locale } from "@/lib/i18n";
import type { RouteKey } from "@/lib/routes";
import { pageMeta } from "@/lib/seo";
import { brand } from "@/lib/site";

const PATH = "/parichay";

export function parichayMetadata(locale: Locale): Metadata {
  return pageMeta({ locale, path: PATH, title: p.meta.title[locale], description: p.meta.description[locale] });
}

/** Links to the other parts of the portal ("Facilities for devotees" in the design). */
const explore: { route: RouteKey; hash?: string; icon: string; label: { hi: string; en: string } }[] = [
  { route: "darshan", icon: "flower", label: { hi: "दर्शन", en: "Darshan" } },
  { route: "darshan", hash: "dincharya", icon: "fire", label: { hi: "आरती", en: "Aarti" } },
  { route: "seva", icon: "lamp", label: { hi: "पूजा व सेवा", en: "Puja & Seva" } },
  { route: "yatra", hash: "facilities", icon: "wheelchair", label: { hi: "सुविधाएँ", en: "Facilities" } },
  { route: "yatra", hash: "reach", icon: "car", label: { hi: "कैसे पहुँचें", en: "How to Reach" } },
  { route: "gallery", icon: "star", label: { hi: "गैलरी", en: "Gallery" } },
];

/**
 * मंदिर परिचय (Plan B2, owner's About design 2026-12-20): intro, highlights, history (told as
 * tradition, detailed history pending approval), significance, at-a-glance band, links for
 * devotees and the commitment. `#itihas` and `#mahatva` are anchor targets.
 */
export function ParichayPage({ locale }: { locale: Locale }) {
  const m = getMessages(locale);
  const crumbs = [{ name: p.meta.title[locale], path: PATH }];
  const slots = templeTimings.base.darshan;
  const hours = slots.length ? formatRange(slots[0].start, slots[slots.length - 1].end) : null;
  const glance: { icon: IconSvgElement; label: string; value: string }[] = [
    { icon: contentIcons.landmark, label: p.glance.ancient.label[locale], value: p.glance.ancient.value[locale] },
    { icon: Location01Icon, label: p.glance.location[locale], value: facts.area[locale] },
    ...(hours ? [{ icon: Clock01Icon, label: p.glance.timings[locale], value: hours }] : []),
    { icon: Calendar03Icon, label: p.glance.events.label[locale], value: p.glance.events.value[locale] },
    { icon: StarIcon, label: p.glance.feature.label[locale], value: p.glance.feature.value[locale] },
  ];

  return (
    <SitePage locale={locale} path={PATH} active="about">
      <JsonLd data={pageGraph(locale, m.nav.home, crumbs)} />
      <PageHero
        locale={locale}
        m={m}
        eyebrow={p.hero.eyebrow[locale]}
        title={brand.name[locale]}
        lead={p.hero.lead[locale]}
        image={{ src: pictures.darshanWide.src, alt: pictures.darshanWide.alt[locale] }}
        crumbs={crumbs}
      />

      <section aria-labelledby="intro-title" className="mx-auto grid max-w-[1180px] items-center gap-8 px-4 pt-10 sm:pt-14 lg:grid-cols-[0.9fr_1.1fr] lg:gap-12 xl:px-0">
        <figure className="overflow-hidden rounded-[22px] border-2 border-gold/50 p-1.5 shadow-rd-card">
          <Image src={pictures.gate.src} alt={pictures.gate.alt[locale]} sizes="(min-width: 1024px) 500px, 100vw" className="aspect-16/9 h-auto w-full rounded-[16px] object-cover" />
        </figure>
        <div>
          <OrnateHeading id="intro-title" title={p.intro.title[locale]} align="start" />
          {p.intro.body.map((b) => (
            <p key={b.en} className="mt-4 text-[16px] leading-[1.8] text-rd-ink-2 sm:text-[17px]">{b[locale]}</p>
          ))}
        </div>
      </section>

      <ul className="mx-auto mt-10 grid max-w-[1180px] grid-cols-2 gap-3 px-4 sm:grid-cols-3 lg:grid-cols-5 xl:px-0">
        {p.highlights.map((h) => (
          <li key={h.label.en} className="rd-card flex items-center gap-3 px-4 py-3.5 last:col-span-2 sm:last:col-span-1">
            <Icon icon={contentIcons[h.icon]} size={28} className="shrink-0 text-saffron" />
            <span className="text-[14.5px] font-semibold leading-snug text-rd-ink">{h.label[locale]}</span>
          </li>
        ))}
      </ul>

      <div className="mx-auto grid max-w-[1180px] gap-8 px-4 pt-14 sm:pt-16 lg:grid-cols-[1fr_1fr_0.8fr] xl:px-0">
        <section id="itihas" aria-labelledby="itihas-title" className="scroll-mt-24">
          <OrnateHeading id="itihas-title" title={p.history.title[locale]} align="start" />
          <p className="mt-3 inline-flex rounded-full bg-peach px-3 py-1 text-[12.5px] font-semibold text-sindoor-dark ring-1 ring-gold/40">{p.history.badge[locale]}</p>
          <p className="mt-3 text-[16px] leading-[1.8] text-rd-ink-2">{p.history.body[locale]}</p>
          <p className="mt-4 rounded-2xl border border-dashed border-gold/60 bg-paper px-4 py-3 text-[14.5px] leading-[1.6] text-rd-muted">{p.history.pending[locale]}</p>
        </section>
        <section id="mahatva" aria-labelledby="mahatva-title" className="scroll-mt-24">
          <OrnateHeading id="mahatva-title" title={p.significance.title[locale]} align="start" />
          <div className="mt-4 text-[16px] leading-[1.6] text-rd-ink-2">
            <TickList items={p.significance.points.map((x) => x[locale])} />
          </div>
        </section>
        <figure className="self-center overflow-hidden rounded-[22px] border-2 border-gold/50 p-1.5 shadow-rd-card">
          <Image src={pictures.darshanHero.src} alt={pictures.darshanHero.alt[locale]} sizes="(min-width: 1024px) 340px, 100vw" className="aspect-4/3 h-auto w-full rounded-[16px] object-cover" />
        </figure>
      </div>

      <section aria-labelledby="glance-title" className="mt-14 bg-linear-to-b from-maroon to-maroon-dark py-10 text-on-dark sm:mt-16">
        <div className="mx-auto max-w-[1180px] px-4 xl:px-0">
          <OrnateHeading id="glance-title" title={p.glance.title[locale]} tone="dark" />
          <dl className="mt-7 grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3 lg:grid-cols-5">
            {glance.map((g) => (
              <div key={g.label} className="flex flex-col items-center text-center last:col-span-2 sm:last:col-span-1">
                <Icon icon={g.icon} size={30} className="text-marigold" />
                <dt className="mt-2 font-head text-[16.5px] font-bold text-on-dark-head">{g.label}</dt>
                <dd className="mt-0.5 text-[14.5px] leading-snug">{g.value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section aria-labelledby="explore-title" className="mx-auto max-w-[1180px] px-4 pt-14 sm:pt-16 xl:px-0">
        <OrnateHeading id="explore-title" title={p.explore.title[locale]} lead={p.explore.lead[locale]} />
        <ul className="mt-7 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {explore.map((e) => (
            <li key={e.label.en}>
              <NavLink route={e.route} hash={e.hash} locale={locale} comingSoon={m.comingSoon} className="rd-card flex h-full min-h-[104px] flex-col items-center justify-center gap-2 p-3 text-center font-semibold text-rd-ink transition-colors hover:border-gold aria-disabled:opacity-60">
                <Icon icon={contentIcons[e.icon]} size={28} className="text-saffron" />
                {e.label[locale]}
              </NavLink>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="commitment-title" className="mx-auto max-w-[1180px] px-4 py-14 sm:py-16 xl:px-0">
        <div className="flex flex-col items-center gap-5 rounded-[26px] border border-gold/40 bg-linear-to-r from-paper via-cream-2 to-paper px-6 py-8 text-center sm:flex-row sm:text-left lg:px-10">
          <div className="flex-1">
            <h2 id="commitment-title" className="font-head text-[24px] font-bold text-maroon sm:text-[28px]">{p.commitment.title[locale]}</h2>
            <p className="mt-2 text-[16px] leading-[1.7] text-rd-ink-2">{p.commitment.body[locale]}</p>
          </div>
          <NavLink route="yatra" locale={locale} comingSoon={m.comingSoon} className={buttonVariants({ variant: "gold", size: "lg" })}>
            {p.commitment.cta[locale]}
            <Icon icon={ArrowRight02Icon} size={18} />
          </NavLink>
        </div>
      </section>
      <Invocation text={m.jaiShriHanuman} />
    </SitePage>
  );
}
