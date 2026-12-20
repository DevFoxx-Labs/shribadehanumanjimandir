import { ArrowRight02Icon, Calendar03Icon, LiveStreaming02Icon } from "@hugeicons/core-free-icons";
import Image from "next/image";
import { Icon } from "@/components/icon";
import { NavLink } from "@/components/ramdoot/nav-link";
import { buttonVariants } from "@/components/ui/button";
import { discover, hero, homeImages } from "@/content/temple/home";
import type { Locale } from "@/lib/i18n";
import { routeOn } from "@/lib/routes";
import { brand } from "@/lib/site";
import { cn } from "@/lib/utils";
import type { Messages } from "@/messages/hi";

/**
 * Home hero (home design 2026-12-20): maroon band, invocation, gold H1 (the temple's name), the
 * "lete Hanuman" tagline, two CTAs and three in-page links; the darshan image on the right is the
 * page's single high-priority image. The H1 is plain server-rendered text and is never faded in.
 * Secondary CTA: live darshan when that module is on, else temple history.
 */
export function HomeHero({ locale, m }: { locale: Locale; m: Messages }) {
  const liveOn = routeOn("live");
  const secondary = "inline-flex h-[52px] items-center gap-2 rounded-full border-[1.5px] border-gold-light/70 px-[22px] text-[16px] font-semibold text-on-dark-head transition-colors hover:bg-white/10 aria-disabled:opacity-70";
  return (
    <section aria-labelledby="home-title" className="relative overflow-hidden bg-linear-to-br from-maroon-dark via-maroon to-maroon-dark text-on-dark">
      {/* Soft saffron glow behind the image (decorative). */}
      <div aria-hidden className="pointer-events-none absolute -right-40 top-1/2 size-[640px] -translate-y-1/2 rounded-full bg-[radial-gradient(circle,rgb(242_140_40/0.28),transparent_65%)]" />
      <div className="relative mx-auto grid max-w-[1280px] items-center gap-8 px-4 pb-20 pt-9 sm:pt-12 lg:grid-cols-[1fr_1.05fr] lg:gap-10 lg:pb-28 lg:pt-14 xl:px-6">
        <div className="text-center lg:text-left">
          <p lang="hi" className="font-sacred text-[18px] text-marigold sm:text-[21px]">{hero.invocation.hi}</p>
          <h1 id="home-title" className="mt-3 font-head text-[34px] font-bold leading-[1.2] text-on-dark-head sm:text-[48px] lg:text-[54px]">
            <span className="bg-linear-to-b from-[#ffe7b8] via-gold-light to-marigold bg-clip-text text-transparent">{brand.name[locale]}</span>
          </h1>
          <p className="mt-2.5 font-head text-[18px] font-semibold text-gold-light sm:text-[22px]">{brand.tagline[locale]}</p>
          <div aria-hidden className="mx-auto mt-4 flex w-48 items-center gap-2 lg:mx-0">
            <span className="h-px flex-1 bg-linear-to-r from-transparent to-gold-light" />
            <span className="text-[12px] text-gold-light">✦</span>
            <span className="h-px flex-1 bg-linear-to-l from-transparent to-gold-light" />
          </div>
          <p className="mt-4 text-[17px] leading-[1.6] text-on-dark sm:text-[19px]">{hero.lead[locale]}</p>

          <div className="mt-7 flex flex-wrap justify-center gap-3 lg:justify-start">
            <a href="#plan-darshan" className={buttonVariants({ variant: "gold", size: "lg" })}>
              <Icon icon={Calendar03Icon} size={19} />
              {hero.planVisit[locale]}
            </a>
            {liveOn ? (
              <NavLink route="live" locale={locale} comingSoon={m.comingSoon} className={secondary}>
                <Icon icon={LiveStreaming02Icon} size={19} />
                {hero.watchLive[locale]}
              </NavLink>
            ) : (
              <NavLink route="about" hash="itihas" locale={locale} comingSoon={m.comingSoon} className={secondary}>
                {discover.more[locale]}
                <Icon icon={ArrowRight02Icon} size={18} />
              </NavLink>
            )}
          </div>

          <ul className="mt-5 flex flex-wrap items-center justify-center gap-x-1 text-[14.5px] text-on-dark-muted lg:justify-start">
            {hero.links.map((l, i) => (
              <li key={l.href} className="flex items-center gap-1">
                {i > 0 ? <span aria-hidden className="text-gold-light">•</span> : null}
                <a href={l.href} className="rounded px-1.5 py-2 underline-offset-4 hover:text-on-dark-head hover:underline">
                  {l.label[locale]}
                </a>
              </li>
            ))}
          </ul>
        </div>

        <figure className="relative mx-auto w-full max-w-[620px]">
          <div className="relative overflow-hidden rounded-[22px] border border-gold/50 shadow-[0_20px_60px_-20px_rgb(0_0_0/0.6)] lg:rounded-[28px]">
            <Image
              src={homeImages.hero.src}
              alt={homeImages.hero.alt[locale]}
              preload
              sizes="(min-width: 1024px) 620px, 100vw"
              className="aspect-2/1 h-auto w-full object-cover object-center"
            />
            <div aria-hidden className="pointer-events-none absolute inset-0 rounded-[inherit] shadow-[inset_0_0_40px_rgb(74_18_11/0.55)]" />
          </div>
          <figcaption className={cn("absolute bottom-3 left-3 rounded-full bg-maroon-dark/85 px-3 py-1 text-[12px] font-semibold text-on-dark-head backdrop-blur-sm")}>
            {hero.imageTag[locale]}
          </figcaption>
        </figure>
      </div>
      {/* Gold edge that the quick bar overlaps. */}
      <div aria-hidden className="absolute inset-x-0 bottom-0 h-px bg-linear-to-r from-transparent via-gold to-transparent" />
    </section>
  );
}
