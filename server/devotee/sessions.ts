/**
 * Devotee sessions (PRD ACC-10): created by a verified phone OTP. The cookie holds a random
 * token, the table its SHA-256. Idle 7 days, at most 30 days; sign-out deletes the row.
 */
import { eq } from "drizzle-orm";
import { randomToken, sha256 } from "../auth/crypto.ts";
import type { Db } from "../db/client.ts";
import { devoteeSessions, devotees } from "../db/schema.ts";

export const DEVOTEE_IDLE_MS = 7 * 24 * 60 * 60 * 1000;
export const DEVOTEE_MAX_MS = 30 * 24 * 60 * 60 * 1000;

export type Devotee = { id: string; phone: string; email: string | null; name: string | null };

export async function createDevoteeSession(db: Db, devoteeId: string, meta: { ipMasked: string | null; userAgent: string | null }, now: Date): Promise<string> {
  const token = randomToken();
  await db.insert(devoteeSessions).values({
    id: sha256(token),
    devoteeId,
    createdAt: now,
    lastSeenAt: now,
    expiresAt: new Date(now.getTime() + DEVOTEE_MAX_MS),
    ipMasked: meta.ipMasked,
    userAgent: meta.userAgent?.slice(0, 200) ?? null,
  });
  return token;
}

export async function readDevoteeSession(db: Db, token: string | undefined, now: Date): Promise<{ sessionId: string; devotee: Devotee } | null> {
  if (!token || token.length > 100) return null;
  const id = sha256(token);
  const [row] = await db.select({ s: devoteeSessions, d: devotees }).from(devoteeSessions).innerJoin(devotees, eq(devotees.id, devoteeSessions.devoteeId)).where(eq(devoteeSessions.id, id)).limit(1);
  if (!row) return null;
  if (row.s.expiresAt <= now || now.getTime() - row.s.lastSeenAt.getTime() > DEVOTEE_IDLE_MS) {
    await db.delete(devoteeSessions).where(eq(devoteeSessions.id, id));
    return null;
  }
  if (now.getTime() - row.s.lastSeenAt.getTime() > 60 * 60 * 1000) {
    await db.update(devoteeSessions).set({ lastSeenAt: now }).where(eq(devoteeSessions.id, id));
  }
  // An erased account (ACC-13) never has a session again: its sessions were deleted with it.
  if (row.d.deletedAt || !row.d.phone) {
    await db.delete(devoteeSessions).where(eq(devoteeSessions.id, id));
    return null;
  }
  return { sessionId: id, devotee: { id: row.d.id, phone: row.d.phone, email: row.d.email, name: row.d.name } };
}

export async function endDevoteeSession(db: Db, token: string | undefined): Promise<void> {
  if (!token || token.length > 100) return;
  await db.delete(devoteeSessions).where(eq(devoteeSessions.id, sha256(token)));
}
