import { Icon } from "@/components/icon";
import { contentIcons } from "@/components/ramdoot/content-icons";
import { NavLink } from "@/components/ramdoot/nav-link";
import { quickActions } from "@/content/temple/home";
import type { Locale } from "@/lib/i18n";
import { featureOn, routeOn } from "@/lib/routes";
import type { Messages } from "@/messages/hi";

const item = "flex min-h-[92px] flex-col items-center justify-center gap-2 rounded-2xl px-2 py-3 text-center text-[14px] font-semibold leading-tight text-rd-ink transition-colors hover:bg-cream aria-disabled:opacity-60 sm:text-[15px]";
const badge = "flex size-11 items-center justify-center rounded-full bg-linear-to-b from-peach to-cream-2 text-sindoor-dark ring-1 ring-gold/40";

/**
 * One-tap actions under the hero (PRD "one simple click"): white bar overlapping the hero edge.
 * Items of switched-off modules are left out, never shown disabled.
 */
export function QuickBar({ locale, m }: { locale: Locale; m: Messages }) {
  const items = quickActions.filter((a) => ("route" in a ? routeOn(a.route) && featureOn(a.feature) : true));
  return (
    <nav aria-label={m.quickActions} className="relative z-10 mx-auto -mt-12 max-w-[1180px] px-4 xl:px-0">
      <ul
        className="grid grid-cols-3 gap-1 rounded-[22px] border border-rd-line bg-paper p-2 shadow-rd-card lg:grid-flow-col lg:auto-cols-fr lg:grid-cols-none"
      >
        {items.map((a) => {
          const body = (
            <>
              <span className={badge}>
                <Icon icon={contentIcons[a.icon]} size={22} />
              </span>
              {a.label[locale]}
            </>
          );
          return (
            <li key={a.id}>
              {"route" in a ? (
                <NavLink route={a.route} locale={locale} comingSoon={m.comingSoon} className={item}>
                  {body}
                </NavLink>
              ) : (
                <a href={a.href} className={item}>
                  {body}
                </a>
              )}
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
