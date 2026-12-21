/**
 * Capacity (Plan D8): every change is one conditional UPDATE, so parallel checkouts can never
 * take more than the pool has (the CHECK constraint is the last line of defence).
 */
import { and, eq, sql } from "drizzle-orm";
import type { Tx } from "../audit.ts";
import type { Db } from "../db/client.ts";
import { capacityPools } from "../db/schema.ts";

type Q = Db | Tx;

/** Reserve `n` unpaid units. False = not enough left. */
export async function holdUnits(q: Q, poolId: string, n: number): Promise<boolean> {
  const r = await q
    .update(capacityPools)
    .set({ held: sql`${capacityPools.held} + ${n}` })
    .where(and(eq(capacityPools.id, poolId), sql`${capacityPools.held} + ${capacityPools.booked} + ${n} <= ${capacityPools.capacity}`))
    .returning({ id: capacityPools.id });
  return r.length === 1;
}

export async function releaseUnits(q: Q, poolId: string, n: number): Promise<void> {
  await q
    .update(capacityPools)
    .set({ held: sql`${capacityPools.held} - ${n}` })
    .where(and(eq(capacityPools.id, poolId), sql`${capacityPools.held} >= ${n}`));
}

/** Paid: held units become booked. */
export async function confirmHeldUnits(q: Q, poolId: string, n: number): Promise<boolean> {
  const r = await q
    .update(capacityPools)
    .set({ held: sql`${capacityPools.held} - ${n}`, booked: sql`${capacityPools.booked} + ${n}` })
    .where(and(eq(capacityPools.id, poolId), sql`${capacityPools.held} >= ${n}`))
    .returning({ id: capacityPools.id });
  return r.length === 1;
}

/** Paid after the hold expired: book only if there is still room. False = sold out (refund the line). */
export async function bookUnits(q: Q, poolId: string, n: number): Promise<boolean> {
  const r = await q
    .update(capacityPools)
    .set({ booked: sql`${capacityPools.booked} + ${n}` })
    .where(and(eq(capacityPools.id, poolId), sql`${capacityPools.held} + ${capacityPools.booked} + ${n} <= ${capacityPools.capacity}`))
    .returning({ id: capacityPools.id });
  return r.length === 1;
}

/** Creates a pool (or returns the existing one): used by Phase E/G when a slot or batch is published. */
export async function ensurePool(q: Q, key: string, capacity: number): Promise<string> {
  if (!/^[a-z0-9:_-]{1,120}$/.test(key) || !Number.isSafeInteger(capacity) || capacity < 0) throw new Error("bad pool");
  await q.insert(capacityPools).values({ key, capacity }).onConflictDoNothing({ target: capacityPools.key });
  const [row] = await q.select({ id: capacityPools.id }).from(capacityPools).where(eq(capacityPools.key, key)).limit(1);
  return row.id;
}

/** A paid booking given back (cancelled or moved to another day): its place is free again. */
export async function releaseBookedUnits(q: Q, poolId: string, n: number): Promise<boolean> {
  const r = await q
    .update(capacityPools)
    .set({ booked: sql`${capacityPools.booked} - ${n}` })
    .where(and(eq(capacityPools.id, poolId), sql`${capacityPools.booked} >= ${n}`))
    .returning({ id: capacityPools.id });
  return r.length === 1;
}

/**
 * Stock (Phase G): staff say how many are on the shelf now. Capacity becomes held + booked + n in
 * one UPDATE, so units already held by open checkouts or sold stay counted.
 */
export async function setAvailableUnits(q: Q, poolId: string, n: number): Promise<void> {
  if (!Number.isSafeInteger(n) || n < 0 || n > 100000) throw new Error("bad stock");
  await q
    .update(capacityPools)
    .set({ capacity: sql`${capacityPools.held} + ${capacityPools.booked} + ${n}` })
    .where(eq(capacityPools.id, poolId));
}

/** Units still free in a pool (capacity − held − booked). */
export async function availableUnits(q: Q, poolId: string): Promise<number> {
  const [row] = await q.select({ left: sql<number>`${capacityPools.capacity} - ${capacityPools.held} - ${capacityPools.booked}` }).from(capacityPools).where(eq(capacityPools.id, poolId)).limit(1);
  return row ? Number(row.left) : 0;
}
