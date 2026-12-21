/**
 * Bookings (Plan E1, E3, E5): the one place a booking is created or changes state.
 *
 *   (checkout line held, unpaid) ──webhook──▶ confirmed ──lock list──▶ scheduled
 *   confirmed|scheduled ──mark done──▶ performed ──proof──▶ proof_sent ──90 days──▶ closed
 *   confirmed|scheduled ──cancel──▶ cancelled ──gateway refund──▶ refunded
 *
 * Every change is a conditional UPDATE on the expected status (a race loses cleanly), writes a
 * booking_events row in the same transaction, audits staff changes, and queues the devotee's
 * message in the outbox. A DB trigger refuses any other edge. Refunds go to the original method
 * through the refund job; capacity is given back atomically.
 */
import { randomInt } from "node:crypto";
import { and, asc, desc, eq, gte, inArray, isNull, lt, lte, ne, notExists, sql } from "drizzle-orm";
import { recordAudit, type Actor, type Tx } from "../audit.ts";
import { assertCan } from "../authz.ts";
import { bookUnits, releaseBookedUnits } from "../commerce/capacity.ts";
import { enqueue } from "../commerce/jobs.ts";
import type { Db } from "../db/client.ts";
import { bookingEvents, bookings, checkoutLines, payments, proofs, refunds, sevaPackages, sevas } from "../db/schema.ts";
import { InputError } from "../services/operations.ts";
import { ensurePool } from "../commerce/capacity.ts";
import { poolKeyFor, utsavDaysFor } from "./catalog.ts";
import { isBookableDay, istDay, MAX_SELF_RESCHEDULES, proofDueAt, refundFor, selfServiceOpen, startsAt as startOf, validDay } from "./rules.ts";

export type BookingRow = typeof bookings.$inferSelect;
export type BookingStatus = BookingRow["status"];
export type NotifyEvent = "confirmed" | "rescheduled" | "cancelled" | "refunded" | "proof_ready";
export const NOTIFY_JOB = "notify.booking";

type Meta = { ipMasked: string | null; now: Date };
type By = { type: "devotee"; id: string } | { type: "staff"; actor: Actor; ipMasked: string | null } | { type: "system" };

const uuidRe = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

/** "BH-7K2M9QXA": for the counter and messages; random, so it says nothing about the devotee. */
export function newBookingCode(): string {
  let s = "";
  for (let i = 0; i < 8; i++) s += CODE_ALPHABET[randomInt(CODE_ALPHABET.length)];
  return `BH-${s}`;
}
export const bookingCodeRe = /^BH-[A-HJ-NP-Z2-9]{8}$/;

export async function notify(tx: Tx | Db, bookingId: string, event: NotifyEvent, key = ""): Promise<void> {
  await enqueue(tx, NOTIFY_JOB, { bookingId, event, key }, { dedupeKey: `notify:${bookingId}:${event}${key ? `:${key}` : ""}` });
}

async function logEvent(tx: Tx, bookingId: string, from: BookingStatus | null, to: BookingStatus, by: By, note: string | null, now: Date) {
  await tx.insert(bookingEvents).values({
    bookingId,
    fromStatus: from,
    toStatus: to,
    actorType: by.type,
    actorId: by.type === "devotee" ? by.id : by.type === "staff" ? by.actor.id : null,
    note: note?.slice(0, 300) ?? null,
    createdAt: now,
  });
}

/** Moves one booking from `from` to `to`; false if it was no longer in `from` (lost a race). */
async function move(tx: Tx, booking: Pick<BookingRow, "id">, from: BookingStatus | readonly BookingStatus[], to: BookingStatus, by: By, note: string | null, now: Date, set: Partial<BookingRow> = {}): Promise<BookingStatus | null> {
  const fromList = (Array.isArray(from) ? from : [from]) as BookingStatus[];
  const [prev] = await tx.select({ status: bookings.status }).from(bookings).where(eq(bookings.id, booking.id)).for("update").limit(1);
  if (!prev || !fromList.includes(prev.status)) return null;
  const r = await tx
    .update(bookings)
    .set({ ...set, status: to, updatedAt: now })
    .where(and(eq(bookings.id, booking.id), eq(bookings.status, prev.status)))
    .returning({ id: bookings.id });
  if (r.length !== 1) return null;
  await logEvent(tx, booking.id, prev.status, to, by, note, now);
  if (by.type === "staff") await recordAudit(tx, { actor: by.actor, action: `booking.${to}`, entity: "booking", entityId: booking.id, before: { status: prev.status }, after: { status: to, note }, ipMasked: by.ipMasked });
  return prev.status;
}

/* ---------- Created by the payment (inside the webhook's transaction) ---------- */

/**
 * Called by handleGatewayEvent for each confirmed seva line, in the transaction that marks the
 * checkout paid: a paid seva line always has its booking, and a booking always has a payment.
 * The sankalp moves from the line to the booking (one copy, purged with the booking).
 */
export async function createBookingForLine(tx: Tx, line: typeof checkoutLines.$inferSelect, devoteeId: string, now: Date): Promise<string> {
  const d = (line.details ?? {}) as Record<string, unknown>;
  if (!line.poolId || typeof d.sevaId !== "string" || typeof d.date !== "string" || typeof d.startsAt !== "string") throw new Error("seva line without details");
  const [b] = await tx
    .insert(bookings)
    .values({
      code: newBookingCode(),
      devoteeId,
      checkoutId: line.checkoutId,
      lineId: line.id,
      sevaId: d.sevaId,
      packageId: line.ref,
      date: d.date,
      startsAt: new Date(d.startsAt),
      cancelCutoffHours: Number(d.cancelCutoffHours),
      cancelRefundPercent: Number(d.cancelRefundPercent),
      poolId: line.poolId,
      amountPaise: line.amountPaise,
      proofPerBooking: d.proofPerBooking === true,
      sankalp: { name: d.name, family: d.family ?? [], gotra: d.gotra ?? null, wish: d.wish ?? null },
      whatsapp: typeof d.whatsapp === "string" ? d.whatsapp : null,
      createdAt: now,
      updatedAt: now,
    })
    .returning({ id: bookings.id });
  await tx.update(checkoutLines).set({ details: { sevaId: d.sevaId, date: d.date, bookingId: b.id } }).where(eq(checkoutLines.id, line.id));
  await logEvent(tx, b.id, null, "confirmed", { type: "system" }, null, now);
  await notify(tx, b.id, "confirmed");
  return b.id;
}

/** The refund for a cancelled booking was paid out by the gateway (from the refund webhook). */
export async function markRefundedByLine(tx: Tx, lineId: string, now: Date): Promise<void> {
  const [b] = await tx.select({ id: bookings.id }).from(bookings).where(and(eq(bookings.lineId, lineId), eq(bookings.status, "cancelled"))).limit(1);
  if (!b) return;
  if (await move(tx, b, "cancelled", "refunded", { type: "system" }, null, now)) await notify(tx, b.id, "refunded");
}

/* ---------- Cancel and refund (E5) ---------- */

async function cancelInTx(tx: Tx, b: BookingRow, refundPercent: number, by: By, reason: string, now: Date): Promise<{ refundPaise: number }> {
  const from = await move(tx, b, ["confirmed", "scheduled"], "cancelled", by, reason, now, { cancelledAt: now });
  if (!from) throw new InputError("booking", "can no longer be cancelled");
  await releaseBookedUnits(tx, b.poolId, 1);
  const refundPaise = refundFor(b.amountPaise, refundPercent);
  if (refundPaise > 0) {
    // The payment that paid this checkout (a stray duplicate payment has its own whole refund).
    const [p] = await tx
      .select({ id: payments.id })
      .from(payments)
      .where(and(eq(payments.checkoutId, b.checkoutId), notExists(tx.select({ x: sql`1` }).from(refunds).where(and(eq(refunds.paymentId, payments.id), isNull(refunds.lineId))))))
      .orderBy(asc(payments.createdAt))
      .limit(1);
    if (!p) throw new Error("booking without payment");
    const [r] = await tx.insert(refunds).values({ paymentId: p.id, lineId: b.lineId, amountPaise: refundPaise, reason: by.type === "devotee" ? "cancelled_by_devotee" : "cancelled_by_office", createdAt: now, updatedAt: now }).returning({ id: refunds.id });
    await tx.update(checkoutLines).set({ status: "refund_pending" }).where(eq(checkoutLines.id, b.lineId));
    await enqueue(tx, "refund.issue", { refundId: r.id }, { dedupeKey: `refund:${r.id}` });
  }
  await notify(tx, b.id, "cancelled");
  return { refundPaise };
}

/** Self-service, before the cut-off shown at payment: the seva's own refund percentage. */
export async function cancelOwnBooking(db: Db, devoteeId: string, bookingId: unknown, now: Date) {
  if (typeof bookingId !== "string" || !uuidRe.test(bookingId)) throw new InputError("booking", "not found");
  return db.transaction(async (tx) => {
    const [b] = await tx.select().from(bookings).where(and(eq(bookings.id, bookingId), eq(bookings.devoteeId, devoteeId))).for("update").limit(1);
    if (!b) throw new InputError("booking", "not found");
    if (b.status !== "confirmed" || !selfServiceOpen(b, now)) throw new InputError("booking", "past the cut-off: please contact the temple office");
    return cancelInTx(tx, b, b.cancelRefundPercent, { type: "devotee", id: devoteeId }, "cancelled by devotee", now);
  });
}

/** Office cancellation (after the cut-off, or the temple cancels): staff choose the refund %. */
export async function cancelBookingByStaff(db: Db, actor: Actor, bookingId: unknown, input: { refundPercent: unknown; reason: unknown }, meta: Meta) {
  assertCan(actor.role, "booking.cancel");
  if (typeof bookingId !== "string" || !uuidRe.test(bookingId)) throw new InputError("id", "invalid");
  const pct = typeof input.refundPercent === "string" && /^\d{1,3}$/.test(input.refundPercent) ? Number(input.refundPercent) : NaN;
  if (!Number.isInteger(pct) || pct < 0 || pct > 100) throw new InputError("refundPercent", "0–100");
  const reason = typeof input.reason === "string" ? input.reason.trim().replace(/\s+/g, " ") : "";
  if (reason.length < 3 || reason.length > 200) throw new InputError("reason", "3–200 characters");
  return db.transaction(async (tx) => {
    const [b] = await tx.select().from(bookings).where(eq(bookings.id, bookingId)).for("update").limit(1);
    if (!b) throw new InputError("id", "not found");
    return cancelInTx(tx, b, pct, { type: "staff", actor, ipMasked: meta.ipMasked }, reason, meta.now);
  });
}

/* ---------- Reschedule (E5) ---------- */

export async function rescheduleOwnBooking(db: Db, devoteeId: string, bookingId: unknown, newDay: unknown, now: Date) {
  if (typeof bookingId !== "string" || !uuidRe.test(bookingId)) throw new InputError("booking", "not found");
  if (!validDay(newDay)) throw new InputError("date", "invalid");
  return db.transaction(async (tx) => {
    const [b] = await tx.select().from(bookings).where(and(eq(bookings.id, bookingId), eq(bookings.devoteeId, devoteeId))).for("update").limit(1);
    if (!b) throw new InputError("booking", "not found");
    if (b.status !== "confirmed" || !selfServiceOpen(b, now)) throw new InputError("booking", "past the cut-off: please contact the temple office");
    if (b.rescheduleCount >= MAX_SELF_RESCHEDULES) throw new InputError("booking", "already moved once: please contact the temple office");
    if (newDay === b.date) throw new InputError("date", "same day");
    const [s] = await tx.select().from(sevas).where(and(eq(sevas.id, b.sevaId), eq(sevas.published, true), isNull(sevas.archivedAt))).limit(1);
    if (!s) throw new InputError("booking", "this seva is not open for changes: please contact the temple office");
    const festivalDays = s.utsavSlug ? await utsavDaysFor(tx, s.utsavSlug, now) : [];
    if (!isBookableDay(s, newDay, now, festivalDays)) throw new InputError("date", "unavailable");
    const poolId = await ensurePool(tx, poolKeyFor(s.id, newDay), s.dailyCapacity);
    if (!(await bookUnits(tx, poolId, 1))) throw new InputError("date", "full");
    await releaseBookedUnits(tx, b.poolId, 1);
    const newStart = startOf(newDay, s.startMinute);
    await tx.update(bookings).set({ date: newDay, startsAt: newStart, poolId, rescheduleCount: b.rescheduleCount + 1, updatedAt: now }).where(eq(bookings.id, b.id));
    await logEvent(tx, b.id, b.status, b.status, { type: "devotee", id: devoteeId }, `moved ${b.date} → ${newDay}`, now);
    await notify(tx, b.id, "rescheduled", newDay);
    return { date: newDay };
  });
}

/* ---------- Devotee reads ---------- */

export async function listOwnBookings(db: Db, devoteeId: string) {
  return db
    .select({ b: bookings, sevaHi: sevas.titleHi, sevaEn: sevas.titleEn, slug: sevas.slug, inPerson: sevas.inPerson, proofType: sevas.proofType, packageHi: sevaPackages.titleHi, packageEn: sevaPackages.titleEn, utsavSlug: sevas.utsavSlug })
    .from(bookings)
    .innerJoin(sevas, eq(sevas.id, bookings.sevaId))
    .innerJoin(sevaPackages, eq(sevaPackages.id, bookings.packageId))
    .where(eq(bookings.devoteeId, devoteeId))
    .orderBy(desc(bookings.date), desc(bookings.createdAt))
    .limit(100);
}

export async function bookingsForCheckout(db: Db, devoteeId: string, checkoutId: string) {
  if (!uuidRe.test(checkoutId)) return [];
  return db.select({ id: bookings.id, code: bookings.code, date: bookings.date, status: bookings.status }).from(bookings).where(and(eq(bookings.checkoutId, checkoutId), eq(bookings.devoteeId, devoteeId)));
}

/* ---------- Staff: lists, worksheet, done, check-in (E3, E6) ---------- */

const liveStatuses = ["confirmed", "scheduled", "performed", "proof_sent"] as const;

export async function listBookingsForStaff(db: Db, actor: Actor, filter: { from: string; to: string; sevaId?: string | null; status?: string | null }) {
  assertCan(actor.role, "booking.view");
  if (!validDay(filter.from) || !validDay(filter.to) || filter.to < filter.from) throw new InputError("date", "invalid");
  const conds = [gte(bookings.date, filter.from), lte(bookings.date, filter.to)];
  if (filter.sevaId && uuidRe.test(filter.sevaId)) conds.push(eq(bookings.sevaId, filter.sevaId));
  const statuses = ["confirmed", "scheduled", "performed", "proof_sent", "closed", "cancelled", "refunded"] as const;
  if (filter.status && (statuses as readonly string[]).includes(filter.status)) conds.push(eq(bookings.status, filter.status as BookingStatus));
  return db
    .select({ id: bookings.id, code: bookings.code, date: bookings.date, startsAt: bookings.startsAt, status: bookings.status, amountPaise: bookings.amountPaise, sevaId: bookings.sevaId, sevaHi: sevas.titleHi, packageHi: sevaPackages.titleHi, slaHours: sevas.proofSlaHours })
    .from(bookings)
    .innerJoin(sevas, eq(sevas.id, bookings.sevaId))
    .innerJoin(sevaPackages, eq(sevaPackages.id, bookings.packageId))
    .where(and(...conds))
    .orderBy(asc(bookings.date), asc(sevas.titleHi), asc(bookings.createdAt))
    .limit(500);
}

/** The pujari's worksheet for one seva and day: names to recite, in booking order. */
export async function worksheet(db: Db, actor: Actor, sevaId: unknown, day: unknown) {
  assertCan(actor.role, "booking.view");
  if (typeof sevaId !== "string" || !uuidRe.test(sevaId)) throw new InputError("sevaId", "invalid");
  if (!validDay(day)) throw new InputError("date", "invalid");
  const [s] = await db.select().from(sevas).where(eq(sevas.id, sevaId)).limit(1);
  if (!s) throw new InputError("sevaId", "not found");
  const rows = await db
    .select({ id: bookings.id, code: bookings.code, status: bookings.status, sankalp: bookings.sankalp, packageHi: sevaPackages.titleHi, proofPerBooking: bookings.proofPerBooking, proofId: bookings.proofId, checkedInAt: bookings.checkedInAt })
    .from(bookings)
    .innerJoin(sevaPackages, eq(sevaPackages.id, bookings.packageId))
    .where(and(eq(bookings.sevaId, sevaId), eq(bookings.date, day), inArray(bookings.status, [...liveStatuses])))
    .orderBy(asc(bookings.createdAt));
  const batchProofs = await db.select().from(proofs).where(and(eq(proofs.sevaId, sevaId), eq(proofs.date, day), isNull(proofs.bookingId), ne(proofs.status, "purged"))).orderBy(desc(proofs.createdAt));
  return { seva: s, day, rows, batchProof: batchProofs.find((p) => p.status === "ready") ?? null };
}

/** "List locked": no more self-service changes for these bookings; the pujari prints it. */
export async function lockWorksheet(db: Db, actor: Actor, sevaId: unknown, day: unknown, meta: Meta) {
  assertCan(actor.role, "booking.perform");
  const ws = await worksheet(db, actor, sevaId, day);
  let n = 0;
  await db.transaction(async (tx) => {
    for (const r of ws.rows.filter((x) => x.status === "confirmed")) {
      if (await move(tx, r, "confirmed", "scheduled", { type: "staff", actor, ipMasked: meta.ipMasked }, null, meta.now)) n++;
    }
  });
  return { moved: n };
}

/** "Done": the seva was performed for these bookings (all of the day's list, or chosen ones). */
export async function markPerformed(db: Db, actor: Actor, sevaId: unknown, day: unknown, bookingIds: readonly unknown[] | null, meta: Meta) {
  assertCan(actor.role, "booking.perform");
  const ws = await worksheet(db, actor, sevaId, day);
  if (ws.day > istDay(meta.now)) throw new InputError("date", "the day hasn't come yet");
  const ids = bookingIds ? new Set(bookingIds.filter((x): x is string => typeof x === "string")) : null;
  let n = 0;
  await db.transaction(async (tx) => {
    for (const r of ws.rows.filter((x) => (x.status === "confirmed" || x.status === "scheduled") && (!ids || ids.has(x.id)))) {
      if (await move(tx, r, ["confirmed", "scheduled"], "performed", { type: "staff", actor, ipMasked: meta.ipMasked }, null, meta.now, { performedAt: meta.now })) n++;
    }
  });
  return { moved: n };
}

/** Counter check-in for an in-person seva (SEVA-16). Not a darshan queue pass. */
export async function checkInBooking(db: Db, actor: Actor, code: string, meta: Meta) {
  assertCan(actor.role, "booking.checkin");
  if (!bookingCodeRe.test(code)) throw new InputError("code", "invalid");
  return db.transaction(async (tx) => {
    const [b] = await tx.select().from(bookings).where(eq(bookings.code, code)).for("update").limit(1);
    if (!b) throw new InputError("code", "not found");
    if (b.status !== "confirmed" && b.status !== "scheduled") throw new InputError("code", `booking is ${b.status}`);
    if (b.date !== istDay(meta.now)) throw new InputError("code", `booking is for ${b.date}`);
    if (b.checkedInAt) return { already: true, bookingId: b.id };
    await tx.update(bookings).set({ checkedInAt: meta.now, updatedAt: meta.now }).where(eq(bookings.id, b.id));
    await logEvent(tx, b.id, b.status, b.status, { type: "staff", actor, ipMasked: meta.ipMasked }, "checked in at the counter", meta.now);
    await recordAudit(tx, { actor, action: "booking.checked_in", entity: "booking", entityId: b.id, ipMasked: meta.ipMasked });
    return { already: false, bookingId: b.id };
  });
}

export async function bookingByCode(db: Db, actor: Actor, code: string) {
  assertCan(actor.role, "booking.checkin");
  if (!bookingCodeRe.test(code)) return null;
  const [row] = await db
    .select({ b: bookings, sevaHi: sevas.titleHi, inPerson: sevas.inPerson, packageHi: sevaPackages.titleHi })
    .from(bookings)
    .innerJoin(sevas, eq(sevas.id, bookings.sevaId))
    .innerJoin(sevaPackages, eq(sevaPackages.id, bookings.packageId))
    .where(eq(bookings.code, code))
    .limit(1);
  return row ?? null;
}

/**
 * Proof SLA breaches (Plan E DoD: red on the dashboard): live bookings whose proof is past due.
 * Due = start + the seva's proof SLA.
 */
export async function slaBreaches(db: Db, now: Date) {
  const rows = await db
    .select({ id: bookings.id, code: bookings.code, date: bookings.date, startsAt: bookings.startsAt, status: bookings.status, sevaId: bookings.sevaId, sevaHi: sevas.titleHi, slaHours: sevas.proofSlaHours })
    .from(bookings)
    .innerJoin(sevas, eq(sevas.id, bookings.sevaId))
    .where(and(inArray(bookings.status, ["confirmed", "scheduled", "performed"]), lt(bookings.startsAt, now)))
    .orderBy(asc(bookings.startsAt))
    .limit(200);
  return rows.filter((r) => proofDueAt(r.startsAt, r.slaHours) < now);
}

