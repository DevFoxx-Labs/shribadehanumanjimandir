import Link from "next/link";
import type { ReactNode } from "react";
import { localePath, type Locale } from "@/lib/i18n";
import { routes, type RouteKey } from "@/lib/routes";

/** Link to a Ramdoot route, or an aria-disabled span while the route is not built yet (no dead links). */
export function NavLink({
  route,
  locale,
  className,
  children,
  current,
  comingSoon,
}: {
  route: RouteKey;
  locale: Locale;
  className?: string;
  children: ReactNode;
  current?: boolean;
  comingSoon: string;
}) {
  const r = routes[route];
  if (!r.ready) {
    return (
      <span className={className} aria-disabled="true" title={comingSoon} aria-current={current ? "page" : undefined}>
        {children}
      </span>
    );
  }
  return (
    <Link href={localePath(locale, r.path)} className={className} aria-current={current ? "page" : undefined}>
      {children}
    </Link>
  );
}
