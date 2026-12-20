import { ArrowRight02Icon } from "@hugeicons/core-free-icons";
import { Icon } from "@/components/icon";
import { contentIcons } from "@/components/ramdoot/content-icons";
import { OrnateHeading } from "@/components/ramdoot/ornate-heading";
import { NavLink } from "@/components/ramdoot/nav-link";
import { offerings } from "@/content/temple/home";
import type { Locale } from "@/lib/i18n";
import { featureOn, routeOn } from "@/lib/routes";
import type { Messages } from "@/messages/hi";

/**
 * "ऑनलाइन सेवा व भक्ति अर्पण": every card is a switchable module (booking, donation, prasad,
 * live). Switched-off cards are left out; with none on, the whole section is left out.
 */
export function OnlineOfferings({ locale, m }: { locale: Locale; m: Messages }) {
  const items = offerings.items.filter((o) => featureOn(o.feature) && routeOn(o.route));
  if (items.length === 0) return null;
  return (
    <section aria-labelledby="offerings-title" className="mx-auto max-w-[1180px] px-4 pt-16 sm:pt-20 xl:px-0">
      <OrnateHeading id="offerings-title" title={offerings.title[locale]} lead={offerings.lead[locale]} />
      <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((o) => (
          <li key={o.id} className="rd-card flex gap-4 p-5">
            <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-linear-to-b from-marigold to-saffron text-brown">
              <Icon icon={contentIcons[o.icon]} size={23} />
            </span>
            <div className="flex flex-1 flex-col">
              <h3 className="font-head text-[18px] font-bold text-maroon">{o.title[locale]}</h3>
              <p className="mt-1 flex-1 text-[14.5px] leading-[1.6] text-rd-ink-2">{o.body[locale]}</p>
              <NavLink route={o.route} locale={locale} comingSoon={m.comingSoon} className="mt-3 inline-flex min-h-11 items-center gap-1.5 self-start font-semibold text-sindoor-dark hover:underline aria-disabled:opacity-60">
                {o.cta[locale]}
                <Icon icon={ArrowRight02Icon} size={17} />
              </NavLink>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
