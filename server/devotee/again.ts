/**
 * "My khata" overview and the "again" shortcuts (PRD ACC-11/12, Plan H1). A shortcut is only a
 * link to the normal form, prefilled: the server prices, re-validates and takes consent again
 * at checkout. Only items still on offer (published, active, not archived) are suggested.
 */
import { and, desc, eq, inArray, isNull, sql } from "drizzle-orm";
import type { Db } from "../db/client.ts";
import { bookings, daanPurposes, donations, prasadOrders, prasadProducts, sevaPackages, sevas } from "../db/schema.ts";

export type AgainLink = { kind: "seva" | "daan" | "prasad"; titleHi: string; titleEn: string; href: string };

export async function khataOverview(db: Db, devoteeId: string) {
  const count = async (q: Promise<{ n: number }[]>) => Number((await q)[0]?.n ?? 0);
  const [bookingsAll, bookingsOpen, donationsAll, ordersAll, ordersOpen] = await Promise.all([
    count(db.select({ n: sql<number>`count(*)` }).from(bookings).where(eq(bookings.devoteeId, devoteeId))),
    count(db.select({ n: sql<number>`count(*)` }).from(bookings).where(and(eq(bookings.devoteeId, devoteeId), inArray(bookings.status, ["confirmed", "scheduled", "performed"])))),
    count(db.select({ n: sql<number>`count(*)` }).from(donations).where(eq(donations.devoteeId, devoteeId))),
    count(db.select({ n: sql<number>`count(*)` }).from(prasadOrders).where(eq(prasadOrders.devoteeId, devoteeId))),
    count(db.select({ n: sql<number>`count(*)` }).from(prasadOrders).where(and(eq(prasadOrders.devoteeId, devoteeId), inArray(prasadOrders.status, ["placed", "packed", "dispatched", "ready"])))),
  ]);
  return { bookings: { all: bookingsAll, open: bookingsOpen }, donations: { all: donationsAll }, orders: { all: ordersAll, open: ordersOpen } };
}

/** Up to `per` distinct recent items of each kind, newest first, only if still offered. */
export async function againLinks(db: Db, devoteeId: string, per = 3): Promise<AgainLink[]> {
  const [sevaRows, daanRows, prasadRows] = await Promise.all([
    db
      .select({ slug: sevas.slug, packageId: bookings.packageId, titleHi: sevas.titleHi, titleEn: sevas.titleEn, at: bookings.createdAt })
      .from(bookings)
      .innerJoin(sevas, eq(sevas.id, bookings.sevaId))
      .innerJoin(sevaPackages, eq(sevaPackages.id, bookings.packageId))
      .where(and(eq(bookings.devoteeId, devoteeId), eq(sevas.published, true), isNull(sevas.archivedAt), isNull(sevaPackages.archivedAt)))
      .orderBy(desc(bookings.createdAt))
      .limit(30),
    db
      .select({ purposeId: donations.purposeId, amountPaise: donations.amountPaise, titleHi: daanPurposes.titleHi, titleEn: daanPurposes.titleEn })
      .from(donations)
      .innerJoin(daanPurposes, eq(daanPurposes.id, donations.purposeId))
      .where(and(eq(donations.devoteeId, devoteeId), eq(daanPurposes.active, true), isNull(daanPurposes.archivedAt)))
      .orderBy(desc(donations.createdAt))
      .limit(30),
    db
      .select({ slug: prasadProducts.slug, mode: prasadOrders.mode, qty: prasadOrders.qty, titleHi: prasadProducts.titleHi, titleEn: prasadProducts.titleEn })
      .from(prasadOrders)
      .innerJoin(prasadProducts, eq(prasadProducts.id, prasadOrders.productId))
      .where(and(eq(prasadOrders.devoteeId, devoteeId), eq(prasadProducts.published, true), isNull(prasadProducts.archivedAt)))
      .orderBy(desc(prasadOrders.createdAt))
      .limit(30),
  ]);
  const distinct = <T>(rows: T[], key: (r: T) => string) => rows.filter((r, i) => rows.findIndex((x) => key(x) === key(r)) === i).slice(0, per);
  return [
    ...distinct(sevaRows, (r) => `${r.slug}:${r.packageId}`).map((r) => ({ kind: "seva" as const, titleHi: r.titleHi, titleEn: r.titleEn, href: `/seva/${r.slug}?package=${r.packageId}` })),
    ...distinct(daanRows, (r) => `${r.purposeId}:${r.amountPaise}`).map((r) => ({ kind: "daan" as const, titleHi: r.titleHi, titleEn: r.titleEn, href: `/daan?purpose=${r.purposeId}&amount=${Math.round(Number(r.amountPaise) / 100)}` })),
    ...distinct(prasadRows, (r) => `${r.slug}:${r.mode}:${r.qty}`).map((r) => ({ kind: "prasad" as const, titleHi: r.titleHi, titleEn: r.titleEn, href: `/prasad/${r.slug}?mode=${r.mode}&qty=${r.qty}` })),
  ];
}
