import { ArrowRight02Icon, Route02Icon } from "@hugeicons/core-free-icons";
import Image from "next/image";
import { Icon } from "@/components/icon";
import { OrnateHeading } from "@/components/ramdoot/ornate-heading";
import { NavLink } from "@/components/ramdoot/nav-link";
import { homeImages, prayagraj } from "@/content/temple/home";
import type { Locale } from "@/lib/i18n";
import type { Messages } from "@/messages/hi";

/** "मंदिर के आसपास प्रयागराज": ghats panorama, three nearby places and the visit-plan tile. */
export function ExplorePrayagraj({ locale, m }: { locale: Locale; m: Messages }) {
  return (
    <section aria-labelledby="prayagraj-title" className="mx-auto max-w-[1180px] px-4 pt-16 sm:pt-20 xl:px-0">
      <OrnateHeading id="prayagraj-title" title={prayagraj.title[locale]} lead={prayagraj.lead[locale]} />
      <div className="relative mt-8 overflow-hidden rounded-[22px] border border-rd-line shadow-rd-card">
        <Image src={homeImages.ghats.src} alt={homeImages.ghats.alt[locale]} sizes="(min-width: 1180px) 1180px, 100vw" className="aspect-4/1 h-auto w-full object-cover" />
      </div>
      <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {prayagraj.places.map((p) => (
          <li key={p.id} className="rd-card overflow-hidden">
            <Image src={p.src} alt={p.alt[locale]} sizes="(min-width: 1024px) 280px, (min-width: 640px) 50vw, 100vw" className="aspect-16/9 h-auto w-full object-cover" />
            <div className="p-4">
              <h3 className="font-head text-[18px] font-bold text-maroon">{p.title[locale]}</h3>
              <p className="mt-1 text-[14.5px] leading-[1.6] text-rd-ink-2">{p.body[locale]}</p>
            </div>
          </li>
        ))}
        <li>
          <NavLink
            route="yatra"
            hash="yojana"
            locale={locale}
            comingSoon={m.comingSoon}
            className="flex h-full min-h-[180px] flex-col items-center justify-center gap-3 rounded-[18px] bg-linear-to-br from-maroon to-maroon-dark p-5 text-center text-on-dark-head shadow-rd-card aria-disabled:opacity-85"
          >
            <span className="flex size-12 items-center justify-center rounded-full bg-white/10 text-marigold ring-1 ring-gold/50">
              <Icon icon={Route02Icon} size={24} />
            </span>
            <span className="font-head text-[19px] font-bold">{prayagraj.plan[locale]}</span>
            <Icon icon={ArrowRight02Icon} size={20} className="text-marigold" />
          </NavLink>
        </li>
      </ul>
    </section>
  );
}
