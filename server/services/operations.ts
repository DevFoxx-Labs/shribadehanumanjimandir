/**
 * Staff operations (Plan C4): the ONE place each business rule lives, used by every admin
 * screen. Each function: permission check (server/authz.ts) → allow-list validation → the
 * change and its audit row in one transaction → the cache tags the caller must refresh.
 * Inputs are `unknown`: never trust the form.
 */
import { and, desc, eq, gte, isNull } from "drizzle-orm";
import { istDate, validateConfig, type AartiSlot, type DarshanSlot, type DateRule } from "../../lib/timings.ts";
import { recordAudit, type Actor } from "../audit.ts";
import { assertCan } from "../authz.ts";
import type { Db } from "../db/client.ts";
import { crowdUpdates, notices, shringarPhotos, timingOverrides, utsavDates } from "../db/schema.ts";

/** Cache tags of the public data (lib/data/public.ts uses the same names). */
export const tags = { timings: "timings", notices: "notices", crowd: "crowd", shringar: "shringar", utsav: "utsav" } as const;

export class InputError extends Error {
  constructor(public readonly field: string, message: string) {
    super(message);
    this.name = "InputError";
  }
}

type Meta = { ipMasked: string | null; now: Date };

const isoDate = /^\d{4}-\d{2}-\d{2}$/;
const hhmm = /^([01]\d|2[0-3]):[0-5]\d$/;

function dateField(value: unknown, field: string): string {
  if (typeof value !== "string" || !isoDate.test(value) || Number.isNaN(Date.parse(`${value}T00:00:00Z`))) throw new InputError(field, "date YYYY-MM-DD required");
  return value;
}

function textField(value: unknown, field: string, max: number, required = true): string {
  const v = typeof value === "string" ? value.trim().replace(/\s+/g, " ") : "";
  if (required && !v) throw new InputError(field, "required");
  if (v.length > max) throw new InputError(field, `at most ${max} characters`);
  return v;
}

function oneOf<T extends string>(value: unknown, allowed: readonly T[], field: string): T {
  if (typeof value !== "string" || !(allowed as readonly string[]).includes(value)) throw new InputError(field, "not an allowed value");
  return value as T;
}

/* ---------- Notices ---------- */

export const noticeLevels = ["info", "important", "urgent"] as const;

export async function publishNotice(db: Db, actor: Actor, input: Record<string, unknown>, meta: Meta) {
  assertCan(actor.role, "notice.publish");
  const level = oneOf(input.level, noticeLevels, "level");
  const textHi = textField(input.textHi, "textHi", 280);
  const textEn = textField(input.textEn, "textEn", 280);
  const startsAt = input.startsAt instanceof Date ? input.startsAt : meta.now;
  const hours = Number(input.hours);
  if (!Number.isInteger(hours) || hours < 1 || hours > 24 * 30) throw new InputError("hours", "1 hour to 30 days");
  const endsAt = new Date(startsAt.getTime() + hours * 3600_000);
  const row = await db.transaction(async (tx) => {
    const [n] = await tx.insert(notices).values({ level, textHi, textEn, startsAt, endsAt, createdBy: actor.id }).returning();
    await recordAudit(tx, { actor, action: "notice.published", entity: "notice", entityId: n.id, after: n, ipMasked: meta.ipMasked });
    return n;
  });
  return { row, tags: [tags.notices] };
}

export async function withdrawNotice(db: Db, actor: Actor, id: unknown, meta: Meta) {
  assertCan(actor.role, "notice.publish");
  if (typeof id !== "string" || !/^[0-9a-f-]{36}$/.test(id)) throw new InputError("id", "invalid");
  await db.transaction(async (tx) => {
    const [before] = await tx.select().from(notices).where(and(eq(notices.id, id), isNull(notices.withdrawnAt))).limit(1);
    if (!before) throw new InputError("id", "not found");
    await tx.update(notices).set({ withdrawnAt: meta.now }).where(eq(notices.id, id));
    await recordAudit(tx, { actor, action: "notice.withdrawn", entity: "notice", entityId: id, before, ipMasked: meta.ipMasked });
  });
  return { tags: [tags.notices] };
}

/* ---------- Crowd ---------- */

export const crowdLevels = ["low", "moderate", "high", "very_high"] as const;

export async function setCrowdLevel(db: Db, actor: Actor, level: unknown, meta: Meta) {
  assertCan(actor.role, "crowd.update");
  const value = oneOf(level, crowdLevels, "level");
  await db.transaction(async (tx) => {
    const [before] = await tx.select().from(crowdUpdates).orderBy(desc(crowdUpdates.createdAt), desc(crowdUpdates.id)).limit(1);
    const [row] = await tx.insert(crowdUpdates).values({ level: value, createdBy: actor.id, createdAt: meta.now }).returning();
    await recordAudit(tx, { actor, action: "crowd.updated", entity: "crowd", entityId: String(row.id), before: before ? { level: before.level } : null, after: { level: value }, ipMasked: meta.ipMasked });
  });
  return { tags: [tags.crowd] };
}

/* ---------- Timing overrides ---------- */

function slotsField<T>(value: unknown, field: string, kind: "darshan" | "aarti", ids: readonly string[]): T[] | null {
  if (value === null || value === undefined || value === "") return null;
  if (!Array.isArray(value) || value.length === 0 || value.length > 8) throw new InputError(field, "1–8 slots");
  return value.map((s, i) => {
    const o = s as Record<string, unknown>;
    const id = oneOf(o?.id, ids, `${field}.${i}.id`);
    if (kind === "darshan") {
      if (typeof o.start !== "string" || !hhmm.test(o.start) || typeof o.end !== "string" || !hhmm.test(o.end)) throw new InputError(`${field}.${i}`, "HH:MM");
      return { id, start: o.start, end: o.end } as T;
    }
    if (typeof o.time !== "string" || !hhmm.test(o.time)) throw new InputError(`${field}.${i}`, "HH:MM");
    return { id, time: o.time } as T;
  });
}

/**
 * Adds a date rule (closure, or changed darshan/aarti for a date range). The result is checked
 * with the timings engine's own validator, so the public pages can never get a broken schedule.
 * `slotIds` = the ids the site has labels for (content/temple/timings.ts).
 */
export async function addTimingOverride(db: Db, actor: Actor, input: Record<string, unknown>, slotIds: { darshan: readonly string[]; aarti: readonly string[] }, meta: Meta) {
  assertCan(actor.role, "timings.override");
  const fromDate = dateField(input.fromDate, "fromDate");
  const toDate = dateField(input.toDate, "toDate");
  if (toDate < fromDate) throw new InputError("toDate", "must not be before the start date");
  const today = istDate(meta.now).date;
  if (toDate < today) throw new InputError(toDate === fromDate ? "fromDate" : "toDate", "must not be in the past");
  const closed = input.closed === true || input.closed === "on" || input.closed === "true";
  const darshan = closed ? null : slotsField<DarshanSlot>(input.darshan, "darshan", "darshan", slotIds.darshan);
  const aarti = closed ? null : slotsField<AartiSlot>(input.aarti, "aarti", "aarti", slotIds.aarti);
  const noteHi = textField(input.noteHi, "noteHi", 160, false);
  const noteEn = textField(input.noteEn, "noteEn", 160, false);
  if (!closed && !darshan && !aarti && !noteHi) throw new InputError("closed", "choose a closure, changed timings or a note");
  if (Boolean(noteHi) !== Boolean(noteEn)) throw new InputError("noteEn", "give the note in both languages");
  const rule: DateRule = { id: "new", from: fromDate, to: toDate, ...(closed ? { closed: true } : {}), ...(darshan ? { darshan } : {}), ...(aarti ? { aarti } : {}), ...(noteHi ? { note: { hi: noteHi, en: noteEn } } : {}) };
  const problems = validateConfig({ base: { darshan: [], aarti: [] }, dates: [rule] });
  if (problems.length) throw new InputError("darshan", problems.join("; "));
  const row = await db.transaction(async (tx) => {
    const [r] = await tx.insert(timingOverrides).values({ fromDate, toDate, closed, darshan, aarti, noteHi: noteHi || null, noteEn: noteEn || null, createdBy: actor.id }).returning();
    await recordAudit(tx, { actor, action: "timings.override_added", entity: "timing_override", entityId: r.id, after: r, ipMasked: meta.ipMasked });
    return r;
  });
  return { row, tags: [tags.timings] };
}

export async function archiveTimingOverride(db: Db, actor: Actor, id: unknown, meta: Meta) {
  assertCan(actor.role, "timings.override");
  if (typeof id !== "string" || !/^[0-9a-f-]{36}$/.test(id)) throw new InputError("id", "invalid");
  await db.transaction(async (tx) => {
    const [before] = await tx.select().from(timingOverrides).where(and(eq(timingOverrides.id, id), isNull(timingOverrides.archivedAt))).limit(1);
    if (!before) throw new InputError("id", "not found");
    await tx.update(timingOverrides).set({ archivedAt: meta.now }).where(eq(timingOverrides.id, id));
    await recordAudit(tx, { actor, action: "timings.override_removed", entity: "timing_override", entityId: id, before, ipMasked: meta.ipMasked });
  });
  return { tags: [tags.timings] };
}

/* ---------- Shringar photo (the file itself is stored by lib/server/storage.ts first) ---------- */

export async function recordShringarPhoto(db: Db, actor: Actor, input: { forDate: unknown; objectKey: string; width: number; height: number }, meta: Meta) {
  assertCan(actor.role, "shringar.publish");
  const forDate = dateField(input.forDate, "forDate");
  if (!/^shringar\/[A-Za-z0-9_-]{16,64}$/.test(input.objectKey)) throw new InputError("file", "invalid object key");
  const row = await db.transaction(async (tx) => {
    const [r] = await tx.insert(shringarPhotos).values({ forDate, objectKey: input.objectKey, width: input.width, height: input.height, createdBy: actor.id }).returning();
    await recordAudit(tx, { actor, action: "shringar.published", entity: "shringar_photo", entityId: r.id, after: r, ipMasked: meta.ipMasked });
    return r;
  });
  return { row, tags: [tags.shringar] };
}

export async function withdrawShringarPhoto(db: Db, actor: Actor, id: unknown, meta: Meta) {
  assertCan(actor.role, "shringar.publish");
  if (typeof id !== "string" || !/^[0-9a-f-]{36}$/.test(id)) throw new InputError("id", "invalid");
  await db.transaction(async (tx) => {
    const [before] = await tx.select().from(shringarPhotos).where(and(eq(shringarPhotos.id, id), isNull(shringarPhotos.withdrawnAt))).limit(1);
    if (!before) throw new InputError("id", "not found");
    await tx.update(shringarPhotos).set({ withdrawnAt: meta.now }).where(eq(shringarPhotos.id, id));
    await recordAudit(tx, { actor, action: "shringar.withdrawn", entity: "shringar_photo", entityId: id, before, ipMasked: meta.ipMasked });
  });
  return { tags: [tags.shringar] };
}

/* ---------- Festival dates ---------- */

export async function addUtsavDate(db: Db, actor: Actor, input: Record<string, unknown>, slugs: readonly string[], meta: Meta) {
  assertCan(actor.role, "utsav.dates");
  const slug = oneOf(input.slug, slugs, "slug");
  const date = dateField(input.date, "date");
  const endDate = input.endDate ? dateField(input.endDate, "endDate") : null;
  if (endDate && endDate < date) throw new InputError("endDate", "must not be before the date");
  const [dup] = await db.select({ id: utsavDates.id }).from(utsavDates).where(and(eq(utsavDates.slug, slug), eq(utsavDates.date, date), isNull(utsavDates.archivedAt))).limit(1);
  if (dup) throw new InputError("date", "already added");
  const row = await db.transaction(async (tx) => {
    const [r] = await tx.insert(utsavDates).values({ slug, date, endDate, createdBy: actor.id }).returning();
    await recordAudit(tx, { actor, action: "utsav.date_added", entity: "utsav_date", entityId: r.id, after: r, ipMasked: meta.ipMasked });
    return r;
  });
  return { row, tags: [tags.utsav] };
}

export async function archiveUtsavDate(db: Db, actor: Actor, id: unknown, meta: Meta) {
  assertCan(actor.role, "utsav.dates");
  if (typeof id !== "string" || !/^[0-9a-f-]{36}$/.test(id)) throw new InputError("id", "invalid");
  await db.transaction(async (tx) => {
    const [before] = await tx.select().from(utsavDates).where(and(eq(utsavDates.id, id), isNull(utsavDates.archivedAt))).limit(1);
    if (!before) throw new InputError("id", "not found");
    await tx.update(utsavDates).set({ archivedAt: meta.now }).where(eq(utsavDates.id, id));
    await recordAudit(tx, { actor, action: "utsav.date_removed", entity: "utsav_date", entityId: id, before, ipMasked: meta.ipMasked });
  });
  return { tags: [tags.utsav] };
}

/* ---------- Reads for the admin screens and the public getters ---------- */

export async function listActiveOverrides(db: Db, today: string) {
  return db.select().from(timingOverrides).where(and(isNull(timingOverrides.archivedAt), gte(timingOverrides.toDate, today))).orderBy(timingOverrides.fromDate);
}

export function overridesToDateRules(rows: (typeof timingOverrides.$inferSelect)[]): DateRule[] {
  return rows.map((r) => ({
    id: r.id,
    from: r.fromDate,
    to: r.toDate,
    ...(r.closed ? { closed: true } : {}),
    ...(r.darshan ? { darshan: r.darshan as DarshanSlot[] } : {}),
    ...(r.aarti ? { aarti: r.aarti as AartiSlot[] } : {}),
    ...(r.noteHi && r.noteEn ? { note: { hi: r.noteHi, en: r.noteEn } } : {}),
  }));
}

export async function listLiveNotices(db: Db, now: Date) {
  return db.select().from(notices).where(and(isNull(notices.withdrawnAt), gte(notices.endsAt, now))).orderBy(desc(notices.createdAt)).limit(20);
}

export async function currentCrowd(db: Db) {
  const [row] = await db.select().from(crowdUpdates).orderBy(desc(crowdUpdates.createdAt), desc(crowdUpdates.id)).limit(1);
  return row ?? null;
}

export async function latestShringar(db: Db, limit = 10) {
  return db.select().from(shringarPhotos).where(isNull(shringarPhotos.withdrawnAt)).orderBy(desc(shringarPhotos.forDate), desc(shringarPhotos.createdAt)).limit(limit);
}

export async function listUtsavDates(db: Db, fromDate: string) {
  return db.select().from(utsavDates).where(and(isNull(utsavDates.archivedAt), gte(utsavDates.date, fromDate))).orderBy(utsavDates.date);
}

/** True only for a photo that is published and not withdrawn (the media route serves nothing else). */
export async function isShringarLive(db: Db, objectKey: string): Promise<boolean> {
  const [row] = await db.select({ id: shringarPhotos.id }).from(shringarPhotos).where(and(eq(shringarPhotos.objectKey, objectKey), isNull(shringarPhotos.withdrawnAt))).limit(1);
  return Boolean(row);
}
