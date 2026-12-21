import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { templeTimings } from "@/content/temple/timings";
import { getDb } from "@/lib/server/db";
import { istDate, type TimingConfig } from "@/lib/timings";
import { brand } from "@/lib/site";
import { daanTag, listActivePurposes } from "@/server/daan/purposes";
import { listPublicSevas, sevaTag } from "@/server/seva/catalog";
import { listPublicProducts, prasadTag } from "@/server/prasad/catalog";
import { maskToWeekdays } from "@/server/seva/rules";
import { embedUrl, getLive, liveTag } from "@/server/live/settings";
import { sitePages } from "@/server/ramnaam/ramnaam";
import { eventsTag, listOpenEvents, type PublicEvent } from "@/server/events/events";
import { fyOf } from "@/server/daan/rules";
import { publicIncome, transparencyTag, type PublicIncome } from "@/server/daan/transparency";
import { currentCrowd, latestShringar, listActiveOverrides, listLiveNotices, listUtsavDates, overridesToDateRules, tags } from "@/server/services/operations";

/**
 * Operational data for the public (static) pages (Plan C5). Each getter is cached and tagged;
 * an admin publish calls updateTag(tag) and the pages that use it regenerate. Without a
 * database (or during a PGlite build) each one returns the repo data, so the site always
 * renders. A database error also falls back (and is logged), never a broken page.
 */
async function withDb<T>(fallback: T, read: (db: NonNullable<Awaited<ReturnType<typeof getDb>>>) => Promise<T>): Promise<T> {
  try {
    const db = await getDb();
    return db ? await read(db) : fallback;
  } catch (error) {
    console.error("[public-data] falling back to repo data:", (error as Error).message);
    return fallback;
  }
}

/** Repo schedule + staff date rules (closures, festival hours) from today on. */
export async function getTimingConfig(): Promise<TimingConfig> {
  "use cache";
  cacheTag(tags.timings);
  cacheLife("days");
  const base: TimingConfig = templeTimings;
  return withDb(base, async (db) => {
    const rules = overridesToDateRules(await listActiveOverrides(db, istDate(new Date()).date));
    return { ...base, dates: [...(base.dates ?? []), ...rules] };
  });
}

export type PublicNotice = { id: string; level: "info" | "important" | "urgent"; text: { hi: string; en: string }; endsAt: string };

export async function getNotices(): Promise<PublicNotice[]> {
  "use cache";
  cacheTag(tags.notices);
  cacheLife("minutes");
  return withDb([], async (db) => {
    const now = new Date();
    return (await listLiveNotices(db, now))
      .filter((n) => n.startsAt <= now)
      .map((n) => ({ id: n.id, level: n.level, text: { hi: n.textHi, en: n.textEn }, endsAt: n.endsAt.toISOString() }));
  });
}

export type PublicCrowd = { level: "low" | "moderate" | "high" | "very_high"; at: string } | null;

/** Older than 6 hours = not shown (a stale "low" on a festival morning would mislead). */
export async function getCrowd(): Promise<PublicCrowd> {
  "use cache";
  cacheTag(tags.crowd);
  cacheLife("minutes");
  return withDb<PublicCrowd>(null, async (db) => {
    const row = await currentCrowd(db);
    if (!row || Date.now() - row.createdAt.getTime() > 6 * 3600_000) return null;
    return { level: row.level, at: row.createdAt.toISOString() };
  });
}

export type PublicShringar = { id: string; forDate: string; key: string; width: number; height: number } | null;

export async function getShringar(): Promise<PublicShringar> {
  "use cache";
  cacheTag(tags.shringar);
  cacheLife("hours");
  return withDb<PublicShringar>(null, async (db) => {
    const [row] = await latestShringar(db, 1);
    return row ? { id: row.id, forDate: row.forDate, key: row.objectKey, width: row.width, height: row.height } : null;
  });
}

/** Next confirmed date per festival slug (today or later). */
export async function getUtsavDates(): Promise<Record<string, { date: string; endDate: string | null }>> {
  "use cache";
  cacheTag(tags.utsav);
  cacheLife("days");
  return withDb({}, async (db) => {
    const out: Record<string, { date: string; endDate: string | null }> = {};
    for (const r of await listUtsavDates(db, istDate(new Date()).date)) out[r.slug] ??= { date: r.date, endDate: r.endDate };
    return out;
  });
}

/* ---------- Seva catalogue (Plan E2) ---------- */

export type PublicPackage = { id: string; title: { hi: string; en: string }; inclusions: { hi: string; en: string }; pricePaise: number; popular: boolean; proofPerBooking: boolean };
export type PublicSeva = {
  id: string;
  slug: string;
  title: { hi: string; en: string };
  summary: { hi: string; en: string };
  deity: { hi: string; en: string };
  what: { hi: string; en: string };
  by: { hi: string; en: string };
  where: { hi: string; en: string };
  startMinute: number;
  durationMinutes: number;
  weekdays: number[];
  utsavSlug: string | null;
  bookingCutoffHours: number;
  proofType: "video" | "photo";
  proofSlaHours: number;
  inPerson: boolean;
  cancelCutoffHours: number;
  cancelRefundPercent: number;
  packages: PublicPackage[];
};

/**
 * Published sevas with their packages (no capacity: that is read live on the booking page).
 * Empty while seva booking is switched off, with no database, or on a database error.
 */
export async function getPublicSevas(): Promise<PublicSeva[]> {
  "use cache";
  cacheTag(sevaTag);
  cacheLife("hours");
  if (!brand.features.sevaBooking) return [];
  return withDb<PublicSeva[]>([], async (db) =>
    (await listPublicSevas(db)).map(({ seva: s, packages }) => ({
      id: s.id,
      slug: s.slug,
      title: { hi: s.titleHi, en: s.titleEn },
      summary: { hi: s.summaryHi, en: s.summaryEn },
      deity: { hi: s.deityHi, en: s.deityEn },
      what: { hi: s.whatHi, en: s.whatEn },
      by: { hi: s.byHi, en: s.byEn },
      where: { hi: s.whereHi, en: s.whereEn },
      startMinute: s.startMinute,
      durationMinutes: s.durationMinutes,
      weekdays: maskToWeekdays(s.weekdayMask),
      utsavSlug: s.utsavSlug,
      bookingCutoffHours: s.bookingCutoffHours,
      proofType: s.proofType,
      proofSlaHours: s.proofSlaHours,
      inPerson: s.inPerson,
      cancelCutoffHours: s.cancelCutoffHours,
      cancelRefundPercent: s.cancelRefundPercent,
      packages: packages.map((p) => ({ id: p.id, title: { hi: p.titleHi, en: p.titleEn }, inclusions: { hi: p.inclusionsHi, en: p.inclusionsEn }, pricePaise: p.pricePaise, popular: p.popular, proofPerBooking: p.proofPerBooking })),
    })),
  );
}

export async function getPublicSeva(slug: string): Promise<PublicSeva | null> {
  return (await getPublicSevas()).find((s) => s.slug === slug) ?? null;
}

export type PublicPurpose = { id: string; title: { hi: string; en: string }; where: { hi: string; en: string } };

/** Donation purposes switched on by staff (Plan F1). Empty while donations are off or with no DB. */
export async function getPublicPurposes(): Promise<PublicPurpose[]> {
  "use cache";
  cacheTag(daanTag);
  cacheLife("hours");
  if (!brand.features.donations) return [];
  return withDb<PublicPurpose[]>([], async (db) => (await listActivePurposes(db)).map((p) => ({ id: p.id, title: { hi: p.titleHi, en: p.titleEn }, where: { hi: p.whereHi, en: p.whereEn } })));
}

export type PublicProduct = {
  id: string;
  slug: string;
  title: { hi: string; en: string };
  summary: { hi: string; en: string };
  isFood: boolean;
  weightGrams: number | null;
  ingredients: { hi: string; en: string } | null;
  shelfLifeDays: number | null;
  sanctumNote: { hi: string; en: string } | null;
  pricePaise: number;
  maxPerOrder: number;
  delivery: boolean;
  pickup: boolean;
};
export type PublicPrasad = {
  products: PublicProduct[];
  delivery: { feePaise: number; freeAbovePaise: number | null } | null;
  pickup: { where: { hi: string; en: string } } | null;
};

/** Published prasad with the modes that are live (Plan G1). Empty while prasad is off or with no DB. Stock is read live, never cached. */
export async function getPublicPrasad(): Promise<PublicPrasad> {
  "use cache";
  cacheTag(prasadTag);
  cacheLife("hours");
  const empty: PublicPrasad = { products: [], delivery: null, pickup: null };
  if (!brand.features.prasadShop) return empty;
  return withDb<PublicPrasad>(empty, async (db) => {
    const { products, modes, settings } = await listPublicProducts(db);
    return {
      products: products.map((p) => ({
        id: p.id,
        slug: p.slug,
        title: { hi: p.titleHi, en: p.titleEn },
        summary: { hi: p.summaryHi, en: p.summaryEn },
        isFood: p.isFood,
        weightGrams: p.weightGrams,
        ingredients: p.ingredientsHi && p.ingredientsEn ? { hi: p.ingredientsHi, en: p.ingredientsEn } : null,
        shelfLifeDays: p.shelfLifeDays,
        sanctumNote: p.sanctumNoteHi && p.sanctumNoteEn ? { hi: p.sanctumNoteHi, en: p.sanctumNoteEn } : null,
        pricePaise: p.pricePaise,
        maxPerOrder: p.maxPerOrder,
        delivery: p.delivery && modes.delivery,
        pickup: p.pickup && modes.pickup,
      })),
      delivery: modes.delivery && settings?.deliveryFeePaise != null ? { feePaise: settings.deliveryFeePaise, freeAbovePaise: settings.freeAbovePaise } : null,
      pickup: modes.pickup && settings?.pickupWhereHi && settings.pickupWhereEn ? { where: { hi: settings.pickupWhereHi, en: settings.pickupWhereEn } } : null,
    };
  });
}

export async function getPublicProduct(slug: string): Promise<{ product: PublicProduct; prasad: PublicPrasad } | null> {
  const prasad = await getPublicPrasad();
  const product = prasad.products.find((p) => p.slug === slug);
  return product ? { product, prasad } : null;
}

export type PublicLive = { embed: string | null; note: { hi: string; en: string } | null };

/** The live stream (Plan H5): the embed URL is built from a validated ID only, never stored. */
export async function getLiveStream(): Promise<PublicLive> {
  "use cache";
  cacheTag(liveTag);
  cacheLife("hours");
  return withDb<PublicLive>({ embed: null, note: null }, async (db) => {
    const live = await getLive(db);
    return { embed: live.source ? embedUrl(live.source) : null, note: live.note };
  });
}

/**
 * The site-wide Ram naam total for the static page (Plan I). Refreshed every few minutes, never
 * per submission (that would rebuild the page on every tap); the writer sees the live number.
 */
export async function getRamNaamPages(): Promise<number | null> {
  "use cache";
  cacheTag("ramnaam");
  cacheLife("minutes");
  return withDb<number | null>(null, (db) => sitePages(db));
}

/**
 * Open event sign-ups (Plan I batch 2) for the static /karyakram list: no seat counts (those are
 * read live on the sign-up page). Empty while events are off, with no database, or on an error.
 */
export async function getPublicEvents(): Promise<PublicEvent[]> {
  "use cache";
  cacheTag(eventsTag);
  cacheLife("hours");
  if (!brand.features.events) return [];
  return withDb<PublicEvent[]>([], (db) => listOpenEvents(db, new Date()));
}

/**
 * Public donation figures (Plan I batch 3): the current financial year to date and the one before,
 * from standing receipts, with the small-group rules of server/daan/transparency.ts. Null while
 * the page is off, with no database, or on an error (the page then says the figures are unavailable).
 */
export async function getPublicIncome(): Promise<{ years: PublicIncome[]; at: string } | null> {
  "use cache";
  cacheTag(transparencyTag);
  if (!brand.features.transparency) {
    cacheLife("hours");
    return null;
  }
  const result = await withDb<{ years: PublicIncome[]; at: string } | null>(null, async (db) => {
    const now = new Date();
    const current = fyOf(now);
    const y = Number(current.slice(0, 4)) - 1;
    const previous = `${y}-${String((y + 1) % 100).padStart(2, "0")}`;
    return { years: [await publicIncome(db, current), await publicIncome(db, previous)], at: now.toISOString() };
  });
  // No database (a PGlite build, an outage): try again in minutes, not hours.
  if (result) cacheLife("hours");
  else cacheLife("minutes");
  return result;
}
