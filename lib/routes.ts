/**
 * Ramdoot routes (PRD GLB-02 nav). `ready: false` = the page is built in a later milestone;
 * components render it as a non-linked, aria-disabled item instead of a dead link.
 * Flip to true in the milestone that ships the page.
 */
import type { Messages } from "@/messages/hi";

export type RouteKey = keyof Messages["nav"];

export const routes: Record<RouteKey, { path: string; ready: boolean }> = {
  home: { path: "/", ready: false }, // "/" still serves the landing-kit page until M2
  about: { path: "/parichay", ready: false },
  darshan: { path: "/darshan", ready: false },
  path: { path: "/path", ready: false },
  seva: { path: "/seva", ready: false },
  utsav: { path: "/utsav", ready: false },
  articles: { path: "/lekh", ready: false },
  contact: { path: "/sampark", ready: false },
  timings: { path: "/darshan", ready: false },
  live: { path: "/live", ready: false },
  daan: { path: "/daan", ready: false },
};

/** Header order (GLB-02); entries with `menu` get a ▾ dropdown in M2. */
export const headerNav: { key: RouteKey; menu?: boolean }[] = [
  { key: "home" },
  { key: "about", menu: true },
  { key: "darshan", menu: true },
  { key: "path", menu: true },
  { key: "seva" },
  { key: "utsav" },
  { key: "articles" },
  { key: "contact" },
];

/** Mobile bottom tab bar (DESIGN §4): होम, समय, लाइव (raised centre), पाठ, दान. */
export const tabNav: RouteKey[] = ["home", "timings", "live", "path", "daan"];
