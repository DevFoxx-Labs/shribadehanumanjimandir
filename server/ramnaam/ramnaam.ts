/**
 * Ram naam lekhan (PRD RAM-02, Plan I; owner decision 2026-12-22: own proof-of-work, no third
 * party). A devotee fills a page of 108 "राम" in the browser; only a full page counts, once.
 *
 * Bot guard, in layers (each one cheap for a person, costly at scale for a script):
 *  1. A signed challenge (HMAC with a key derived from AUTH_ENCRYPTION_KEY): nonce + issue time + bits.
 *  2. Proof-of-work: sha256(token + ":" + solution) must start with `bits` zero bits.
 *  3. A page can't be submitted sooner than MIN_PAGE_MS after its challenge (108 taps take time),
 *     nor later than CHALLENGE_TTL_MS.
 *  4. Each challenge counts once: its tag goes into ram_naam_spent (UNIQUE) in the same transaction.
 *  5. Rate limits per masked IP and per devotee, and daily caps, in the action layer.
 * No personal data is stored for anonymous pages: the site total is a bare number.
 */
import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { eq, lt, sql } from "drizzle-orm";
import type { Db } from "../db/client.ts";
import { ramNaamDevotees, ramNaamSite, ramNaamSpent } from "../db/schema.ts";
import { InputError } from "../services/operations.ts";

export const NAAM_PER_PAGE = 108;
export const POW_BITS = 16;
export const MIN_PAGE_MS = 20_000;
export const CHALLENGE_TTL_MS = 30 * 60_000;

/** A separate key for this purpose, so a challenge tag can never be reused as any other token. */
export function powKey(authKey: Buffer): Buffer {
  return createHmac("sha256", authKey).update("ram-naam-pow:v1").digest();
}

const tag = (key: Buffer, body: string) => createHmac("sha256", key).update(`ramnaam:${body}`).digest("base64url");

export function issueChallenge(key: Buffer, now: Date, bits = POW_BITS): string {
  const body = `${randomBytes(12).toString("base64url")}.${now.getTime()}.${bits}`;
  return `${body}.${tag(key, body)}`;
}

/** Leading zero bits of a digest. */
export function zeroBits(digest: Buffer): number {
  let n = 0;
  for (const byte of digest) {
    if (byte === 0) {
      n += 8;
      continue;
    }
    return n + Math.clz32(byte) - 24;
  }
  return n;
}

export function powDigest(token: string, solution: string): Buffer {
  return createHash("sha256").update(`${token}:${solution}`).digest();
}

/** Checks the token and the work; returns the tag that will be spent. Throws InputError("page"). */
export function checkProof(key: Buffer, token: unknown, solution: unknown, now: Date): string {
  const t = typeof token === "string" && token.length <= 120 ? token : "";
  const s = typeof solution === "string" && /^[0-9]{1,12}$/.test(solution) ? solution : null;
  const parts = t.split(".");
  if (parts.length !== 4 || s === null) throw new InputError("page", "invalid");
  const [nonce, issued, bitsText, mac] = parts;
  const body = `${nonce}.${issued}.${bitsText}`;
  const expected = Buffer.from(tag(key, body));
  const got = Buffer.from(mac);
  if (got.length !== expected.length || !timingSafeEqual(got, expected)) throw new InputError("page", "invalid");
  const bits = Number(bitsText);
  if (!Number.isInteger(bits) || bits < POW_BITS || bits > 30) throw new InputError("page", "invalid");
  const age = now.getTime() - Number(issued);
  if (!(age >= MIN_PAGE_MS)) throw new InputError("page", "too fast");
  if (age > CHALLENGE_TTL_MS) throw new InputError("page", "expired");
  if (zeroBits(powDigest(t, s)) < bits) throw new InputError("page", "invalid");
  return mac;
}

/**
 * Counts one full page: spends the challenge, adds a page to the site total and, for a signed-in
 * devotee, to their own total. All in one transaction; a replay changes nothing.
 */
export async function countPage(db: Db, key: Buffer, input: { token: unknown; solution: unknown }, devoteeId: string | null, now: Date): Promise<{ sitePages: number; myPages: number | null }> {
  const spent = checkProof(key, input.token, input.solution, now);
  return db.transaction(async (tx) => {
    const fresh = await tx.insert(ramNaamSpent).values({ id: spent, spentAt: now }).onConflictDoNothing().returning({ id: ramNaamSpent.id });
    if (!fresh.length) throw new InputError("page", "already counted");
    const [site] = await tx
      .insert(ramNaamSite)
      .values({ id: 1, pages: 1, updatedAt: now })
      .onConflictDoUpdate({ target: ramNaamSite.id, set: { pages: sql`${ramNaamSite.pages} + 1`, updatedAt: now } })
      .returning({ pages: ramNaamSite.pages });
    let myPages: number | null = null;
    if (devoteeId) {
      const [mine] = await tx
        .insert(ramNaamDevotees)
        .values({ devoteeId, pages: 1, updatedAt: now })
        .onConflictDoUpdate({ target: ramNaamDevotees.devoteeId, set: { pages: sql`${ramNaamDevotees.pages} + 1`, updatedAt: now } })
        .returning({ pages: ramNaamDevotees.pages });
      myPages = mine.pages;
    }
    return { sitePages: Number(site.pages), myPages };
  });
}

export async function sitePages(db: Db): Promise<number> {
  const [row] = await db.select({ pages: ramNaamSite.pages }).from(ramNaamSite).where(eq(ramNaamSite.id, 1)).limit(1);
  return Number(row?.pages ?? 0);
}

export async function myPages(db: Db, devoteeId: string): Promise<number> {
  const [row] = await db.select({ pages: ramNaamDevotees.pages }).from(ramNaamDevotees).where(eq(ramNaamDevotees.devoteeId, devoteeId)).limit(1);
  return row?.pages ?? 0;
}

/** Retention: spent challenge tags only matter while the challenge could still be submitted. */
export async function purgeSpent(db: Db, now: Date): Promise<number> {
  const r = await db.delete(ramNaamSpent).where(lt(ramNaamSpent.spentAt, new Date(now.getTime() - 86_400_000))).returning({ id: ramNaamSpent.id });
  return r.length;
}
