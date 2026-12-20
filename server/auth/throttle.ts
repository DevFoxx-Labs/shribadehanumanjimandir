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
