import { ArrowRight02Icon } from "@hugeicons/core-free-icons";
import { Icon } from "@/components/icon";
import { contentIcons } from "@/components/ramdoot/content-icons";
import { OrnateHeading } from "@/components/ramdoot/ornate-heading";
import { NavLink } from "@/components/ramdoot/nav-link";
import { buttonVariants } from "@/components/ui/button";
import { seva } from "@/content/temple/home";
import type { Locale } from "@/lib/i18n";
import { brand } from "@/lib/site";
import type { Messages } from "@/messages/hi";

/**
 * "पूजा व सेवा" maroon band: what can be offered at the temple. The list itself is information;
 * the "बुक करें" buttons appear only when puja booking (a money module) is switched on.
 */
export function SevaBand({ locale, m }: { locale: Locale; m: Messages }) {
  const booking = brand.features.sevaBooking;
  return (
    <section aria-labelledby="seva-title" className="relative mt-16 overflow-hidden bg-linear-to-b from-maroon to-maroon-dark py-14 text-on-dark sm:mt-20 sm:py-16">
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-px bg-linear-to-r from-transparent via-gold to-transparent" />
      <div className="mx-auto max-w-[1180px] px-4 xl:px-0">
        <OrnateHeading id="seva-title" title={seva.title[locale]} lead={seva.lead[locale]} tone="dark" />
        <ul className="mt-8 grid grid-cols-2 gap-3 sm:gap-3.5 lg:grid-cols-3 xl:grid-cols-6">
          {seva.items.map((s) => (
            <li key={s.id} className="flex flex-col rounded-[18px] border border-gold/40 bg-paper p-3 text-center sm:p-4 text-rd-ink shadow-[0_10px_30px_-18px_rgb(0_0_0/0.7)]">
              <span className="mx-auto flex size-12 items-center justify-center rounded-full bg-peach text-sindoor-dark ring-1 ring-gold/50">
                <Icon icon={contentIcons[s.icon]} size={23} />
              </span>
              <h3 className="mt-3 font-head text-[17.5px] font-bold text-maroon">{s.title[locale]}</h3>
              <p className="mt-1.5 flex-1 text-[14px] leading-[1.6] text-rd-ink-2">{s.body[locale]}</p>
              {booking ? (
                <NavLink route="seva" locale={locale} comingSoon={m.comingSoon} className={`${buttonVariants({ variant: "primary", size: "sm" })} mt-4 self-center`}>
                  {seva.book[locale]}
                </NavLink>
              ) : null}
            </li>
          ))}
        </ul>
        <div className="mt-8 text-center">
          <NavLink route="seva" locale={locale} comingSoon={m.comingSoon} className={buttonVariants({ variant: "gold", size: "lg" })}>
            {seva.all[locale]}
            <Icon icon={ArrowRight02Icon} size={18} />
          </NavLink>
        </div>
      </div>
    </section>
  );
}
