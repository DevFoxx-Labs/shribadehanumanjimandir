/**
 * Staff sessions in the database (PRD ADM-12): the cookie holds a random token, the table its
 * SHA-256. Idle timeout 30 min, absolute 12 h; a password change, disabled account or new
 * sign-in rotation ends it. `mfaPassed` is false between the password and the 2FA step.
 */
import { and, eq, ne } from "drizzle-orm";
import type { Db } from "../db/client.ts";
import { staffSessions, staffUsers } from "../db/schema.ts";
import { randomToken, sha256 } from "./crypto.ts";

export const SESSION_IDLE_MS = 30 * 60 * 1000;
export const SESSION_MAX_MS = 12 * 60 * 60 * 1000;
/** Half-done sign-ins (password ok, no code yet) live 10 minutes at most. */
export const PENDING_MAX_MS = 10 * 60 * 1000;

export type SessionUser = { id: string; email: string; name: string; role: string; totpConfirmed: boolean };
export type LiveSession = { id: string; mfaPassed: boolean; user: SessionUser };

export async function createSession(db: Db, userId: string, mfaPassed: boolean, meta: { ipMasked: string | null; userAgent: string | null }, now: Date): Promise<string> {
  const token = randomToken();
  await db.insert(staffSessions).values({
    id: sha256(token),
    userId,
    mfaPassed,
    createdAt: now,
    lastSeenAt: now,
    expiresAt: new Date(now.getTime() + (mfaPassed ? SESSION_MAX_MS : PENDING_MAX_MS)),
    ipMasked: meta.ipMasked,
    userAgent: meta.userAgent?.slice(0, 200) ?? null,
  });
  return token;
}

/** The session for a cookie token, or null (and the row is deleted) when it is no longer valid. */
export async function readSession(db: Db, token: string | undefined, now: Date): Promise<LiveSession | null> {
  if (!token || token.length > 100) return null;
  const id = sha256(token);
  const [row] = await db
    .select({ s: staffSessions, u: staffUsers })
    .from(staffSessions)
    .innerJoin(staffUsers, eq(staffSessions.userId, staffUsers.id))
    .where(eq(staffSessions.id, id))
    .limit(1);
  if (!row) return null;
  const { s, u } = row;
  const dead =
    s.expiresAt <= now ||
    now.getTime() - s.lastSeenAt.getTime() > SESSION_IDLE_MS ||
    u.disabledAt !== null ||
    s.createdAt < u.passwordChangedAt;
  if (dead) {
    await db.delete(staffSessions).where(eq(staffSessions.id, id));
    return null;
  }
  if (now.getTime() - s.lastSeenAt.getTime() > 60_000) await db.update(staffSessions).set({ lastSeenAt: now }).where(eq(staffSessions.id, id));
  return { id, mfaPassed: s.mfaPassed, user: { id: u.id, email: u.email, name: u.name, role: u.role, totpConfirmed: u.totpConfirmedAt !== null } };
}

export async function deleteSession(db: Db, sessionId: string): Promise<void> {
  await db.delete(staffSessions).where(eq(staffSessions.id, sessionId));
}

/** Ends every session of a user except `keep` (after a password or role change). */
export async function deleteOtherSessions(db: Db, userId: string, keep?: string): Promise<void> {
  await db.delete(staffSessions).where(keep ? and(eq(staffSessions.userId, userId), ne(staffSessions.id, keep)) : eq(staffSessions.userId, userId));
}
