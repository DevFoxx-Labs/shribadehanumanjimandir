import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { templeTimings } from "@/content/temple/timings";
import { getDb } from "@/lib/server/db";
import { istDate, type TimingConfig } from "@/lib/timings";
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
