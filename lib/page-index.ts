/**
 * Every public page path (no locale prefix) for the sitemap and llms.txt: the ready routes from
 * lib/routes.ts plus each detail page under them (path texts, festivals, articles) and the legal
 * notices. A detail page is listed only while its parent route is ready and switched on.
 */
import { legalDocs } from "@/content/legal";
import { articles } from "@/content/lekh";
import { pathTexts } from "@/content/path";
import { utsavList } from "@/content/temple/utsav";
import { publicPaths, routeOn, routes, type RouteKey } from "@/lib/routes";

export function sitePaths(): string[] {
  const live = (k: RouteKey) => routes[k].ready && routeOn(k);
  const details = [
    ...(live("path") ? pathTexts.map((t) => `/path/${t.slug}`) : []),
    ...(live("utsav") ? utsavList.map((u) => `/utsav/${u.slug}`) : []),
    ...(live("articles") ? articles.map((a) => `/lekh/${a.slug}`) : []),
  ];
  return [...publicPaths(), ...details, "/legal", ...legalDocs.map((d) => `/legal/${d.slug}`)];
}
