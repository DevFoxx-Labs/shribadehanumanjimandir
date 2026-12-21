import { ArrowRight02Icon, Calendar03Icon, CalendarAdd01Icon, Clock01Icon, UserGroupIcon } from "@hugeicons/core-free-icons";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Icon } from "@/components/icon";
import { NavLink } from "@/components/ramdoot/nav-link";
import { KaryakramLink } from "@/components/pages/karyakram";
import { OrnateHeading } from "@/components/ramdoot/ornate-heading";
import { CtaBand, Invocation, PanelCard, TickList } from "@/components/ramdoot/page-blocks";
import { PageHero } from "@/components/ramdoot/page-hero";
import { SitePage } from "@/components/ramdoot/site-page";
import { buttonVariants } from "@/components/ui/button";
import { JsonLd, pageGraph } from "@/components/seo/json-ld";
import { facts } from "@/content/facts";
import { pictures } from "@/content/temple/images";
import { utsavIcs, utsavList, utsavPage as u, withConfirmedDate, type Utsav } from "@/content/temple/utsav";
import { getUtsavDates } from "@/lib/data/public";
import { formatLongDate } from "@/lib/format";
import { getMessages, localePath, type Locale } from "@/lib/i18n";
import { absUrl, pageMeta } from "@/lib/seo";
import { brand } from "@/lib/site";

const PATH = "/utsav";

export function utsavIndexMetadata(locale: Locale): Metadata {
  return pageMeta({ locale, path: PATH, title: u.meta.title[locale], description: u.meta.description[locale] });
}

export function utsavMetadata(locale: Locale, item: Utsav): Metadata {
  return pageMeta({ locale, path: `${PATH}/${item.slug}`, title: item.title[locale], description: item.summary[locale] });
}

/** "चैत्र पूर्णिमा · 20 अप्रैल 2027", or the lunar timing plus "date to be announced". */
function whenText(item: Utsav, locale: Locale) {
  if (item.date) return `${item.when[locale]} · ${formatLongDate(new Date(`${item.date}T12:00:00+05:30`), locale, false)}`;
  return item.when[locale];
}

/** उत्सव (Plan B5, PRD UTSAV-10, PAR-40/41): festival cards and festival-day darshan guidance. */
export async function UtsavIndexPage({ locale }: { locale: Locale }) {
  const m = getMessages(locale);
  const dates = await getUtsavDates();
  const list = utsavList.map((x) => withConfirmedDate(x, dates));
  const crumbs = [{ name: u.hero.title[locale], path: PATH }];
  return (
    <SitePage locale={locale} path={PATH} active="utsav">
      <JsonLd data={pageGraph(locale, m.nav.home, crumbs)} />
      <PageHero locale={locale} m={m} title={u.hero.title[locale]} lead={u.hero.lead[locale]} image={{ src: pictures.darshanWide.src, alt: pictures.darshanWide.alt[locale] }} crumbs={crumbs} />
      <section aria-label={u.hero.title[locale]} className="mx-auto max-w-[1180px] px-4 pt-10 xl:px-0">
        <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((item) => (
            <li key={item.slug}>
              <Link href={localePath(locale, `${PATH}/${item.slug}`)} className="rd-card group flex h-full flex-col overflow-hidden transition-colors hover:border-gold">
                <Image src={item.picture.src} alt={item.picture.alt[locale]} sizes="(min-width: 1024px) 380px, (min-width: 640px) 50vw, 100vw" className="aspect-16/9 h-auto w-full object-cover" />
                <span className="flex flex-1 flex-col p-5">
                  <span className="flex items-center gap-1.5 text-[13.5px] font-semibold text-sindoor-dark">
                    <Icon icon={Calendar03Icon} size={16} />
                    {whenText(item, locale)}
                  </span>
                  <span className="mt-1.5 font-head text-[21px] font-bold text-maroon">{item.title[locale]}</span>
                  <span className="mt-1 flex-1 text-[15px] leading-[1.6] text-rd-ink-2">{item.summary[locale]}</span>
                  <span className="mt-3 inline-flex items-center gap-1.5 font-semibold text-sindoor-dark group-hover:underline">
                    {u.details[locale]}
                    <Icon icon={ArrowRight02Icon} size={17} />
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
      <div className="mx-auto max-w-[1180px] px-4 pt-10 xl:px-0">
        <PanelCard id="disha-nirdesh" icon={UserGroupIcon} title={u.guidance.title[locale]}>
          <TickList items={u.guidance.points.map((x) => x[locale])} />
        </PanelCard>
      </div>
      <CtaBand icon={Clock01Icon} title={u.timingsCta[locale]} lead={u.dateTbc[locale]}>
        <NavLink route="darshan" locale={locale} comingSoon={m.comingSoon} className={buttonVariants({ variant: "gold", size: "lg" })}>
          {m.nav.darshan}
          <Icon icon={ArrowRight02Icon} size={18} />
        </NavLink>
        <KaryakramLink locale={locale} className={buttonVariants({ variant: "white", size: "lg" })} />
      </CtaBand>
      <Invocation text={m.jaiShriHanuman} />
    </SitePage>
  );
}

/**
 * One festival (PRD UTSAV-10/11): when, significance, darshan advice, "Add to calendar" (only
 * for a confirmed date or a weekly observance) and Event JSON-LD (only with a confirmed date).
 */
export async function UtsavPage({ locale, item: repoItem }: { locale: Locale; item: Utsav }) {
  const item = withConfirmedDate(repoItem, await getUtsavDates());
  const m = getMessages(locale);
  const path = `${PATH}/${item.slug}`;
  const crumbs = [
    { name: u.hero.title[locale], path: PATH },
    { name: item.title[locale], path },
  ];
  const hasIcs = utsavIcs(item, absUrl("/"), "") !== null;
  const event = item.date
    ? [
        {
          "@type": "Event",
          name: item.title[locale],
          description: item.summary[locale],
          startDate: item.date,
          endDate: item.endDate ?? item.date,
          eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
          eventStatus: "https://schema.org/EventScheduled",
          location: { "@type": "Place", name: brand.name[locale], address: facts.area[locale] },
          image: absUrl(item.picture.src.src),
        },
      ]
    : [];
  const others = utsavList.filter((o) => o.slug !== item.slug).slice(0, 3);
  return (
    <SitePage locale={locale} path={path} active="utsav">
      <JsonLd data={pageGraph(locale, m.nav.home, crumbs, ...event)} />
      <PageHero locale={locale} m={m} eyebrow={whenText(item, locale)} title={item.title[locale]} lead={item.summary[locale]} image={{ src: item.picture.src, alt: item.picture.alt[locale] }} crumbs={crumbs}>
        {hasIcs ? (
          <a href={`/utsav/${item.slug}/calendar.ics`} download className={buttonVariants({ variant: "gold", size: "lg" })}>
            <Icon icon={CalendarAdd01Icon} size={19} />
            {u.addToCalendar[locale]}
          </a>
        ) : null}
      </PageHero>
      {!item.date && !item.weekly ? (
        <p className="mx-auto mt-6 max-w-[1180px] px-4 xl:px-0">
          <span className="inline-flex rounded-full border border-dashed border-gold/70 bg-paper px-4 py-2 text-[14.5px] text-rd-ink-2">{u.dateTbc[locale]}</span>
        </p>
      ) : hasIcs ? (
        <p className="mx-auto mt-4 max-w-[1180px] px-4 text-[13.5px] text-rd-muted xl:px-0">{u.calendarNote[locale]}</p>
      ) : null}
      <div className="mx-auto grid max-w-[1180px] gap-5 px-4 pt-8 lg:grid-cols-2 xl:px-0">
        <PanelCard id="mahatva" icon={Calendar03Icon} title={u.significanceTitle[locale]}>
          <TickList items={item.significance.map((x) => x[locale])} />
        </PanelCard>
        <PanelCard id="salah" icon={UserGroupIcon} title={u.atTempleTitle[locale]}>
          <TickList items={item.atTemple.map((x) => x[locale])} />
        </PanelCard>
      </div>
      <section aria-labelledby="others-title" className="mx-auto max-w-[1180px] px-4 pt-12 xl:px-0">
        <OrnateHeading id="others-title" title={u.others[locale]} />
        <ul className="mt-6 grid gap-4 sm:grid-cols-3">
          {others.map((o) => (
            <li key={o.slug}>
              <Link href={localePath(locale, `${PATH}/${o.slug}`)} className="rd-card flex h-full flex-col p-4 transition-colors hover:border-gold">
                <span className="text-[13px] font-semibold text-sindoor-dark">{o.when[locale]}</span>
                <span className="mt-1 font-head text-[18px] font-bold text-maroon">{o.title[locale]}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
      <CtaBand icon={Clock01Icon} title={u.timingsCta[locale]} lead={u.guidance.title[locale]}>
        <NavLink route="darshan" locale={locale} comingSoon={m.comingSoon} className={buttonVariants({ variant: "gold", size: "lg" })}>
          {m.nav.darshan}
          <Icon icon={ArrowRight02Icon} size={18} />
        </NavLink>
      </CtaBand>
      <Invocation text={m.jaiShriHanuman} />
    </SitePage>
  );
}
