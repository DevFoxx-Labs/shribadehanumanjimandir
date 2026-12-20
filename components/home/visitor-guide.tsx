import { Icon } from "@/components/icon";
import { contentIcons } from "@/components/ramdoot/content-icons";
import { OrnateHeading } from "@/components/ramdoot/ornate-heading";
import { NavLink } from "@/components/ramdoot/nav-link";
import { visitorGuide } from "@/content/temple/home";
import type { Locale } from "@/lib/i18n";
import type { Messages } from "@/messages/hi";

/** "यात्री मार्गदर्शिका": five entry points into the visitor guide and FAQs. */
export function VisitorGuide({ locale, m }: { locale: Locale; m: Messages }) {
  return (
    <section id="visitor-guide" aria-labelledby="guide-title" className="mx-auto max-w-[1180px] scroll-mt-20 px-4 pt-16 sm:pt-20 xl:px-0">
      <OrnateHeading id="guide-title" title={visitorGuide.title[locale]} />
      <ul className="mt-8 grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-5">
        {visitorGuide.items.map((g) => (
          <li key={g.id} className="last:col-span-2 sm:last:col-span-1">
            <NavLink
              route={g.route}
              hash={"hash" in g ? g.hash : undefined}
              locale={locale}
              comingSoon={m.comingSoon}
              className="rd-card flex h-full flex-col items-center p-4 text-center transition-colors hover:border-gold aria-disabled:opacity-75"
            >
              <span className="flex size-12 items-center justify-center rounded-full bg-peach text-sindoor-dark ring-1 ring-gold/40">
                <Icon icon={contentIcons[g.icon]} size={23} />
              </span>
              <span className="mt-3 font-head text-[16.5px] font-bold leading-snug text-maroon">{g.title[locale]}</span>
              <span className="mt-1 text-[13.5px] leading-[1.5] text-rd-ink-2">{g.body[locale]}</span>
            </NavLink>
          </li>
        ))}
      </ul>
    </section>
  );
}
