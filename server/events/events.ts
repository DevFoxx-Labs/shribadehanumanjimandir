/**
 * Event registration + waitlist (PRD UTSAV-13; Plan I batch 2; owner decision 2026-12-22:
 * when a seat frees up, the next person on the waitlist is confirmed at once and told).
 *
 * One place for every change. Each change that touches seats locks the event row
 * (`SELECT … FOR UPDATE`), so counters and the queue move together; the DB checks
 * (`confirmed <= capacity`, `waitlisted <= waitlist_max`, one active sign-up per devotee) are
 * the last line of defence. Messages go into the outbox in the same transaction (no HTTP here).
 * Staff enter every fact: nothing about an event is invented or defaulted.
 */
import { and, asc, desc, eq, gt, inArray, lt, or, sql } from "drizzle-orm";
import { recordAudit, type Actor, type Tx } from "../audit.ts";
import { assertCan } from "../authz.ts";
import { enqueue } from "../commerce/jobs.ts";
import type { Db } from "../db/client.ts";
import { devotees, eventRegistrations, events } from "../db/schema.ts";
import { InputError } from "../services/operations.ts";

export const EVENT_JOB = "notify.event";
export const eventsTag = "events";
export const MAX_ACTIVE_PER_DEVOTEE = 20;
export const RETENTION_DAYS = 90;

export type EventKind = "volunteer" | "participant";
export type EventMessage = "confirmed" | "waitlisted" | "promoted" | "event_cancelled";
export type Meta = { ipMasked: string | null; now: Date };
type Event = typeof events.$inferSelect;

const SLUG_RE = /^[a-z0-9-]{3,60}$/;
const NAME_RE = /^[\p{L}\p{M} .'-]{1,60}$/u;
const LOCAL_RE = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/;

/** "2027-03-01T05:30" typed by staff in IST → the instant. Empty → null. */
export function istLocal(value: unknown, field: string, required: boolean): Date | null {
  const v = typeof value === "string" ? value.trim() : "";
  if (!v) {
    if (required) throw new InputError(field, "required");
    return null;
  }
  const m = LOCAL_RE.exec(v);
  if (!m) throw new InputError(field, "date and time, e.g. 2027-03-01T05:30");
  const d = new Date(`${v}:00+05:30`);
  if (Number.isNaN(d.getTime())) throw new InputError(field, "invalid date");
  // Round-trip check: 2027-02-30 must not roll over to March.
  const back = new Date(d.getTime() + 5.5 * 3600_000).toISOString().slice(0, 16);
  if (back !== v) throw new InputError(field, "invalid date");
  return d;
}

const text = (v: unknown, field: string, max: number, required: boolean) => {
  const s = typeof v === "string" ? v.trim().replace(/\r\n/g, "\n") : "";
  if (required && !s) throw new InputError(field, "required");
  if (s.length > max) throw new InputError(field, `at most ${max} characters`);
  // No control characters except line breaks.
  if (/[\u0000-\u0009\u000b-\u001f\u007f]/.test(s)) throw new InputError(field, "invalid characters");
  return s || null;
};

const int = (v: unknown, field: string, min: number, max: number) => {
  const s = typeof v === "number" ? String(v) : typeof v === "string" ? v.trim() : "";
  if (!/^\d{1,5}$/.test(s)) throw new InputError(field, `a whole number ${min}–${max}`);
  const n = Number(s);
  if (n < min || n > max) throw new InputError(field, `a whole number ${min}–${max}`);
  return n;
};

export type EventInput = {
  slug?: unknown;
  kind?: unknown;
  titleHi?: unknown;
  titleEn?: unknown;
  descriptionHi?: unknown;
  descriptionEn?: unknown;
  placeHi?: unknown;
  placeEn?: unknown;
  utsavSlug?: unknown;
  startsAt?: unknown;
  endsAt?: unknown;
  closesAt?: unknown;
  capacity?: unknown;
  waitlistMax?: unknown;
};

function parseEvent(input: EventInput, utsavSlugs: readonly string[], now: Date) {
  const slug = typeof input.slug === "string" ? input.slug.trim().toLowerCase() : "";
  if (!SLUG_RE.test(slug)) throw new InputError("slug", "3–60 of a–z, 0–9 and -");
  if (input.kind !== "volunteer" && input.kind !== "participant") throw new InputError("kind", "volunteer or participant");
  const utsav = typeof input.utsavSlug === "string" ? input.utsavSlug.trim() : "";
  if (utsav && !utsavSlugs.includes(utsav)) throw new InputError("utsavSlug", "choose a festival from the list");
  const startsAt = istLocal(input.startsAt, "startsAt", true) as Date;
  const endsAt = istLocal(input.endsAt, "endsAt", false);
  const closesAt = istLocal(input.closesAt, "closesAt", true) as Date;
  if (startsAt <= now) throw new InputError("startsAt", "must be in the future");
  if (closesAt > startsAt) throw new InputError("closesAt", "must be at or before the start");
  if (endsAt && endsAt < startsAt) throw new InputError("endsAt", "must be after the start");
  return {
    slug,
    kind: input.kind as EventKind,
    titleHi: text(input.titleHi, "titleHi", 120, true) as string,
    titleEn: text(input.titleEn, "titleEn", 120, true) as string,
    descriptionHi: text(input.descriptionHi, "descriptionHi", 1500, true) as string,
    descriptionEn: text(input.descriptionEn, "descriptionEn", 1500, true) as string,
    placeHi: text(input.placeHi, "placeHi", 160, false),
    placeEn: text(input.placeEn, "placeEn", 160, false),
    utsavSlug: utsav || null,
    startsAt,
    endsAt,
    closesAt,
    capacity: int(input.capacity, "capacity", 1, 5000),
    waitlistMax: int(input.waitlistMax, "waitlistMax", 0, 5000),
  };
}

async function lockEvent(tx: Tx | Db, where: ReturnType<typeof eq>): Promise<Event | undefined> {
  const [row] = await tx.select().from(events).where(where).for("update").limit(1);
  return row;
}

const notify = (tx: Tx, registrationId: string, message: EventMessage) =>
  enqueue(tx, EVENT_JOB, { registrationId, message }, { dedupeKey: `event:${registrationId}:${message}` });

/**
 * Fills free seats from the waitlist, oldest first (the event row must already be locked).
 * Only before the event starts. Each promoted devotee gets a message.
 */
async function promote(tx: Tx, ev: Event, now: Date): Promise<number> {
  if (ev.status !== "open" || ev.startsAt <= now) return 0;
  const free = ev.capacity - ev.confirmed;
  if (free <= 0 || ev.waitlisted <= 0) return 0;
  const next = await tx
    .select({ id: eventRegistrations.id })
    .from(eventRegistrations)
    .where(and(eq(eventRegistrations.eventId, ev.id), eq(eventRegistrations.status, "waitlisted")))
    .orderBy(asc(eventRegistrations.createdAt), asc(eventRegistrations.id))
    .limit(free);
  if (!next.length) return 0;
  const ids = next.map((r) => r.id);
  await tx.update(eventRegistrations).set({ status: "confirmed", confirmedAt: now, updatedAt: now }).where(inArray(eventRegistrations.id, ids));
  await tx
    .update(events)
    .set({ confirmed: sql`${events.confirmed} + ${ids.length}`, waitlisted: sql`${events.waitlisted} - ${ids.length}`, updatedAt: now })
    .where(eq(events.id, ev.id));
  for (const id of ids) await notify(tx, id, "promoted");
  return ids.length;
}

/* ---------- staff ---------- */

export async function createEvent(db: Db, actor: Actor, input: EventInput, utsavSlugs: readonly string[], meta: Meta) {
  assertCan(actor.role, "events.manage");
  const v = parseEvent(input, utsavSlugs, meta.now);
  return db.transaction(async (tx) => {
    const [taken] = await tx.select({ id: events.id }).from(events).where(eq(events.slug, v.slug)).limit(1);
    if (taken) throw new InputError("slug", "already used");
    const [row] = await tx.insert(events).values({ ...v, status: "draft", createdBy: actor.id, createdAt: meta.now, updatedAt: meta.now }).returning();
    await recordAudit(tx, { actor, action: "event.create", entity: "event", entityId: row.id, after: { slug: v.slug, capacity: v.capacity, waitlistMax: v.waitlistMax }, ipMasked: meta.ipMasked });
    return { id: row.id, tags: [eventsTag] };
  });
}

/**
 * Edits an event. With active sign-ups the times and the slug are fixed (people signed up for
 * them): cancel the event instead. Capacity may not go below the confirmed count; raising it
 * confirms people from the waitlist at once.
 */
export async function updateEvent(db: Db, actor: Actor, id: unknown, input: EventInput, utsavSlugs: readonly string[], meta: Meta) {
  assertCan(actor.role, "events.manage");
  const eventId = typeof id === "string" && /^[0-9a-f-]{36}$/.test(id) ? id : null;
  if (!eventId) throw new InputError("id", "unknown");
  return db.transaction(async (tx) => {
    const ev = await lockEvent(tx, eq(events.id, eventId));
    if (!ev || ev.status === "cancelled") throw new InputError("id", "unknown or cancelled");
    if (ev.startsAt <= meta.now) throw new InputError("id", "the event has already started");
    const v = parseEvent(input, utsavSlugs, meta.now);
    const active = ev.confirmed + ev.waitlisted > 0;
    const same = (a: Date | null, b: Date | null) => (a?.getTime() ?? null) === (b?.getTime() ?? null);
    if (active && (v.slug !== ev.slug || !same(v.startsAt, ev.startsAt) || !same(v.endsAt, ev.endsAt) || !same(v.closesAt, ev.closesAt)))
      throw new InputError("startsAt", "people have signed up: the address and times can't change; cancel the event instead");
    if (v.capacity < ev.confirmed) throw new InputError("capacity", `${ev.confirmed} people are confirmed: not below that`);
    if (v.waitlistMax < ev.waitlisted) throw new InputError("waitlistMax", `${ev.waitlisted} people are waiting: not below that`);
    if (v.slug !== ev.slug) {
      const [taken] = await tx.select({ id: events.id }).from(events).where(eq(events.slug, v.slug)).limit(1);
      if (taken) throw new InputError("slug", "already used");
    }
    await tx.update(events).set({ ...v, updatedAt: meta.now }).where(eq(events.id, ev.id));
    const promoted = await promote(tx, { ...ev, ...v }, meta.now);
    await recordAudit(tx, { actor, action: "event.update", entity: "event", entityId: ev.id, before: { capacity: ev.capacity, waitlistMax: ev.waitlistMax }, after: { capacity: v.capacity, waitlistMax: v.waitlistMax, promoted }, ipMasked: meta.ipMasked });
    return { promoted, tags: [eventsTag] };
  });
}

function toLocal(d: Date): string {
  return new Date(d.getTime() + 5.5 * 3600_000).toISOString().slice(0, 16);
}
export { toLocal as istLocalString };

/** draft ⇄ open. Taking an event back to draft is refused once anyone has signed up. */
export async function setEventOpen(db: Db, actor: Actor, id: unknown, open: boolean, meta: Meta) {
  assertCan(actor.role, "events.manage");
  const eventId = typeof id === "string" && /^[0-9a-f-]{36}$/.test(id) ? id : null;
  if (!eventId) throw new InputError("id", "unknown");
  return db.transaction(async (tx) => {
    const ev = await lockEvent(tx, eq(events.id, eventId));
    if (!ev || ev.status === "cancelled") throw new InputError("id", "unknown or cancelled");
    if (!open && ev.confirmed + ev.waitlisted > 0) throw new InputError("id", "people have signed up: cancel the event instead");
    if (open && ev.startsAt <= meta.now) throw new InputError("id", "the event has already started");
    const status = open ? "open" : "draft";
    if (status !== ev.status) {
      await tx.update(events).set({ status, updatedAt: meta.now }).where(eq(events.id, ev.id));
      await recordAudit(tx, { actor, action: open ? "event.publish" : "event.unpublish", entity: "event", entityId: ev.id, ipMasked: meta.ipMasked });
    }
    return { tags: [eventsTag] };
  });
}

/** Cancels the event (final): every active sign-up is closed and each devotee is told. */
export async function cancelEvent(db: Db, actor: Actor, id: unknown, reason: unknown, meta: Meta) {
  assertCan(actor.role, "events.manage");
  const eventId = typeof id === "string" && /^[0-9a-f-]{36}$/.test(id) ? id : null;
  if (!eventId) throw new InputError("id", "unknown");
  const why = text(reason, "reason", 200, true) as string;
  return db.transaction(async (tx) => {
    const ev = await lockEvent(tx, eq(events.id, eventId));
    if (!ev || ev.status === "cancelled") throw new InputError("id", "unknown or already cancelled");
    const affected = await tx
      .update(eventRegistrations)
      .set({ status: "event_cancelled", cancelledAt: meta.now, updatedAt: meta.now })
      .where(and(eq(eventRegistrations.eventId, ev.id), inArray(eventRegistrations.status, ["confirmed", "waitlisted"])))
      .returning({ id: eventRegistrations.id });
    await tx.update(events).set({ status: "cancelled", cancelReason: why, confirmed: 0, waitlisted: 0, updatedAt: meta.now }).where(eq(events.id, ev.id));
    if (ev.startsAt > meta.now) for (const r of affected) await notify(tx, r.id, "event_cancelled");
    await recordAudit(tx, { actor, action: "event.cancel", entity: "event", entityId: ev.id, after: { reason: why, registrations: affected.length }, ipMasked: meta.ipMasked });
    return { cancelled: affected.length, tags: [eventsTag] };
  });
}

export async function listEventsForStaff(db: Db, actor: Actor) {
  assertCan(actor.role, "events.manage");
  return db.select().from(events).orderBy(desc(events.startsAt)).limit(200);
}

const maskPhone = (p: string | null) => (p ? `${p.slice(0, 5)}xxxxx${p.slice(-2)}`.replace(/^\+91/, "+91 ") : "—");

/** Staff list of sign-ups: the name each person gave and a masked phone (minimum needed to tally). */
export async function eventForStaff(db: Db, actor: Actor, id: unknown) {
  assertCan(actor.role, "events.manage");
  const eventId = typeof id === "string" && /^[0-9a-f-]{36}$/.test(id) ? id : null;
  if (!eventId) return null;
  const [ev] = await db.select().from(events).where(eq(events.id, eventId)).limit(1);
  if (!ev) return null;
  const rows = await db
    .select({ id: eventRegistrations.id, name: eventRegistrations.name, status: eventRegistrations.status, createdAt: eventRegistrations.createdAt, phone: devotees.phone })
    .from(eventRegistrations)
    .innerJoin(devotees, eq(devotees.id, eventRegistrations.devoteeId))
    .where(eq(eventRegistrations.eventId, ev.id))
    .orderBy(asc(eventRegistrations.createdAt), asc(eventRegistrations.id))
    .limit(5000);
  return { event: ev, registrations: rows.map((r) => ({ ...r, phone: maskPhone(r.phone) })) };
}

/* ---------- public + devotee ---------- */

export type PublicEvent = {
  slug: string;
  kind: EventKind;
  title: { hi: string; en: string };
  description: { hi: string; en: string };
  place: { hi: string; en: string } | null;
  utsavSlug: string | null;
  startsAt: string;
  endsAt: string | null;
  closesAt: string;
  capacity: number;
  waitlistMax: number;
};

function toPublic(ev: Event): PublicEvent {
  return {
    slug: ev.slug,
    kind: ev.kind as EventKind,
    title: { hi: ev.titleHi, en: ev.titleEn },
    description: { hi: ev.descriptionHi, en: ev.descriptionEn },
    place: ev.placeHi || ev.placeEn ? { hi: ev.placeHi ?? ev.placeEn ?? "", en: ev.placeEn ?? ev.placeHi ?? "" } : null,
    utsavSlug: ev.utsavSlug,
    startsAt: ev.startsAt.toISOString(),
    endsAt: ev.endsAt?.toISOString() ?? null,
    closesAt: ev.closesAt.toISOString(),
    capacity: ev.capacity,
    waitlistMax: ev.waitlistMax,
  };
}

/** Open events that haven't started, soonest first (the public list). */
export async function listOpenEvents(db: Db, now: Date): Promise<PublicEvent[]> {
  const rows = await db.select().from(events).where(and(eq(events.status, "open"), gt(events.startsAt, now))).orderBy(asc(events.startsAt)).limit(100);
  return rows.map(toPublic);
}

/** One open event with its live seat state (the sign-up page; never cached). */
export async function openEventBySlug(db: Db, slug: unknown, now: Date) {
  const s = typeof slug === "string" && SLUG_RE.test(slug) ? slug : null;
  if (!s) return null;
  const [ev] = await db.select().from(events).where(and(eq(events.slug, s), eq(events.status, "open"), gt(events.startsAt, now))).limit(1);
  if (!ev) return null;
  return { event: toPublic(ev), seatsLeft: ev.capacity - ev.confirmed, waitlistLeft: ev.waitlistMax - ev.waitlisted, signUpOpen: ev.closesAt > now };
}

export type SignUpResult = { id: string; status: "confirmed" | "waitlisted"; already: boolean };

/** A signed-in devotee signs up: a seat if one is free, else the waitlist if it has room. */
export async function register(db: Db, devoteeId: string, slug: unknown, input: { name?: unknown }, now: Date): Promise<SignUpResult> {
  const s = typeof slug === "string" && SLUG_RE.test(slug) ? slug : null;
  if (!s) throw new InputError("event", "unknown");
  const name = typeof input.name === "string" ? input.name.trim().replace(/\s+/g, " ") : "";
  if (!NAME_RE.test(name)) throw new InputError("name", "letters only, up to 60");
  return db.transaction(async (tx) => {
    const ev = await lockEvent(tx, eq(events.slug, s));
    if (!ev || ev.status !== "open" || ev.startsAt <= now) throw new InputError("event", "unknown");
    if (ev.closesAt <= now) throw new InputError("event", "sign-ups have closed");
    const [mine] = await tx
      .select({ id: eventRegistrations.id, status: eventRegistrations.status })
      .from(eventRegistrations)
      .where(and(eq(eventRegistrations.eventId, ev.id), eq(eventRegistrations.devoteeId, devoteeId), inArray(eventRegistrations.status, ["confirmed", "waitlisted"])))
      .limit(1);
    if (mine) return { id: mine.id, status: mine.status as "confirmed" | "waitlisted", already: true };
    const [{ n }] = await tx
      .select({ n: sql<number>`count(*)` })
      .from(eventRegistrations)
      .where(and(eq(eventRegistrations.devoteeId, devoteeId), inArray(eventRegistrations.status, ["confirmed", "waitlisted"])));
    if (Number(n) >= MAX_ACTIVE_PER_DEVOTEE) throw new InputError("event", `at most ${MAX_ACTIVE_PER_DEVOTEE} active sign-ups`);
    let status: "confirmed" | "waitlisted";
    if (ev.confirmed < ev.capacity) {
      status = "confirmed";
      await tx.update(events).set({ confirmed: sql`${events.confirmed} + 1`, updatedAt: now }).where(eq(events.id, ev.id));
    } else if (ev.waitlisted < ev.waitlistMax) {
      status = "waitlisted";
      await tx.update(events).set({ waitlisted: sql`${events.waitlisted} + 1`, updatedAt: now }).where(eq(events.id, ev.id));
    } else {
      throw new InputError("event", "full");
    }
    const [row] = await tx
      .insert(eventRegistrations)
      .values({ eventId: ev.id, devoteeId, name, status, createdAt: now, updatedAt: now, confirmedAt: status === "confirmed" ? now : null })
      .returning({ id: eventRegistrations.id });
    await notify(tx, row.id, status);
    return { id: row.id, status, already: false };
  });
}

/** The devotee withdraws (before the start). A freed seat goes to the next person waiting. */
export async function cancelRegistration(db: Db, devoteeId: string, registrationId: unknown, now: Date): Promise<{ promoted: number }> {
  const id = typeof registrationId === "string" && /^[0-9a-f-]{36}$/.test(registrationId) ? registrationId : null;
  if (!id) throw new InputError("registration", "unknown");
  return db.transaction(async (tx) => {
    const [reg] = await tx.select({ eventId: eventRegistrations.eventId }).from(eventRegistrations).where(and(eq(eventRegistrations.id, id), eq(eventRegistrations.devoteeId, devoteeId))).limit(1);
    if (!reg) throw new InputError("registration", "unknown");
    const ev = await lockEvent(tx, eq(events.id, reg.eventId));
    if (!ev || ev.startsAt <= now) throw new InputError("registration", "the event has started");
    return releaseLocked(tx, ev, [id], devoteeId, now);
  });
}

/** Closes active sign-ups of one devotee on a locked event, fixes the counters, promotes. */
async function releaseLocked(tx: Tx, ev: Event, ids: string[], devoteeId: string, now: Date): Promise<{ promoted: number }> {
  const mine = and(inArray(eventRegistrations.id, ids), eq(eventRegistrations.devoteeId, devoteeId), eq(eventRegistrations.eventId, ev.id), inArray(eventRegistrations.status, ["confirmed", "waitlisted"]));
  // The event row is locked, so these statuses can't change under us.
  const before = await tx.select({ id: eventRegistrations.id, status: eventRegistrations.status }).from(eventRegistrations).where(mine);
  if (!before.length) throw new InputError("registration", "unknown or already cancelled");
  await tx.update(eventRegistrations).set({ status: "cancelled", cancelledAt: now, updatedAt: now }).where(mine);
  const c = before.filter((r) => r.status === "confirmed").length;
  const w = before.length - c;
  await tx
    .update(events)
    .set({ confirmed: sql`${events.confirmed} - ${c}`, waitlisted: sql`${events.waitlisted} - ${w}`, updatedAt: now })
    .where(eq(events.id, ev.id));
  const promoted = c > 0 ? await promote(tx, { ...ev, confirmed: ev.confirmed - c, waitlisted: ev.waitlisted - w }, now) : 0;
  return { promoted };
}

/** The devotee's sign-ups, newest event first, with waitlist place and whether it can still be cancelled. */
export async function myRegistrations(db: Db, devoteeId: string, now: Date) {
  const rows = await db
    .select({ id: eventRegistrations.id, status: eventRegistrations.status, name: eventRegistrations.name, createdAt: eventRegistrations.createdAt, event: events })
    .from(eventRegistrations)
    .innerJoin(events, eq(events.id, eventRegistrations.eventId))
    .where(eq(eventRegistrations.devoteeId, devoteeId))
    .orderBy(desc(events.startsAt))
    .limit(100);
  const out = [];
  for (const r of rows) {
    let position: number | null = null;
    if (r.status === "waitlisted") {
      const [{ n }] = await db
        .select({ n: sql<number>`count(*)` })
        .from(eventRegistrations)
        .where(
          and(
            eq(eventRegistrations.eventId, r.event.id),
            eq(eventRegistrations.status, "waitlisted"),
            or(lt(eventRegistrations.createdAt, r.createdAt), and(eq(eventRegistrations.createdAt, r.createdAt), lt(eventRegistrations.id, r.id))),
          ),
        );
      position = Number(n) + 1;
    }
    const canCancel = (r.status === "confirmed" || r.status === "waitlisted") && r.event.startsAt > now;
    out.push({ id: r.id, status: r.status, name: r.name, position, canCancel, event: { ...toPublic(r.event), status: r.event.status, cancelReason: r.event.cancelReason } });
  }
  return out;
}

/** Erasure: free the devotee's active sign-ups first (seats go to the waitlist), then delete. */
export async function releaseForErasure(tx: Tx, devoteeId: string, now: Date): Promise<void> {
  const active = await tx
    .select({ id: eventRegistrations.id, eventId: eventRegistrations.eventId })
    .from(eventRegistrations)
    .where(and(eq(eventRegistrations.devoteeId, devoteeId), inArray(eventRegistrations.status, ["confirmed", "waitlisted"])));
  for (const eventId of [...new Set(active.map((a) => a.eventId))].sort()) {
    const ev = await lockEvent(tx, eq(events.id, eventId));
    if (!ev) continue;
    await releaseLocked(tx, ev, active.filter((a) => a.eventId === eventId).map((a) => a.id), devoteeId, now);
  }
  await tx.delete(eventRegistrations).where(eq(eventRegistrations.devoteeId, devoteeId));
}

/** Retention: sign-ups are deleted 90 days after their event (the event row keeps no names). */
export async function purgeRegistrations(db: Db, now: Date): Promise<number> {
  const cutoff = new Date(now.getTime() - RETENTION_DAYS * 86_400_000);
  const old = db.select({ id: events.id }).from(events).where(lt(sql`coalesce(${events.endsAt}, ${events.startsAt})`, cutoff));
  const rows = await db.delete(eventRegistrations).where(inArray(eventRegistrations.eventId, old)).returning({ id: eventRegistrations.id });
  return rows.length;
}
