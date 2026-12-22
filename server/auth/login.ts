/**
 * Staff sign-in (Plan C2, PRD ADM-12): password (Argon2id) → mandatory TOTP. One code path for
 * every way in; there is no other. Messages are generic so an attacker can't learn which
 * accounts exist. Every outcome that matters is in the audit log.
 *
 * Throttles: 20 tries per IP and 10 per email per 15 min; 5 code tries per session per 5 min.
 * Ten wrong passwords lock the account for 15 min.
 */
import { eq, sql } from "drizzle-orm";
import { recordAudit, type Actor } from "../audit.ts";
import type { Db } from "../db/client.ts";
import { staffUsers } from "../db/schema.ts";
import { isRole } from "../authz.ts";
import { open, openWithKeyring, seal, sha256 } from "./crypto.ts";
import { burnPasswordCheck, hashPassword, passwordProblem, verifyPassword } from "./password.ts";
import { createSession, deleteOtherSessions, deleteSession, readSession } from "./sessions.ts";
import { hit } from "./throttle.ts";
import { checkTotp, newTotpSecret, totpUri } from "./totp.ts";

export type Meta = { ipMasked: string | null; userAgent: string | null; now: Date };
type Fail = { ok: false; reason: "invalid" | "throttled"; retryAfter?: number };

const LOCK_AFTER = 10;
const LOCK_MS = 15 * 60 * 1000;

export const normaliseEmail = (email: unknown) => (typeof email === "string" ? email.trim().toLowerCase().slice(0, 254) : "");

export async function signInWithPassword(db: Db, input: { email: unknown; password: unknown }, meta: Meta): Promise<{ ok: true; token: string; needsEnrollment: boolean } | Fail> {
  const email = normaliseEmail(input.email);
  const password = typeof input.password === "string" ? input.password.slice(0, 256) : "";
  const byIp = await hit(db, `signin:ip:${meta.ipMasked ?? "unknown"}`, 20, 15 * 60, meta.now);
  const byEmail = await hit(db, `signin:email:${sha256(email)}`, 10, 15 * 60, meta.now);
  if (!byIp.allowed || !byEmail.allowed) return { ok: false, reason: "throttled", retryAfter: Math.max(byIp.retryAfter, byEmail.retryAfter) };
  if (!email || !password) return { ok: false, reason: "invalid" };

  const [user] = await db.select().from(staffUsers).where(eq(staffUsers.email, email)).limit(1);
  if (!user) {
    await burnPasswordCheck(password);
    return { ok: false, reason: "invalid" };
  }
  const actor: Actor = { id: user.id, email: user.email, role: user.role };
  const locked = user.lockedUntil !== null && user.lockedUntil > meta.now;
  const passwordOk = await verifyPassword(user.passwordHash, password);
  if (user.disabledAt || locked || !passwordOk) {
    if (!passwordOk && !user.disabledAt) {
      const failed = user.failedLogins + 1;
      await db.transaction(async (tx) => {
        await tx
          .update(staffUsers)
          .set(failed >= LOCK_AFTER ? { failedLogins: 0, lockedUntil: new Date(meta.now.getTime() + LOCK_MS) } : { failedLogins: sql`${staffUsers.failedLogins} + 1` })
          .where(eq(staffUsers.id, user.id));
        await recordAudit(tx, { actor, action: failed >= LOCK_AFTER ? "auth.locked" : "auth.password_failed", entity: "staff_user", entityId: user.id, ipMasked: meta.ipMasked });
      });
    }
    return { ok: false, reason: "invalid" };
  }
  await db.update(staffUsers).set({ failedLogins: 0, lockedUntil: null }).where(eq(staffUsers.id, user.id));
  const token = await createSession(db, user.id, false, meta, meta.now);
  return { ok: true, token, needsEnrollment: user.totpConfirmedAt === null };
}

/** Second step for an enrolled account. On success the pending session is replaced (no fixation). */
export async function verifySecondFactor(db: Db, input: { token: string | undefined; code: unknown }, key: Buffer, meta: Meta): Promise<{ ok: true; token: string } | Fail> {
  const session = await readSession(db, input.token, meta.now);
  if (!session || session.mfaPassed || !session.user.totpConfirmed) return { ok: false, reason: "invalid" };
  const limit = await hit(db, `mfa:${session.user.id}`, 5, 5 * 60, meta.now);
  if (!limit.allowed) return { ok: false, reason: "throttled", retryAfter: limit.retryAfter };
  const [user] = await db.select().from(staffUsers).where(eq(staffUsers.id, session.user.id)).limit(1);
  if (!user?.totpSecretEnc) return { ok: false, reason: "invalid" };
  const sealed = openWithKeyring(user.totpSecretEnc, key);
  const step = checkTotp(sealed.plain, input.code, user.totpLastStep, meta.now);
  const actor: Actor = { id: user.id, email: user.email, role: user.role };
  if (step === null) {
    await recordAudit(db, { actor, action: "auth.code_failed", entity: "staff_user", entityId: user.id, ipMasked: meta.ipMasked });
    return { ok: false, reason: "invalid" };
  }
  await db.transaction(async (tx) => {
    // Key rotation: a secret still sealed with a previous key is re-sealed with the current one.
    await tx.update(staffUsers).set(sealed.stale ? { totpLastStep: step, totpSecretEnc: seal(sealed.plain, key) } : { totpLastStep: step }).where(eq(staffUsers.id, user.id));
    await recordAudit(tx, { actor, action: "auth.signed_in", entity: "staff_user", entityId: user.id, ipMasked: meta.ipMasked });
  });
  await deleteSession(db, session.id);
  return { ok: true, token: await createSession(db, user.id, true, meta, meta.now) };
}

/** Starts (or restarts, before it is confirmed) 2FA set-up. Returns what the authenticator app needs. */
export async function startEnrollment(db: Db, token: string | undefined, key: Buffer, issuer: string, now: Date): Promise<{ ok: true; secret: string; uri: string } | Fail> {
  const session = await readSession(db, token, now);
  if (!session || session.mfaPassed || session.user.totpConfirmed) return { ok: false, reason: "invalid" };
  const secret = newTotpSecret();
  await db.update(staffUsers).set({ totpSecretEnc: seal(secret, key), updatedAt: now }).where(eq(staffUsers.id, session.user.id));
  return { ok: true, secret, uri: totpUri(secret, session.user.email, issuer) };
}

export async function confirmEnrollment(db: Db, input: { token: string | undefined; code: unknown }, key: Buffer, meta: Meta): Promise<{ ok: true; token: string } | Fail> {
  const session = await readSession(db, input.token, meta.now);
  if (!session || session.mfaPassed || session.user.totpConfirmed) return { ok: false, reason: "invalid" };
  const limit = await hit(db, `mfa:${session.user.id}`, 5, 5 * 60, meta.now);
  if (!limit.allowed) return { ok: false, reason: "throttled", retryAfter: limit.retryAfter };
  const [user] = await db.select().from(staffUsers).where(eq(staffUsers.id, session.user.id)).limit(1);
  if (!user?.totpSecretEnc) return { ok: false, reason: "invalid" };
  const step = checkTotp(open(user.totpSecretEnc, key), input.code, null, meta.now);
  const actor: Actor = { id: user.id, email: user.email, role: user.role };
  if (step === null) {
    await recordAudit(db, { actor, action: "auth.code_failed", entity: "staff_user", entityId: user.id, after: { during: "enrolment" }, ipMasked: meta.ipMasked });
    return { ok: false, reason: "invalid" };
  }
  await db.transaction(async (tx) => {
    await tx.update(staffUsers).set({ totpConfirmedAt: meta.now, totpLastStep: step, updatedAt: meta.now }).where(eq(staffUsers.id, user.id));
    await recordAudit(tx, { actor, action: "auth.2fa_enrolled", entity: "staff_user", entityId: user.id, ipMasked: meta.ipMasked });
    await recordAudit(tx, { actor, action: "auth.signed_in", entity: "staff_user", entityId: user.id, ipMasked: meta.ipMasked });
  });
  await deleteSession(db, session.id);
  return { ok: true, token: await createSession(db, user.id, true, meta, meta.now) };
}

export async function signOut(db: Db, token: string | undefined, now: Date): Promise<void> {
  const session = await readSession(db, token, now);
  if (session) await deleteSession(db, session.id);
}

/**
 * Creates a staff account (admin action, or the CLI bootstrap with `actor` null). The account
 * must set up 2FA at its first sign-in before it can do anything.
 */
export async function createStaff(db: Db, actor: Actor | null, input: { email: unknown; name: unknown; role: unknown; password: unknown }, meta: Meta): Promise<{ id: string }> {
  const email = normaliseEmail(input.email);
  const name = typeof input.name === "string" ? input.name.trim().slice(0, 80) : "";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error("valid email required");
  if (!name) throw new Error("name required");
  if (!isRole(input.role)) throw new Error("unknown role");
  const problem = passwordProblem(input.password);
  if (problem) throw new Error(problem);
  const passwordHash = await hashPassword(input.password as string);
  return db.transaction(async (tx) => {
    const [row] = await tx.insert(staffUsers).values({ email, name, role: input.role as never, passwordHash }).returning({ id: staffUsers.id });
    await recordAudit(tx, { actor, action: actor ? "staff.created" : "staff.created_by_cli", entity: "staff_user", entityId: row.id, after: { email, name, role: input.role }, ipMasked: meta.ipMasked });
    return row;
  });
}

/** Changes a password, ends every session of that account and returns a fresh one for this device. */
export async function changePassword(db: Db, actor: Actor, input: { current: unknown; next: unknown }, meta: Meta): Promise<{ ok: true; token: string } | { ok: false; error: string }> {
  const problem = passwordProblem(input.next);
  if (problem) return { ok: false, error: problem };
  const [user] = await db.select().from(staffUsers).where(eq(staffUsers.id, actor.id)).limit(1);
  if (!user || !(await verifyPassword(user.passwordHash, typeof input.current === "string" ? input.current : ""))) return { ok: false, error: "invalid" };
  const passwordHash = await hashPassword(input.next as string);
  await db.transaction(async (tx) => {
    await tx.update(staffUsers).set({ passwordHash, passwordChangedAt: meta.now, updatedAt: meta.now }).where(eq(staffUsers.id, actor.id));
    await recordAudit(tx, { actor, action: "auth.password_changed", entity: "staff_user", entityId: actor.id, ipMasked: meta.ipMasked });
  });
  await deleteOtherSessions(db, actor.id);
  return { ok: true, token: await createSession(db, actor.id, true, meta, meta.now) };
}
