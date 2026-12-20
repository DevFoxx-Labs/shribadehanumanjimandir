/**
 * Devotee sign-in by phone OTP (Plan D1, PRD ACC-10). Only an HMAC of each code is stored; a
 * code is single-use, lives 5 minutes and allows 5 tries. Sending and checking are throttled per
 * phone and per IP in the database. Every error to the person is generic.
 *
 * The first verified code creates the account: the "By continuing you agree to the Terms and
 * Privacy Notice" line shown next to the button is recorded in the consent ledger (signup_notice)
 * in the same transaction.
 */
import { createHmac, randomInt, randomUUID } from "node:crypto";
import { and, desc, eq, gt, isNull, lt, sql } from "drizzle-orm";
import { safeEqual } from "../auth/crypto.ts";
import { hit } from "../auth/throttle.ts";
import type { Db } from "../db/client.ts";
import { devotees, otpChallenges } from "../db/schema.ts";
import { recordConsent } from "./consent.ts";
import { normalisePhone } from "./phone.ts";
import { createDevoteeSession, type Devotee } from "./sessions.ts";

export const OTP_TTL_MS = 5 * 60 * 1000;
export const OTP_MAX_ATTEMPTS = 5;
export const OTP_RESEND_MS = 30 * 1000;

/** Sends one code by SMS (MSG91 in production, console in development). Throws on failure. */
export interface OtpSender {
  send(phone: string, code: string): Promise<void>;
}

export type Meta = { ipMasked: string | null; userAgent: string | null; now: Date };
type Fail = { ok: false; reason: "invalid_phone" | "throttled" | "send_failed" | "invalid"; retryAfter?: number };

const codeHash = (key: Buffer, challengeId: string, phone: string, code: string) => createHmac("sha256", key).update(`otp:v1:${challengeId}:${phone}:${code}`).digest("hex");

export async function requestOtp(db: Db, input: { phone: unknown }, sender: OtpSender, key: Buffer, meta: Meta): Promise<{ ok: true; phone: string; resendAfter: number } | Fail> {
  const phone = normalisePhone(input.phone);
  if (!phone) return { ok: false, reason: "invalid_phone" };
  const now = meta.now;

  // Resend gap: one code per 30 s per phone (checked before spending a throttle slot).
  const [last] = await db.select({ createdAt: otpChallenges.createdAt }).from(otpChallenges).where(eq(otpChallenges.phone, phone)).orderBy(desc(otpChallenges.createdAt)).limit(1);
  if (last && now.getTime() - last.createdAt.getTime() < OTP_RESEND_MS) {
    return { ok: false, reason: "throttled", retryAfter: Math.ceil((OTP_RESEND_MS - (now.getTime() - last.createdAt.getTime())) / 1000) };
  }
  // SMS costs money and can be abused to spam a number: per phone and per IP, short and daily windows.
  for (const [k, limit, win] of [
    [`otp:send:phone:${phone}`, 3, 15 * 60],
    [`otp:send:phone-day:${phone}`, 10, 24 * 60 * 60],
    [`otp:send:ip:${meta.ipMasked ?? "none"}`, 10, 15 * 60],
    [`otp:send:ip-day:${meta.ipMasked ?? "none"}`, 60, 24 * 60 * 60],
  ] as const) {
    const r = await hit(db, k, limit, win, now);
    if (!r.allowed) return { ok: false, reason: "throttled", retryAfter: r.retryAfter };
  }

  const code = String(randomInt(0, 1_000_000)).padStart(6, "0");
  const id = randomUUID();
  await db.transaction(async (tx) => {
    // Only the newest code works: older open codes for this phone are closed.
    await tx.update(otpChallenges).set({ consumedAt: now }).where(and(eq(otpChallenges.phone, phone), isNull(otpChallenges.consumedAt)));
    await tx.insert(otpChallenges).values({ id, phone, codeHash: codeHash(key, id, phone, code), createdAt: now, expiresAt: new Date(now.getTime() + OTP_TTL_MS), ipMasked: meta.ipMasked });
  });
  try {
    await sender.send(phone, code);
  } catch {
    await db.update(otpChallenges).set({ consumedAt: now }).where(eq(otpChallenges.id, id));
    return { ok: false, reason: "send_failed" };
  }
  return { ok: true, phone, resendAfter: OTP_RESEND_MS / 1000 };
}

export async function verifyOtp(
  db: Db,
  input: { phone: unknown; code: unknown },
  key: Buffer,
  meta: Meta & { noticeVersion: string },
): Promise<{ ok: true; token: string; devotee: Devotee; created: boolean } | Fail> {
  const phone = normalisePhone(input.phone);
  const code = typeof input.code === "string" ? input.code.replace(/\s/g, "") : "";
  if (!phone) return { ok: false, reason: "invalid_phone" };
  const now = meta.now;
  for (const [k, limit, win] of [
    [`otp:verify:phone:${phone}`, 10, 15 * 60],
    [`otp:verify:ip:${meta.ipMasked ?? "none"}`, 30, 15 * 60],
  ] as const) {
    const r = await hit(db, k, limit, win, now);
    if (!r.allowed) return { ok: false, reason: "throttled", retryAfter: r.retryAfter };
  }
  if (!/^\d{6}$/.test(code)) return { ok: false, reason: "invalid" };

  // Spend one attempt atomically before comparing (parallel guesses can't exceed 5).
  const [challenge] = await db
    .update(otpChallenges)
    .set({ attempts: sql`${otpChallenges.attempts} + 1` })
    .where(
      and(
        eq(otpChallenges.id, sql`(select id from otp_challenges where phone = ${phone} and consumed_at is null order by created_at desc limit 1)`),
        isNull(otpChallenges.consumedAt),
        gt(otpChallenges.expiresAt, now),
        lt(otpChallenges.attempts, OTP_MAX_ATTEMPTS),
      ),
    )
    .returning();
  if (!challenge || !safeEqual(challenge.codeHash, codeHash(key, challenge.id, phone, code))) return { ok: false, reason: "invalid" };

  // Single use: only one request can consume it.
  const consumed = await db.update(otpChallenges).set({ consumedAt: now }).where(and(eq(otpChallenges.id, challenge.id), isNull(otpChallenges.consumedAt))).returning({ id: otpChallenges.id });
  if (consumed.length !== 1) return { ok: false, reason: "invalid" };

  const { devotee, created } = await db.transaction(async (tx) => {
    const inserted = await tx.insert(devotees).values({ phone, phoneVerifiedAt: now, createdAt: now, updatedAt: now }).onConflictDoNothing({ target: devotees.phone }).returning();
    if (inserted[0]) {
      await recordConsent(tx, { devoteeId: inserted[0].id, purpose: "account", status: "granted", method: "signup_notice" }, meta);
      return { devotee: inserted[0], created: true };
    }
    const [existing] = await tx.update(devotees).set({ phoneVerifiedAt: now, updatedAt: now }).where(eq(devotees.phone, phone)).returning();
    return { devotee: existing, created: false };
  });
  const token = await createDevoteeSession(db, devotee.id, meta, now);
  return { ok: true, token, created, devotee: { id: devotee.id, phone: devotee.phone, email: devotee.email, name: devotee.name } };
}
