import { ArrowRight02Icon } from "@hugeicons/core-free-icons";
import Image from "next/image";
import { Icon } from "@/components/icon";
import { contentIcons } from "@/components/ramdoot/content-icons";
import { OrnateHeading } from "@/components/ramdoot/ornate-heading";
import { NavLink } from "@/components/ramdoot/nav-link";
import { discover, hero, homeImages } from "@/content/temple/home";
import type { Locale } from "@/lib/i18n";
import type { Messages } from "@/messages/hi";

/** "मंदिर के दर्शन": gate image, short introduction, three highlights and the history link. */
export function Discover({ locale, m }: { locale: Locale; m: Messages }) {
  return (
    <section aria-labelledby="discover-title" className="mx-auto max-w-[1180px] px-4 pt-14 sm:pt-20 xl:px-0">
      <div className="grid items-center gap-8 lg:grid-cols-[0.95fr_1.05fr] lg:gap-12">
        <figure className="relative overflow-hidden rounded-[22px] border border-rd-line shadow-rd-card">
          <Image
            src={homeImages.gate.src}
            alt={homeImages.gate.alt[locale]}
            sizes="(min-width: 1024px) 540px, 100vw"
            className="aspect-16/9 h-auto w-full object-cover"
          />
          <figcaption className="absolute bottom-3 left-3 rounded-full bg-maroon-dark/80 px-3 py-1 text-[12px] font-semibold text-on-dark-head">
            {hero.imageTag[locale]}
          </figcaption>
        </figure>
        <div>
          <OrnateHeading id="discover-title" title={discover.title[locale]} align="start" />
          <p className="mt-4 text-[16px] leading-[1.8] text-rd-ink-2 sm:text-[17px]">{discover.body[locale]}</p>
          <ul className="mt-6 grid gap-3 sm:grid-cols-3">
            {discover.features.map((f) => (
              <li key={f.icon} className="flex items-center gap-3 rounded-2xl border border-rd-line bg-paper px-3.5 py-3 sm:flex-col sm:text-center">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-peach text-sindoor-dark ring-1 ring-gold/40">
                  <Icon icon={contentIcons[f.icon]} size={20} />
                </span>
                <span className="text-[14.5px] font-semibold leading-snug text-rd-ink">{f.label[locale]}</span>
              </li>
            ))}
          </ul>
          <NavLink
            route="about"
            hash="itihas"
            locale={locale}
            comingSoon={m.comingSoon}
            className="mt-6 inline-flex min-h-11 items-center gap-2 font-semibold text-sindoor-dark hover:underline aria-disabled:opacity-60"
          >
            {discover.more[locale]}
            <Icon icon={ArrowRight02Icon} size={18} />
          </NavLink>
        </div>
      </div>
    </section>
  );
}
