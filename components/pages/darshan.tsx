import { ArrowRight02Icon, Calendar03Icon, Clock01Icon, Fire03Icon, Image02Icon, Location01Icon, Route02Icon, StarIcon, Sun03Icon } from "@hugeicons/core-free-icons";
import type { Metadata } from "next";
import Image from "next/image";
import { Icon } from "@/components/icon";
import { contentIcons } from "@/components/ramdoot/content-icons";
import { NavLink } from "@/components/ramdoot/nav-link";
import { OrnateHeading } from "@/components/ramdoot/ornate-heading";
import { CtaBand, Invocation, SectionNav, TickList } from "@/components/ramdoot/page-blocks";
import { PageHero } from "@/components/ramdoot/page-hero";
import { SitePage } from "@/components/ramdoot/site-page";
import { CrowdBadge, ShringarPanel } from "@/components/ramdoot/live-info";
import { TempleNow } from "@/components/ramdoot/temple-now";
import { getTimingConfig } from "@/lib/data/public";
import { buttonVariants } from "@/components/ui/button";
import { JsonLd, pageGraph, templeSchema } from "@/components/seo/json-ld";
import { facts } from "@/content/facts";
import { darshanPage as d } from "@/content/temple/darshan";
import { planDarshan } from "@/content/temple/home";
import { pictures } from "@/content/temple/images";
import { aartiLabels, templeTimings } from "@/content/temple/timings";
import { formatClock, formatRange } from "@/lib/format";
import { getMessages, type Locale } from "@/lib/i18n";
import { pageMeta } from "@/lib/seo";
import { toSeconds } from "@/lib/timings";

const PATH = "/darshan";

export function darshanMetadata(locale: Locale): Metadata {
  return pageMeta({ locale, path: PATH, title: d.meta.title[locale], description: d.meta.description[locale] });
}

/** The day's order (opening, each aarti, closing), built only from the timings config. */
function dailyOrder(locale: Locale) {
  const slots = templeTimings.base.darshan;
  const rows: { id: string; time: string; label: string; kind: "open" | "aarti" | "close" }[] = templeTimings.base.aarti.map((a) => ({
    id: a.id,
    time: a.time,
    label: aartiLabels[a.id]?.[locale] ?? a.id,
    kind: "aarti",
  }));
  if (slots.length) {
    rows.push({ id: "open", time: slots[0].start, label: d.schedule.opens[locale], kind: "open" });
    rows.push({ id: "close", time: slots[slots.length - 1].end, label: d.schedule.closes[locale], kind: "close" });
  }
  return rows.sort((a, b) => toSeconds(a.time) - toSeconds(b.time));
}

/**
 * दर्शन (Plan B3, owner's Darshan design 2026-12-20): today's status and timings, the daily
 * order, special days, a gallery strip and visit planning. Every time comes from the timings
 * engine. The live player appears in Plan H5 behind FEATURE_LIVE_DARSHAN.
 */
export async function DarshanPage({ locale }: { locale: Locale }) {
  const m = getMessages(locale);
  const config = await getTimingConfig();
  const crumbs = [{ name: d.hero.title[locale], path: PATH }];
  const slots = templeTimings.base.darshan;
  const order = dailyOrder(locale);
  const strip = [pictures.darshanFace, pictures.gate, pictures.aarti, pictures.shringar, pictures.ghats];

  return (
    <SitePage locale={locale} path={PATH} active="darshan">
      <JsonLd data={pageGraph(locale, m.nav.home, crumbs, templeSchema(locale, config))} />
      <PageHero locale={locale} m={m} title={d.hero.title[locale]} lead={d.hero.lead[locale]} image={{ src: pictures.darshanWide.src, alt: pictures.darshanWide.alt[locale] }} crumbs={crumbs} />
      <SectionNav
        label={d.nav.label[locale]}
        items={[
          { id: "aaj", label: d.nav.today[locale], icon: Calendar03Icon },
          { id: "dincharya", label: d.nav.schedule[locale], icon: Clock01Icon },
          { id: "vishesh", label: d.nav.special[locale], icon: StarIcon },
          { id: "jhalak", label: d.nav.gallery[locale], icon: Image02Icon },
          { id: "yatra-yojana", label: d.nav.plan[locale], icon: Route02Icon },
        ]}
      />

      <div className="mx-auto grid max-w-[1180px] gap-5 px-4 pt-8 lg:grid-cols-[1.25fr_1fr] xl:px-0">
        <section id="aaj" aria-labelledby="aaj-title" className="rd-card scroll-mt-24 p-5 sm:p-7">
          <h2 id="aaj-title" className="flex items-center gap-3 font-head text-[24px] font-bold text-maroon sm:text-[28px]">
            <Icon icon={Calendar03Icon} size={26} className="text-saffron" />
            {d.today.title[locale]}
          </h2>
          <div className="mt-4">
            <TempleNow locale={locale} labels={planDarshan.status} detailed config={config} />
            <CrowdBadge locale={locale} className="mt-3" />
          </div>
          <div className="mt-5 grid gap-5 border-t border-rd-line pt-5 sm:grid-cols-2">
            <div>
              <h3 className="flex items-center gap-2 font-head text-[18px] font-bold text-maroon">
                <Icon icon={Clock01Icon} size={20} className="text-saffron" />
                {d.today.timings[locale]}
              </h3>
              <p className="mt-2 font-semibold text-rd-ink">{d.today.openDaily[locale]}</p>
              {slots.map((s) => (
                <p key={s.id} className="font-head text-[22px] font-bold text-sindoor-dark">{formatRange(s.start, s.end)}</p>
              ))}
            </div>
            <div>
              <h3 className="flex items-center gap-2 font-head text-[18px] font-bold text-maroon">
                <Icon icon={Fire03Icon} size={20} className="text-saffron" />
                {d.today.aarti[locale]}
              </h3>
              <dl className="mt-2 grid gap-1.5">
                {templeTimings.base.aarti.map((a) => (
                  <div key={a.id} className="flex items-baseline justify-between gap-3">
                    <dt className="text-rd-ink-2">{aartiLabels[a.id]?.[locale] ?? a.id}</dt>
                    <dd className="font-head text-[19px] font-bold text-sindoor-dark">{formatClock(a.time)}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>
          <p className="mt-4 text-[13.5px] text-rd-muted">{d.today.festivalNote[locale]}</p>
          <ShringarPanel locale={locale} className="mt-5" />
        </section>
        <section aria-labelledby="etiquette-title" className="rd-card p-5 sm:p-7">
          <h2 id="etiquette-title" className="flex items-center gap-3 font-head text-[22px] font-bold text-maroon">
            <Icon icon={contentIcons.flower} size={24} className="text-saffron" />
            {d.etiquette.title[locale]}
          </h2>
          <div className="mt-4 text-[15.5px] leading-[1.6] text-rd-ink-2">
            <TickList items={d.etiquette.points.map((x) => x[locale])} />
          </div>
        </section>
      </div>

      <section id="dincharya" aria-labelledby="dincharya-title" className="mx-auto max-w-[1180px] scroll-mt-24 px-4 pt-14 xl:px-0">
        <OrnateHeading id="dincharya-title" title={d.schedule.title[locale]} lead={d.schedule.lead[locale]} />
        <ol className="relative mt-8 grid gap-4 sm:grid-cols-[repeat(auto-fit,minmax(150px,1fr))] sm:gap-2">
          <span aria-hidden className="absolute left-[21px] top-3 bottom-3 w-px bg-gold/60 sm:inset-x-[8%] sm:top-[21px] sm:bottom-auto sm:h-px sm:w-auto" />
          {order.map((r) => (
            <li key={r.id} className="relative flex items-center gap-4 sm:flex-col sm:gap-2 sm:text-center">
              <span className="relative z-10 flex size-[43px] shrink-0 items-center justify-center rounded-full bg-paper text-saffron ring-2 ring-gold/60">
                <Icon icon={r.kind === "aarti" ? Fire03Icon : r.kind === "open" ? Sun03Icon : contentIcons.landmark} size={21} />
              </span>
              <span>
                <span className="block font-head text-[19px] font-bold text-sindoor-dark">{formatClock(r.time)}</span>
                <span className="block text-[15px] text-rd-ink">{r.label}</span>
              </span>
            </li>
          ))}
        </ol>
      </section>

      <section id="vishesh" aria-labelledby="vishesh-title" className="mx-auto max-w-[1180px] scroll-mt-24 px-4 pt-14 xl:px-0">
        <OrnateHeading id="vishesh-title" title={d.special.title[locale]} lead={d.special.lead[locale]} />
        <ul className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {d.special.items.map((s) => {
            const pic = pictures[s.picture];
            return (
              <li key={s.id} className="rd-card overflow-hidden">
                <Image src={pic.src} alt={pic.alt[locale]} sizes="(min-width: 1024px) 280px, (min-width: 640px) 50vw, 100vw" className="aspect-16/9 h-auto w-full object-cover" />
                <div className="p-4">
                  <h3 className="font-head text-[18px] font-bold text-maroon">{s.title[locale]}</h3>
                  <p className="mt-1 text-[14.5px] leading-[1.55] text-rd-ink-2">{s.body[locale]}</p>
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      <section id="jhalak" aria-labelledby="jhalak-title" className="mx-auto max-w-[1180px] scroll-mt-24 px-4 pt-14 xl:px-0">
        <OrnateHeading id="jhalak-title" title={d.gallery.title[locale]} lead={d.gallery.lead[locale]} />
        <ul className="mt-7 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {strip.map((pic, i) => (
            <li key={i} className={i === 0 ? "col-span-2 sm:col-span-1" : undefined}>
              <Image src={pic.src} alt={pic.alt[locale]} sizes="(min-width: 1024px) 230px, 50vw" className="aspect-4/3 h-auto w-full rounded-2xl border border-rd-line object-cover" />
            </li>
          ))}
        </ul>
        <div className="mt-6 text-center">
          <NavLink route="gallery" locale={locale} comingSoon={m.comingSoon} className={buttonVariants({ variant: "outline", size: "lg" })}>
            {d.gallery.more[locale]}
            <Icon icon={ArrowRight02Icon} size={18} />
          </NavLink>
        </div>
      </section>

      <section id="yatra-yojana" aria-labelledby="yojana-title" className="mx-auto max-w-[1180px] scroll-mt-24 px-4 pt-14 xl:px-0">
        <OrnateHeading id="yojana-title" title={d.plan.title[locale]} lead={d.plan.lead[locale]} />
        <ul className="mt-7 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {d.plan.items.map((it) => (
            <li key={it.id} className="last:col-span-2 sm:last:col-span-1">
              <NavLink route="yatra" hash={it.hash} locale={locale} comingSoon={m.comingSoon} className="rd-card flex h-full flex-col items-center p-4 text-center transition-colors hover:border-gold aria-disabled:opacity-70">
                <Icon icon={it.icon === "location" ? Location01Icon : contentIcons[it.icon]} size={28} className="text-saffron" />
                <span className="mt-2 font-head text-[16.5px] font-bold text-maroon">{it.title[locale]}</span>
                <span className="mt-0.5 text-[13.5px] leading-snug text-rd-ink-2">{it.body ? it.body[locale] : facts.area[locale]}</span>
              </NavLink>
            </li>
          ))}
        </ul>
      </section>

      <CtaBand icon={Route02Icon} title={d.cta.title[locale]} lead={d.cta.lead[locale]}>
        <NavLink route="yatra" locale={locale} comingSoon={m.comingSoon} className={buttonVariants({ variant: "gold", size: "lg" })}>
          {d.cta.button[locale]}
          <Icon icon={ArrowRight02Icon} size={18} />
        </NavLink>
      </CtaBand>
      <Invocation text={m.jaiShriHanuman} />
    </SitePage>
  );
}
