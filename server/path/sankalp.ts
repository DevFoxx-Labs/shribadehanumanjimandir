/**
 * Path sankalp on the account (PRD PATH-04, P2 "synced to the account if logged in"; Plan I).
 * A sankalp is a goal for one path text ("11 Hanuman Chalisa"); +1 is one conditional UPDATE, so
 * two tabs can't push it past the goal, and it closes itself when the goal is reached.
 */
import { and, desc, eq, isNotNull, isNull, sql } from "drizzle-orm";
import type { Db } from "../db/client.ts";
import { pathSankalps } from "../db/schema.ts";
import { InputError } from "../services/operations.ts";

import { SANKALP_GOALS } from "../../content/path/sankalp.ts";

export { SANKALP_GOALS };
export const MAX_OPEN_SANKALPS = 20;

export type Sankalp = { id: string; pathSlug: string; goal: number; count: number; createdAt: Date; completedAt: Date | null };

const columns = { id: pathSankalps.id, pathSlug: pathSankalps.pathSlug, goal: pathSankalps.goal, count: pathSankalps.count, createdAt: pathSankalps.createdAt, completedAt: pathSankalps.completedAt };

/** Starts a sankalp; an open one for the same path is returned as it is (no second copy). */
export async function startSankalp(db: Db, devoteeId: string, input: { pathSlug: unknown; goal: unknown }, knownSlugs: readonly string[], now: Date): Promise<Sankalp> {
  const slug = typeof input.pathSlug === "string" ? input.pathSlug : "";
  if (!knownSlugs.includes(slug)) throw new InputError("path", "choose a path from the list");
  const goal = Number(input.goal);
  if (!(SANKALP_GOALS as readonly number[]).includes(goal)) throw new InputError("goal", `one of ${SANKALP_GOALS.join(", ")}`);
  return db.transaction(async (tx) => {
    const [open] = await tx.select(columns).from(pathSankalps).where(and(eq(pathSankalps.devoteeId, devoteeId), eq(pathSankalps.pathSlug, slug), isNull(pathSankalps.completedAt))).limit(1);
    if (open) return open;
    const [{ n }] = await tx.select({ n: sql<number>`count(*)` }).from(pathSankalps).where(and(eq(pathSankalps.devoteeId, devoteeId), isNull(pathSankalps.completedAt)));
    if (Number(n) >= MAX_OPEN_SANKALPS) throw new InputError("goal", `at most ${MAX_OPEN_SANKALPS} open sankalps`);
    const [row] = await tx.insert(pathSankalps).values({ devoteeId, pathSlug: slug, goal, count: 0, createdAt: now, updatedAt: now }).onConflictDoNothing().returning(columns);
    if (row) return row;
    // A parallel request opened it first: return that one.
    const [again] = await tx.select(columns).from(pathSankalps).where(and(eq(pathSankalps.devoteeId, devoteeId), eq(pathSankalps.pathSlug, slug), isNull(pathSankalps.completedAt))).limit(1);
    return again;
  });
}

/** One path completed: +1 on the devotee's own open sankalp; closes it at the goal. */
export async function countPath(db: Db, devoteeId: string, sankalpId: unknown, now: Date): Promise<Sankalp> {
  const id = typeof sankalpId === "string" && /^[0-9a-f-]{36}$/.test(sankalpId) ? sankalpId : null;
  if (!id) throw new InputError("sankalp", "unknown");
  const [row] = await db
    .update(pathSankalps)
    .set({
      count: sql`${pathSankalps.count} + 1`,
      updatedAt: now,
      completedAt: sql`case when ${pathSankalps.count} + 1 >= ${pathSankalps.goal} then ${now.toISOString()}::timestamptz else null end`,
    })
    .where(and(eq(pathSankalps.id, id), eq(pathSankalps.devoteeId, devoteeId), isNull(pathSankalps.completedAt)))
    .returning(columns);
  if (!row) throw new InputError("sankalp", "unknown or already complete");
  return row;
}

/** The devotee drops an open sankalp (their own data: deleted, not kept). */
export async function dropSankalp(db: Db, devoteeId: string, sankalpId: unknown): Promise<void> {
  const id = typeof sankalpId === "string" && /^[0-9a-f-]{36}$/.test(sankalpId) ? sankalpId : null;
  if (!id) throw new InputError("sankalp", "unknown");
  const r = await db.delete(pathSankalps).where(and(eq(pathSankalps.id, id), eq(pathSankalps.devoteeId, devoteeId), isNull(pathSankalps.completedAt))).returning({ id: pathSankalps.id });
  if (!r.length) throw new InputError("sankalp", "unknown or already complete");
}

/** Open sankalps, then the 20 most recently completed. */
export async function listSankalps(db: Db, devoteeId: string): Promise<{ open: Sankalp[]; done: Sankalp[] }> {
  const [open, done] = await Promise.all([
    db.select(columns).from(pathSankalps).where(and(eq(pathSankalps.devoteeId, devoteeId), isNull(pathSankalps.completedAt))).orderBy(desc(pathSankalps.createdAt)),
    db.select(columns).from(pathSankalps).where(and(eq(pathSankalps.devoteeId, devoteeId), isNotNull(pathSankalps.completedAt))).orderBy(desc(pathSankalps.completedAt)).limit(20),
  ]);
  return { open, done };
}
