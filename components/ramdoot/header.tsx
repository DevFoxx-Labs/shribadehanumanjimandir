import { Calendar03Icon, Menu01Icon } from "@hugeicons/core-free-icons";
import { Icon } from "@/components/icon";
import { BrandLockup } from "@/components/ramdoot/brand-mark";
import { TextSizeControl } from "@/components/ramdoot/text-size-control";
import { BasketChip } from "@/components/commerce/basket-chip";
import { basketText } from "@/content/commerce/text";
import { localePath } from "@/lib/i18n";
import { LanguageToggle } from "@/components/ramdoot/language-toggle";
import { NavLink } from "@/components/ramdoot/nav-link";
import { buttonVariants } from "@/components/ui/button";
import { getMessages, type Locale } from "@/lib/i18n";
import { headerNav, type RouteKey } from "@/lib/routes";
import { brand } from "@/lib/site";
import { cn } from "@/lib/utils";

/**
 * Header (home design 2026-12-20): maroon bar with the temple lockup, nav pills (active =
 * saffron), हिं | En toggle and the gold "पूजा बुक करें" button. Mobile: lockup + menu
 * (<details>, no JS). Pages that aren't built yet show as dimmed text (NavLink).
 * `path` is the current page path without the locale prefix (for the language toggle).
 */
export function Header({ locale, path, active }: { locale: Locale; path: string; active?: RouteKey }) {
  const m = getMessages(locale);
  // Puja booking is a money module: no button at all while it is switched off.
  const bookPuja = brand.features.sevaBooking ? (
    <NavLink route="seva" locale={locale} comingSoon={m.comingSoon} className={buttonVariants({ variant: "gold", size: "sm" })}>
      <Icon icon={Calendar03Icon} size={16} />
      {m.bookPuja}
    </NavLink>
  ) : null;
  // Basket chip only while checkout exists (a money module is on); hidden while the basket is empty.
  const chip = brand.features.checkout ? <BasketChip href={localePath(locale, "/tokri")} label={basketText.chip[locale]} /> : null;
  return (
    <header className="relative z-30 border-b border-gold/40 bg-linear-to-r from-maroon-dark via-maroon to-maroon-dark text-on-dark">
      <div className="mx-auto flex h-16 max-w-[1280px] items-center gap-4 px-4 lg:h-[74px] xl:px-6">
        <div className="min-w-0">
          <BrandLockup locale={locale} tone="dark" compact />
        </div>

        <nav aria-label={m.menu} className="ml-auto hidden items-center gap-0.5 xl:flex">
          {headerNav.map((key) => (
            <NavLink
              key={key}
              route={key}
              locale={locale}
              current={key === active}
              comingSoon={m.comingSoon}
              className={cn(
                "rounded-full px-3.5 py-1.5 text-[15px] font-semibold transition-colors",
                key === active ? "bg-linear-to-b from-marigold to-saffron text-brown shadow-sm" : "text-on-dark hover:bg-white/10 hover:text-on-dark-head aria-disabled:opacity-75",
              )}
            >
              {m.nav[key]}
            </NavLink>
          ))}
        </nav>

        <div className="ml-auto hidden items-center gap-2.5 sm:flex xl:ml-2">
          <TextSizeControl label={m.reader.textSize} smaller={m.reader.smaller} larger={m.reader.larger} tone="dark" />
          <LanguageToggle locale={locale} path={path} label={m.langToggleLabel} tone="dark" />
          {bookPuja}
          {chip ? <div className="hidden xl:block">{chip}</div> : null}
        </div>

        {/* Mobile / tablet: menu. Search (FEATURE_LIST G4) gets its button here when it ships. */}
        <div className="flex items-center sm:ml-0 xl:hidden">
          {chip}
          <details className="group">
            <summary aria-label={m.menu} className="flex size-11 cursor-pointer list-none items-center justify-center rounded-full text-on-dark-head hover:bg-white/10 [&::-webkit-details-marker]:hidden">
              <Icon icon={Menu01Icon} size={24} />
            </summary>
            <div className="absolute inset-x-0 top-full z-40 border-b border-rd-line bg-paper px-4 pb-4 pt-2 text-rd-ink shadow-rd-card">
              <nav aria-label={m.menu} className="grid gap-1">
                {headerNav.map((key) => (
                  <NavLink
                    key={key}
                    route={key}
                    locale={locale}
                    current={key === active}
                    comingSoon={m.comingSoon}
                    className={cn("flex min-h-12 items-center rounded-xl px-3 text-[16px] font-semibold aria-disabled:opacity-60", key === active ? "bg-cream-2 text-sindoor-dark" : "text-rd-ink-2")}
                  >
                    {m.nav[key]}
                  </NavLink>
                ))}
              </nav>
              <div className="mt-3 flex flex-wrap items-center gap-2.5 sm:hidden">
                <TextSizeControl label={m.reader.textSize} smaller={m.reader.smaller} larger={m.reader.larger} />
                <LanguageToggle locale={locale} path={path} label={m.langToggleLabel} />
                {bookPuja}
              </div>
            </div>
          </details>
        </div>
      </div>
    </header>
  );
}
