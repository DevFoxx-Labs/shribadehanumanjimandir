import Link from "next/link";
import type { ReactNode } from "react";
import { localePath, type Locale } from "@/lib/i18n";
import { routeOn, routes, type RouteKey } from "@/lib/routes";

/** Link to a Ramdoot route, or an aria-disabled span while the route is not built yet (no dead links). */
export function NavLink({
  route,
  locale,
  className,
  children,
  current,
  comingSoon,
  hash,
}: {
  route: RouteKey;
  /** Section on the target page, without "#" (e.g. "itihas"). */
  hash?: string;
  locale: Locale;
  className?: string;
  children: ReactNode;
  current?: boolean;
  comingSoon: string;
}) {
  // A switched-off module is removed from every surface, never shown disabled.
  if (!routeOn(route)) return null;
  const r = routes[route];
  if (!r.ready) {
    return (
      <span className={className} aria-disabled="true" title={comingSoon} aria-current={current ? "page" : undefined}>
        {children}
      </span>
    );
  }
  return (
    <Link href={`${localePath(locale, r.path)}${hash ? `#${hash}` : ""}`} className={className} aria-current={current ? "page" : undefined}>
      {children}
    </Link>
  );
}
