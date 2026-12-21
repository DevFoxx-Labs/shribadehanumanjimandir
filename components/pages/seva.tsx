import { AlertCircleIcon, ArrowDown01Icon, ArrowRight02Icon, Call02Icon, Clock01Icon } from "@hugeicons/core-free-icons";
import type { Metadata } from "next";
import Image from "next/image";
import { Icon } from "@/components/icon";
import { contentIcons } from "@/components/ramdoot/content-icons";
import { NavLink } from "@/components/ramdoot/nav-link";
import { OrnateHeading } from "@/components/ramdoot/ornate-heading";
import { CtaBand, Invocation, TickList } from "@/components/ramdoot/page-blocks";
import { PageHero } from "@/components/ramdoot/page-hero";
import { SitePage } from "@/components/ramdoot/site-page";
import { buttonVariants } from "@/components/ui/button";
import { JsonLd, pageGraph } from "@/components/seo/json-ld";
import { SevaCatalogue } from "@/components/pages/seva-online";
import { pictures } from "@/content/temple/images";
import { sevaPage as s } from "@/content/temple/seva";
import { getMessages, type Locale } from "@/lib/i18n";
import { pageMeta } from "@/lib/seo";
import { brand } from "@/lib/site";

const PATH = "/seva";

export function sevaMetadata(locale: Locale): Metadata {
  return pageMeta({ locale, path: PATH, title: s.meta.title[locale], description: s.meta.description[locale] });
}

/**
 * पूजा व सेवा (owner's Puja & Seva designs 2026-12-20), information mode: what puja and seva
 * are, the kinds offered, and how to arrange one at the temple today. Prices, booking buttons
 * and the online steps arrive with Plan E2 behind FEATURE_SEVA_BOOKING (money module, fail
 * closed). No prices or 80G wording are shown.
 */
export function SevaPage({ locale }: { locale: Locale }) {
  const m = getMessages(locale);
  const crumbs = [{ name: s.hero.title[locale], path: PATH }];
  return (
    <SitePage locale={locale} path={PATH} active="seva">
      <JsonLd data={pageGraph(locale, m.nav.home, crumbs)} />
      <PageHero locale={locale} m={m} title={s.hero.title[locale]} lead={s.hero.lead[locale]} image={{ src: pictures.darshanWide.src, alt: pictures.darshanWide.alt[locale] }} crumbs={crumbs}>
        <a href="#prakar" className={buttonVariants({ variant: "gold", size: "lg" })}>
          {s.hero.explore[locale]}
          <Icon icon={ArrowDown01Icon} size={18} />
        </a>
      </PageHero>

      <section aria-labelledby="what-title" className="mx-auto max-w-[1180px] px-4 pt-10 sm:pt-14 xl:px-0">
        <OrnateHeading id="what-title" title={s.what.title[locale]} />
        <div className="mt-7 grid gap-4 md:grid-cols-2">
          {[
            { icon: contentIcons.lamp, ...s.what.puja },
            { icon: contentIcons.donate, ...s.what.seva },
          ].map((w) => (
            <article key={w.title.en} className="rd-card flex gap-4 p-5 sm:p-6">
              <Icon icon={w.icon} size={40} className="shrink-0 text-saffron" />
              <div>
                <h3 className="font-head text-[22px] font-bold text-maroon">{w.title[locale]}</h3>
                <p className="mt-1.5 text-[15.5px] leading-[1.7] text-rd-ink-2">{w.body[locale]}</p>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section id="prakar" aria-labelledby="prakar-title" className="mx-auto max-w-[1180px] scroll-mt-24 px-4 pt-14 xl:px-0">
        <OrnateHeading id="prakar-title" title={s.categories.title[locale]} />
        <ul className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {s.categories.items.map((c) => (
            <li key={c.id} className="rd-card flex gap-4 p-4">
              <Image src={c.picture.src} alt={c.picture.alt[locale]} sizes="120px" className="aspect-3/4 h-auto w-[104px] shrink-0 rounded-xl object-cover sm:w-[116px]" />
              <div className="min-w-0">
                <h3 className="font-head text-[19px] font-bold text-maroon">{c.title[locale]}</h3>
                <div className="mt-2 text-[14.5px] leading-[1.45] text-rd-ink-2">
                  <TickList items={c.list.map((x) => x[locale])} />
                </div>
              </div>
            </li>
          ))}
        </ul>
        <p className="mt-5 rounded-2xl border border-dashed border-gold/60 bg-paper px-4 py-3 text-center text-[14.5px] leading-[1.6] text-rd-muted">{s.pending[locale]}</p>
      </section>

      <SevaCatalogue locale={locale} />

      <section aria-labelledby="how-title" className="mx-auto max-w-[1180px] px-4 pt-14 xl:px-0">
        <OrnateHeading id="how-title" title={s.howNow.title[locale]} />
        <div className="mt-7 grid gap-5 lg:grid-cols-[1.4fr_1fr]">
          <ol className="grid gap-3">
            {s.howNow.steps.map((step, i) => (
              <li key={step.en} className="rd-card flex items-center gap-4 p-4">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-linear-to-b from-marigold to-saffron font-head text-[18px] font-bold text-brown">{i + 1}</span>
                <span className="text-[15.5px] leading-[1.6] text-rd-ink">{step[locale]}</span>
              </li>
            ))}
          </ol>
          <div className="grid gap-3">
            <div className="rd-card flex items-center gap-3 p-4">
              <Icon icon={Call02Icon} size={24} className="shrink-0 text-saffron" />
              <div>
                <p className="text-[13.5px] text-rd-muted">{s.howNow.phone[locale]}</p>
                <p className="font-semibold text-rd-ink">{brand.contact.phone[locale]}</p>
              </div>
            </div>
            <p className="flex gap-2.5 rounded-2xl bg-peach px-4 py-3 text-[14.5px] leading-[1.6] text-sindoor-dark ring-1 ring-gold/40">
              <Icon icon={AlertCircleIcon} size={20} className="mt-0.5 shrink-0" />
              {s.howNow.caution[locale]}
            </p>
          </div>
        </div>
      </section>

      <CtaBand icon={Clock01Icon} title={s.cta.title[locale]} lead={s.cta.lead[locale]}>
        <NavLink route="darshan" locale={locale} comingSoon={m.comingSoon} className={buttonVariants({ variant: "gold", size: "lg" })}>
          {s.cta.button[locale]}
          <Icon icon={ArrowRight02Icon} size={18} />
        </NavLink>
      </CtaBand>
      <Invocation text={m.jaiShriHanuman} />
    </SitePage>
  );
}
