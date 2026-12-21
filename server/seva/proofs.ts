/**
 * Proof of the seva (Plan E3/E4, PRD SEVA-13). Staff upload the photo or video straight from
 * the browser to the private bucket with a short-lived presigned PUT (videos are too big to pass
 * through a server action). Then "complete" checks the object on the server (exists, size, type,
 * magic bytes), links it to the day's performed bookings (or one premium booking), moves them
 * to proof_sent and queues the devotee's message with a 7-day link. Objects are deleted at 90
 * days; abandoned uploads after a day. No storage call ever happens inside a transaction.
 */
import { randomBytes } from "node:crypto";
import { and, eq, gte, inArray, isNull, lt, sql } from "drizzle-orm";
import { recordAudit, type Actor } from "../audit.ts";
import { assertCan } from "../authz.ts";
import { enqueue, type JobHandlers } from "../commerce/jobs.ts";
import type { Db } from "../db/client.ts";
import { bookingEvents, bookings, checkoutLines, proofs, sevas } from "../db/schema.ts";
import { InputError } from "../services/operations.ts";
import { notify } from "./bookings.ts";
import { istDay, validDay } from "./rules.ts";
import { PROOF_KEEP_MS, PROOF_LINK_MS, parseProofToken, proofToken, proofTokenValid } from "./tokens.ts";

/** What the framework-free code needs from object storage (lib/server/storage.ts gives R2). */
export interface ProofStorage {
  presignPut(key: string, contentType: string, expiresSeconds: number): Promise<string>;
  head(key: string): Promise<{ size: number; contentType: string | null } | null>;
  readStart(key: string, bytes: number): Promise<Uint8Array | null>;
  remove(key: string): Promise<void>;
}

type Meta = { ipMasked: string | null; now: Date };
const uuidRe = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const MB = 1024 * 1024;

/** Allow-list: type → extension, size cap, and the seva proof type it may be used for. */
export const proofTypes = {
  "video/mp4": { ext: "mp4", max: 300 * MB, kind: "video" },
  "video/quicktime": { ext: "mov", max: 300 * MB, kind: "video" },
  "image/jpeg": { ext: "jpg", max: 15 * MB, kind: "photo" },
  "image/png": { ext: "png", max: 15 * MB, kind: "photo" },
  "image/webp": { ext: "webp", max: 15 * MB, kind: "photo" },
} as const;
export type ProofContentType = keyof typeof proofTypes;
export const PRESIGN_SECONDS = 15 * 60;
const MAX_OPEN_UPLOADS_PER_HOUR = 20;

export function proofKeyRe(): RegExp {
  return /^proofs\/[A-Za-z0-9_-]{32}\.(mp4|mov|jpg|png|webp)$/;
}

/** The file really is what it says (first bytes), whatever the browser claimed. */
export function magicMatches(type: ProofContentType, b: Uint8Array): boolean {
  const ascii = (from: number, to: number) => String.fromCharCode(...b.slice(from, to));
  switch (type) {
    case "image/jpeg":
      return b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff;
    case "image/png":
      return b[0] === 0x89 && ascii(1, 4) === "PNG";
    case "image/webp":
      return ascii(0, 4) === "RIFF" && ascii(8, 12) === "WEBP";
    case "video/mp4":
    case "video/quicktime":
      return ascii(4, 8) === "ftyp";
  }
}

export async function startProofUpload(db: Db, actor: Actor, storage: ProofStorage, input: { sevaId: unknown; date: unknown; bookingId?: unknown; contentType: unknown; sizeBytes: unknown }, meta: Meta) {
  assertCan(actor.role, "booking.perform");
  if (typeof input.sevaId !== "string" || !uuidRe.test(input.sevaId)) throw new InputError("sevaId", "invalid");
  if (!validDay(input.date)) throw new InputError("date", "invalid");
  if (input.date > istDay(meta.now)) throw new InputError("date", "the day hasn't come yet");
  const type = typeof input.contentType === "string" && Object.hasOwn(proofTypes, input.contentType) ? (input.contentType as ProofContentType) : null;
  if (!type) throw new InputError("file", "only MP4/MOV video or JPEG/PNG/WebP photo");
  const size = Number(input.sizeBytes);
  if (!Number.isSafeInteger(size) || size <= 0 || size > proofTypes[type].max) throw new InputError("file", `at most ${proofTypes[type].max / MB} MB`);
  const bookingId = typeof input.bookingId === "string" && input.bookingId ? input.bookingId : null;
  if (bookingId && !uuidRe.test(bookingId)) throw new InputError("bookingId", "invalid");

  const [s] = await db.select().from(sevas).where(eq(sevas.id, input.sevaId)).limit(1);
  if (!s) throw new InputError("sevaId", "not found");
  if (proofTypes[type].kind !== s.proofType) throw new InputError("file", s.proofType === "video" ? "this seva's proof is a video" : "this seva's proof is a photo");
  const due = await db
    .select({ id: bookings.id })
    .from(bookings)
    .where(and(eq(bookings.sevaId, s.id), eq(bookings.date, input.date), eq(bookings.status, "performed"), isNull(bookings.proofId), bookingId ? eq(bookings.id, bookingId) : eq(bookings.proofPerBooking, false), ...(bookingId ? [eq(bookings.proofPerBooking, true)] : [])))
    .limit(1);
  if (!due.length) throw new InputError(bookingId ? "bookingId" : "date", "mark the seva done first (no booking is waiting for this proof)");
  const [{ open }] = await db
    .select({ open: sql<number>`count(*)::int` })
    .from(proofs)
    .where(and(eq(proofs.uploadedBy, actor.id), gte(proofs.createdAt, new Date(meta.now.getTime() - 3600_000))));
  if (open >= MAX_OPEN_UPLOADS_PER_HOUR) throw new InputError("file", "too many uploads this hour");

  const objectKey = `proofs/${randomBytes(24).toString("base64url")}.${proofTypes[type].ext}`;
  const proof = await db.transaction(async (tx) => {
    const [p] = await tx.insert(proofs).values({ sevaId: s.id, date: input.date as string, bookingId, objectKey, contentType: type, uploadedBy: actor.id, createdAt: meta.now }).returning();
    await recordAudit(tx, { actor, action: "proof.upload_started", entity: "proof", entityId: p.id, after: { sevaId: s.id, date: p.date, bookingId, contentType: type, size }, ipMasked: meta.ipMasked });
    return p;
  });
  const url = await storage.presignPut(objectKey, type, PRESIGN_SECONDS);
  return { proofId: proof.id, url, contentType: type };
}

export async function completeProofUpload(db: Db, actor: Actor, storage: ProofStorage, proofId: unknown, meta: Meta) {
  assertCan(actor.role, "booking.perform");
  if (typeof proofId !== "string" || !uuidRe.test(proofId)) throw new InputError("proofId", "invalid");
  const [p] = await db.select().from(proofs).where(and(eq(proofs.id, proofId), eq(proofs.status, "uploading"))).limit(1);
  if (!p) throw new InputError("proofId", "not found");
  const type = p.contentType as ProofContentType;
  const head = await storage.head(p.objectKey);
  const start = head ? await storage.readStart(p.objectKey, 16) : null;
  const ok = !!head && !!start && head.size > 0 && head.size <= proofTypes[type].max && (head.contentType ?? "").split(";")[0] === type && magicMatches(type, start);
  if (!ok) {
    if (head) await storage.remove(p.objectKey);
    await db.transaction(async (tx) => {
      await tx.update(proofs).set({ status: "purged", purgedAt: meta.now }).where(and(eq(proofs.id, p.id), eq(proofs.status, "uploading")));
      await recordAudit(tx, { actor, action: "proof.rejected", entity: "proof", entityId: p.id, after: { found: !!head }, ipMasked: meta.ipMasked });
    });
    throw new InputError("file", head ? "the file isn't a valid photo or video of the chosen type" : "upload not found, please try again");
  }

  return db.transaction(async (tx) => {
    const [ready] = await tx.update(proofs).set({ status: "ready", sizeBytes: head.size, readyAt: meta.now }).where(and(eq(proofs.id, p.id), eq(proofs.status, "uploading"))).returning();
    if (!ready) throw new InputError("proofId", "already completed");
    const targets = await tx
      .select({ id: bookings.id })
      .from(bookings)
      .where(and(eq(bookings.sevaId, p.sevaId), eq(bookings.date, p.date), eq(bookings.status, "performed"), isNull(bookings.proofId), p.bookingId ? eq(bookings.id, p.bookingId) : eq(bookings.proofPerBooking, false)))
      .for("update");
    for (const b of targets) {
      const r = await tx.update(bookings).set({ proofId: p.id, status: "proof_sent", proofSentAt: meta.now, updatedAt: meta.now }).where(and(eq(bookings.id, b.id), eq(bookings.status, "performed"))).returning({ id: bookings.id });
      if (!r.length) continue;
      await tx.insert(bookingEvents).values({ bookingId: b.id, fromStatus: "performed", toStatus: "proof_sent", actorType: "staff", actorId: actor.id, createdAt: meta.now });
      await notify(tx, b.id, "proof_ready");
    }
    await recordAudit(tx, { actor, action: "proof.ready", entity: "proof", entityId: p.id, after: { bookings: targets.length, size: head.size }, ipMasked: meta.ipMasked });
    return { delivered: targets.length };
  });
}

/* ---------- Devotee links ---------- */

/** A fresh 7-day link for the devotee's own booking, until the proof is 90 days old. */
export async function issueProofLink(db: Db, key: Buffer, devoteeId: string | null, bookingId: string, now: Date): Promise<{ token: string; expiresAt: Date } | null> {
  if (!uuidRe.test(bookingId)) return null;
  const [row] = await db
    .select({ devoteeId: bookings.devoteeId, proofId: proofs.id, readyAt: proofs.readyAt, status: proofs.status })
    .from(bookings)
    .innerJoin(proofs, eq(proofs.id, bookings.proofId))
    .where(eq(bookings.id, bookingId))
    .limit(1);
  if (!row || row.status !== "ready" || !row.readyAt) return null;
  if (devoteeId !== null && row.devoteeId !== devoteeId) return null;
  const endOfKeep = row.readyAt.getTime() + PROOF_KEEP_MS;
  if (endOfKeep <= now.getTime()) return null;
  const expiresAt = new Date(Math.min(now.getTime() + PROOF_LINK_MS, endOfKeep));
  return { token: proofToken(key, bookingId, row.proofId, expiresAt), expiresAt };
}

/** The object behind a link, or null (bad signature, expired, purged, wrong booking). */
export async function resolveProofLink(db: Db, key: Buffer, token: string, now: Date): Promise<{ objectKey: string; contentType: string } | null> {
  const t = parseProofToken(token);
  if (!t) return null;
  const [row] = await db
    .select({ proofId: proofs.id, objectKey: proofs.objectKey, contentType: proofs.contentType, status: proofs.status, readyAt: proofs.readyAt })
    .from(bookings)
    .innerJoin(proofs, eq(proofs.id, bookings.proofId))
    .where(eq(bookings.id, t.bookingId))
    .limit(1);
  if (!row || row.status !== "ready" || !row.readyAt || row.readyAt.getTime() + PROOF_KEEP_MS <= now.getTime()) return null;
  return proofTokenValid(key, t, row.proofId, now) ? { objectKey: row.objectKey, contentType: row.contentType } : null;
}

/* ---------- Retention (PRD §9) ---------- */

/**
 * Daily: proofs older than 90 days and uploads abandoned for a day are queued for deletion;
 * bookings 90 days after the proof (or after a cancellation, or 90 days after a day that never
 * got a proof) lose their sankalp names and WhatsApp number, and proof_sent ones close.
 * Amounts, dates and statuses stay as financial records.
 */
export async function purgeSevaData(db: Db, now: Date): Promise<Record<string, number>> {
  const cutoff = new Date(now.getTime() - PROOF_KEEP_MS);
  const oldProofs = await db
    .select({ id: proofs.id })
    .from(proofs)
    .where(sql`(${proofs.status} = 'ready' and ${proofs.readyAt} < ${cutoff.toISOString()}::timestamptz) or (${proofs.status} = 'uploading' and ${proofs.createdAt} < ${new Date(now.getTime() - 86_400_000).toISOString()}::timestamptz)`)
    .limit(200);
  for (const p of oldProofs) await enqueue(db, "proof.delete", { proofId: p.id }, { dedupeKey: `proof-delete:${p.id}` });

  const toClose = await db.select({ id: bookings.id }).from(bookings).where(and(eq(bookings.status, "proof_sent"), lt(bookings.proofSentAt, cutoff))).limit(500);
  let closed = 0;
  for (const b of toClose) {
    await db.transaction(async (tx) => {
      const r = await tx.update(bookings).set({ status: "closed", closedAt: now, updatedAt: now }).where(and(eq(bookings.id, b.id), eq(bookings.status, "proof_sent"))).returning({ id: bookings.id });
      if (r.length) {
        await tx.insert(bookingEvents).values({ bookingId: b.id, fromStatus: "proof_sent", toStatus: "closed", actorType: "system", createdAt: now });
        closed++;
      }
    });
  }

  const scrub = await db
    .update(bookings)
    .set({ sankalp: null, whatsapp: null, purgedAt: now, updatedAt: now })
    .where(
      and(
        isNull(bookings.purgedAt),
        sql`(
          (${bookings.status} = 'closed')
          or (${bookings.status} in ('cancelled', 'refunded') and ${bookings.cancelledAt} < ${cutoff.toISOString()}::timestamptz)
          or (${bookings.status} = 'performed' and ${bookings.startsAt} < ${cutoff.toISOString()}::timestamptz)
        )`,
      ),
    )
    .returning({ id: bookings.id });
  // A line refunded before its booking existed keeps no sankalp either (sold out after payment).
  const lines = await db
    .update(checkoutLines)
    .set({ details: null })
    .where(and(eq(checkoutLines.kind, "seva"), inArray(checkoutLines.status, ["refund_pending", "refunded"]), sql`${checkoutLines.details} ? 'name'`, sql`exists (select 1 from checkouts c where c.id = ${checkoutLines.checkoutId} and c.paid_at < ${cutoff.toISOString()}::timestamptz)`))
    .returning({ id: checkoutLines.id });
  return { proofsQueued: oldProofs.length, bookingsClosed: closed, bookingsScrubbed: scrub.length, linesScrubbed: lines.length };
}

/** Job: delete a proof object, then mark it purged (safe to retry). */
export function proofJobs(db: Db, storage: ProofStorage): JobHandlers {
  return {
    "proof.delete": async (payload) => {
      const id = String(payload.proofId ?? "");
      const [p] = await db.select().from(proofs).where(eq(proofs.id, id)).limit(1);
      if (!p || p.status === "purged") return;
      await storage.remove(p.objectKey);
      await db.update(proofs).set({ status: "purged", purgedAt: new Date() }).where(eq(proofs.id, id));
    },
  };
}
