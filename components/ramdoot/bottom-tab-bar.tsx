import { Book02Icon, Clock01Icon, FavouriteCircleIcon, Home01Icon, LiveStreaming02Icon } from "@hugeicons/core-free-icons";
import type { IconSvgElement } from "@hugeicons/react";
import { Icon } from "@/components/icon";
import { NavLink } from "@/components/ramdoot/nav-link";
import type { Locale } from "@/lib/i18n";
import { tabNav, type RouteKey } from "@/lib/routes";
import { cn } from "@/lib/utils";
import type { Messages } from "@/messages/hi";

const icons: Partial<Record<RouteKey, IconSvgElement>> = {
  home: Home01Icon,
  timings: Clock01Icon,
  live: LiveStreaming02Icon,
  path: Book02Icon,
  daan: FavouriteCircleIcon,
};

/**
 * Mobile bottom tab bar (DESIGN §4): होम, समय, लाइव (raised sindoor centre button), पाठ, दान.
 * Fixed on phones with safe-area padding; `inline` renders it in place for the component gallery.
 */
export function BottomTabBar({ locale, m, active, inline = false }: { locale: Locale; m: Messages; active?: RouteKey; inline?: boolean }) {
  return (
    <nav
      aria-label={m.menu}
      className={cn(
        "grid h-[78px] border-t border-rd-line bg-paper px-1.5 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))]",
        inline ? "relative rounded-b-2xl" : "fixed inset-x-0 bottom-0 z-30 lg:hidden",
      )}
      style={{ gridTemplateColumns: `repeat(${tabNav.length}, minmax(0, 1fr))` }}
    >
      {tabNav.map((key) => {
        const centre = key === "live";
        const on = key === active;
        return (
          <NavLink
            key={key}
            route={key}
            locale={locale}
            current={on}
            comingSoon={m.comingSoon}
            className={cn("flex min-h-12 flex-col items-center gap-[3px] text-[11px] font-semibold", on || centre ? "text-sindoor" : "text-rd-muted", centre && "-mt-6")}
          >
            {centre ? (
              <span className="rd-mark-gradient flex size-[54px] items-center justify-center rounded-full text-white shadow-[0_0_0_5px_var(--color-paper)]">
                <Icon icon={icons[key]!} size={24} />
              </span>
            ) : (
              <Icon icon={icons[key]!} size={22} />
            )}
            {m.nav[key]}
          </NavLink>
        );
      })}
    </nav>
  );
}
