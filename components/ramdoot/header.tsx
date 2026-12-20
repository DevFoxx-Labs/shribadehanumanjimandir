import { ArrowDown01Icon, FavouriteCircleIcon, Menu01Icon, Search01Icon } from "@hugeicons/core-free-icons";
import { Icon } from "@/components/icon";
import { BrandLockup } from "@/components/ramdoot/brand-mark";
import { LanguageToggle } from "@/components/ramdoot/language-toggle";
import { NavLink } from "@/components/ramdoot/nav-link";
import { buttonVariants } from "@/components/ui/button";
import { getMessages, type Locale } from "@/lib/i18n";
import { headerNav, type RouteKey } from "@/lib/routes";
import { cn } from "@/lib/utils";

/**
 * Header (§3): 78 px paper bar — lockup, nav pills (active = cream-2 + sindoor-dark),
 * EN/हिन्दी toggle, gold "दान करें". Mobile: logo + search + menu (<details>, no JS).
 * `path` is the current page path without the locale prefix (for the language toggle).
 */
export function Header({ locale, path, active }: { locale: Locale; path: string; active?: RouteKey }) {
  const m = getMessages(locale);
  return (
    <header className="relative border-b border-rd-line bg-paper">
      <div className="mx-auto flex h-[60px] max-w-[1200px] items-center gap-6 px-4 lg:h-[78px] xl:px-0">
        <div className="hidden lg:block">
          <BrandLockup locale={locale} />
        </div>
        <div className="lg:hidden">
          <BrandLockup locale={locale} compact />
        </div>

        <nav aria-label={m.menu} className="ml-auto hidden items-center gap-1.5 xl:flex">
          {headerNav.map(({ key, menu }) => (
            <NavLink
              key={key}
              route={key}
              locale={locale}
              current={key === active}
              comingSoon={m.comingSoon}
              className={cn(
                "flex items-center gap-1 rounded-full px-[13px] py-2 text-[15.5px] font-semibold transition-colors",
                key === active ? "bg-cream-2 text-sindoor-dark" : "text-rd-ink-2 hover:bg-cream-2/70",
              )}
            >
              {m.nav[key]}
              {menu ? <Icon icon={ArrowDown01Icon} size={14} /> : null}
            </NavLink>
          ))}
        </nav>

        <div className="ml-auto hidden items-center gap-2.5 sm:flex xl:ml-0">
          <LanguageToggle locale={locale} path={path} label={m.langToggleLabel} />
          <NavLink route="daan" locale={locale} comingSoon={m.comingSoon} className={buttonVariants({ variant: "gold", size: "sm" })}>
            <Icon icon={FavouriteCircleIcon} size={15} />
            {m.donate}
          </NavLink>
        </div>

        {/* Mobile / tablet: search + menu */}
        <div className="ml-auto flex items-center gap-1 sm:ml-0 xl:hidden">
          <button type="button" disabled title={m.comingSoon} aria-label={m.search} className="flex size-11 items-center justify-center rounded-full text-rd-ink-2 disabled:opacity-60">
            <Icon icon={Search01Icon} size={22} />
          </button>
          <details className="group">
            <summary aria-label={m.menu} className="flex size-11 cursor-pointer list-none items-center justify-center rounded-full text-rd-ink-2 hover:bg-cream-2 [&::-webkit-details-marker]:hidden">
              <Icon icon={Menu01Icon} size={22} />
            </summary>
            <div className="absolute inset-x-0 top-full z-40 border-b border-rd-line bg-paper px-4 pb-4 pt-2 shadow-rd-card">
              <nav aria-label={m.menu} className="grid gap-1">
                {headerNav.map(({ key }) => (
                  <NavLink
                    key={key}
                    route={key}
                    locale={locale}
                    current={key === active}
                    comingSoon={m.comingSoon}
                    className={cn("flex min-h-12 items-center rounded-xl px-3 text-[16px] font-semibold", key === active ? "bg-cream-2 text-sindoor-dark" : "text-rd-ink-2")}
                  >
                    {m.nav[key]}
                  </NavLink>
                ))}
              </nav>
              <div className="mt-3 flex items-center gap-2.5 sm:hidden">
                <LanguageToggle locale={locale} path={path} label={m.langToggleLabel} />
                <NavLink route="daan" locale={locale} comingSoon={m.comingSoon} className={buttonVariants({ variant: "gold", size: "sm" })}>
                  <Icon icon={FavouriteCircleIcon} size={15} />
                  {m.donate}
                </NavLink>
              </div>
            </div>
          </details>
        </div>
      </div>
    </header>
  );
}
