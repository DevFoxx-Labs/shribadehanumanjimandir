/**
 * Fixed-window rate limit in the database (one atomic upsert), so it holds across instances.
 * Returns whether this hit is allowed and, if not, how many seconds until the window resets.
 */
import { sql } from "drizzle-orm";
import type { Db } from "../db/client.ts";
import { authThrottle } from "../db/schema.ts";

export async function hit(db: Db, key: string, limit: number, windowSec: number, now: Date): Promise<{ allowed: boolean; retryAfter: number }> {
  const cutoff = new Date(now.getTime() - windowSec * 1000);
  const [row] = await db
    .insert(authThrottle)
    .values({ key, windowStart: now, count: 1 })
    .onConflictDoUpdate({
      target: authThrottle.key,
      set: {
        count: sql`case when ${authThrottle.windowStart} < ${cutoff.toISOString()}::timestamptz then 1 else ${authThrottle.count} + 1 end`,
        windowStart: sql`case when ${authThrottle.windowStart} < ${cutoff.toISOString()}::timestamptz then ${now.toISOString()}::timestamptz else ${authThrottle.windowStart} end`,
      },
    })
    .returning({ count: authThrottle.count, windowStart: authThrottle.windowStart });
  const allowed = row.count <= limit;
  const retryAfter = allowed ? 0 : Math.max(1, Math.ceil((row.windowStart.getTime() + windowSec * 1000 - now.getTime()) / 1000));
  return { allowed, retryAfter };
}

/** Retention (Plan H6): a window older than 2 days can no longer limit anything; its key (which may name a devotee or a masked IP) goes. */
export async function purgeThrottle(db: Db, now: Date): Promise<number> {
  const cutoff = new Date(now.getTime() - 2 * 86_400_000).toISOString();
  const rows = await db.delete(authThrottle).where(sql`${authThrottle.windowStart} < ${cutoff}::timestamptz`).returning({ key: authThrottle.key });
  return rows.length;
}
