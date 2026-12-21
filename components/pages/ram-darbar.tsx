import { ArrowRight02Icon, BookOpen01Icon, Crown02Icon, StarIcon, UserGroupIcon } from "@hugeicons/core-free-icons";
import type { Metadata } from "next";
import Link from "next/link";
import { Icon } from "@/components/icon";
import { NavLink } from "@/components/ramdoot/nav-link";
import { OrnateHeading } from "@/components/ramdoot/ornate-heading";
import { CtaBand, Invocation, PanelCard } from "@/components/ramdoot/page-blocks";
import { PageHero } from "@/components/ramdoot/page-hero";
import { SitePage } from "@/components/ramdoot/site-page";
import { buttonVariants } from "@/components/ui/button";
import { JsonLd, pageGraph } from "@/components/seo/json-ld";
import { pictures } from "@/content/temple/images";
import { ramDarbarPage as r } from "@/content/temple/ram-darbar";
import { getMessages, localePath, type Locale } from "@/lib/i18n";
import { pageMeta } from "@/lib/seo";

const PATH = "/ram-darbar";

export function ramDarbarMetadata(locale: Locale): Metadata {
  return pageMeta({ locale, path: PATH, title: r.meta.title[locale], description: r.meta.description[locale] });
}

/** राम दरबार (Plan B4, kit PRD RAM-01): significance, iconography, prasangs, stutis. */
export function RamDarbarPage({ locale }: { locale: Locale }) {
  const m = getMessages(locale);
  const crumbs = [{ name: r.hero.title[locale], path: PATH }];
  return (
    <SitePage locale={locale} path={PATH} active="ramDarbar">
      <JsonLd data={pageGraph(locale, m.nav.home, crumbs)} />
      <PageHero locale={locale} m={m} eyebrow={r.hero.eyebrow[locale]} title={r.hero.title[locale]} lead={r.hero.lead[locale]} image={{ src: pictures.darshanWide.src, alt: pictures.darshanWide.alt[locale] }} crumbs={crumbs} />
      <div className="mx-auto max-w-[1180px] px-4 pt-10 xl:px-0">
        <PanelCard id="mahatva" icon={Crown02Icon} title={r.significance.title[locale]}>
          {r.significance.paras.map((para) => (
            <p key={para.en.slice(0, 24)} className="mt-2 text-[16.5px] leading-[1.75] text-rd-ink first:mt-0">
              {para[locale]}
            </p>
          ))}
        </PanelCard>
      </div>
      <section id="swaroop" aria-labelledby="swaroop-title" className="mx-auto max-w-[1180px] scroll-mt-24 px-4 pt-12 xl:px-0">
        <OrnateHeading id="swaroop-title" title={r.iconography.title[locale]} lead={r.iconography.note[locale]} />
        <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {r.iconography.figures.map((f) => (
            <li key={f.name.en} className="rd-card p-5">
              <h3 className="font-head text-[20px] font-bold text-maroon">{f.name[locale]}</h3>
              <p className="mt-1.5 text-[15px] leading-[1.6] text-rd-ink-2">{f.text[locale]}</p>
            </li>
          ))}
        </ul>
      </section>
      <section id="prasang" aria-labelledby="prasang-title" className="mx-auto max-w-[1180px] scroll-mt-24 px-4 pt-12 xl:px-0">
        <OrnateHeading id="prasang-title" title={r.prasangs.title[locale]} />
        <ol className="mt-6 grid gap-4 md:grid-cols-2">
          {r.prasangs.items.map((it, i) => (
            <li key={it.title.en} className="rd-card flex gap-4 p-5">
              <span aria-hidden className="grid size-9 shrink-0 place-items-center rounded-full bg-sindoor font-head text-[17px] font-bold text-white">{i + 1}</span>
              <div>
                <h3 className="font-head text-[19px] font-bold text-maroon">{it.title[locale]}</h3>
                <p className="mt-1 text-[15px] leading-[1.6] text-rd-ink-2">{it.text[locale]}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>
      <div className="mx-auto max-w-[1180px] px-4 pt-12 xl:px-0">
        <PanelCard id="stuti" icon={StarIcon} title={r.stutis.title[locale]}>
          <p className="text-[15.5px] leading-[1.65] text-rd-ink-2">{r.stutis.lead[locale]}</p>
          <div className="mt-4 flex flex-wrap gap-3">
            <Link href={localePath(locale, "/path/hanuman-chalisa")} className={buttonVariants({ variant: "primary" })}>
              <Icon icon={BookOpen01Icon} size={18} />
              {r.stutis.chalisa[locale]}
            </Link>
            <NavLink route="path" locale={locale} comingSoon={m.comingSoon} className={buttonVariants({ variant: "outline" })}>
              {r.stutis.library[locale]}
              <Icon icon={ArrowRight02Icon} size={18} />
            </NavLink>
            {/* Ram naam lekhan (Plan I): NavLink renders nothing while the module is off. */}
            <NavLink route="ramNaam" locale={locale} comingSoon={m.comingSoon} className={buttonVariants({ variant: "outline" })}>
              {m.nav.ramNaam}
              <Icon icon={ArrowRight02Icon} size={18} />
            </NavLink>
          </div>
        </PanelCard>
      </div>
      <CtaBand icon={UserGroupIcon} title={m.nav.darshan} lead={r.hero.lead[locale]}>
        <NavLink route="darshan" locale={locale} comingSoon={m.comingSoon} className={buttonVariants({ variant: "gold", size: "lg" })}>
          {m.nav.darshan}
          <Icon icon={ArrowRight02Icon} size={18} />
        </NavLink>
      </CtaBand>
      <Invocation text={m.jaiShriHanuman} />
    </SitePage>
  );
}
