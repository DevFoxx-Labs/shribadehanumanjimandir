import Link from "next/link";
import { khataText as t } from "@/content/commerce/khata-text";
import { localePath, type Locale } from "@/lib/i18n";
import { brand, remindersReady } from "@/lib/site";
import { cn } from "@/lib/utils";

/**
 * The account's sections (Plan H1, PRD ACC-11). A switched-off module has no tab (never a
 * disabled one); the server pages 404 on their own as well.
 */
export function KhataTabs({ locale, path }: { locale: Locale; path: string }) {
  const f = brand.features;
  const tabs: { href: string; label: string }[] = [
    { href: "/khata", label: t.tabs.home[locale] },
    ...(f.sevaBooking ? [{ href: "/khata/seva", label: t.tabs.seva[locale] }] : []),
    ...(f.donations ? [{ href: "/khata/daan", label: t.tabs.daan[locale] }] : []),
    ...(f.prasadShop ? [{ href: "/khata/prasad", label: t.tabs.prasad[locale] }] : []),
    ...(remindersReady(process.env) ? [{ href: "/khata/yaad", label: t.tabs.yaad[locale] }] : []),
    ...(f.events ? [{ href: "/khata/karyakram", label: t.tabs.karyakram[locale] }] : []),
    { href: "/khata/path", label: t.tabs.path[locale] },
    { href: "/khata/sahmati", label: t.tabs.sahmati[locale] },
    { href: "/khata/data", label: t.tabs.data[locale] },
  ];
  return (
    <nav aria-label={t.tabsLabel[locale]} className="-mx-4 mb-6 overflow-x-auto px-4">
      <ul className="flex w-max gap-2">
        {tabs.map((tab) => {
          const current = path === tab.href;
          return (
            <li key={tab.href}>
              <Link
                href={localePath(locale, tab.href)}
                aria-current={current ? "page" : undefined}
                className={cn(
                  "inline-flex min-h-11 items-center rounded-full border px-4 text-[15px] font-semibold whitespace-nowrap",
                  current ? "border-sindoor bg-peach text-sindoor-dark" : "border-rd-line bg-white text-rd-ink-2 hover:bg-cream-2",
                )}
              >
                {tab.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
