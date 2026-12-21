/**
 * Sevas and packages (Plan E1, PRD SEVA-10). Staff create every seva, price and rule in /admin
 * (role seva_manager or admin); nothing is typed into the code, so the catalogue starts empty.
 * Each change: permission → allow-list validation → write + audit in one transaction.
 *
 * The catalogue entry at the end is the ONLY place a seva line's price comes from (Plan D4):
 * it re-reads the package, re-checks the day against the seva's rules and the booking cut-off,
 * and validates the sankalp details. Capacity is held by the checkout, atomically.
 */
import { and, asc, eq, gte, inArray, isNull, like, lte, sql } from "drizzle-orm";
import { z } from "zod";
import { parseRupees } from "../../lib/money.ts";
import { recordAudit, type Actor, type Tx } from "../audit.ts";
import { assertCan } from "../authz.ts";
import type { CatalogEntry, LineInput, PricedLine } from "../commerce/catalog.ts";
import { ensurePool } from "../commerce/capacity.ts";
import type { Db } from "../db/client.ts";
import { capacityPools, sevaPackages, sevas, utsavDates } from "../db/schema.ts";
import { normalisePhone } from "../devotee/phone.ts";
import { InputError } from "../services/operations.ts";
import { addDays, candidateDays, EVENT_WINDOW_DAYS, isBookableDay, istDay, MAX_FAMILY_NAMES, startsAt, validDay, weekdaysToMask, WISH_MAX } from "./rules.ts";

export const sevaTag = "sevas";
type Meta = { ipMasked: string | null; now: Date };
export type SevaRow = typeof sevas.$inferSelect;
export type PackageRow = typeof sevaPackages.$inferSelect;

const uuidRe = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
/** No control or bidi-override characters in anything shown to devotees or read aloud. */
const plain = /^[^\p{Cc}\p{Cf}]*$/u;

function text(value: unknown, field: string, max: number, min = 1): string {
  const v = typeof value === "string" ? value.trim().replace(/[ \t]+/g, " ") : "";
  if (v.length < min) throw new InputError(field, "required");
  if (v.length > max) throw new InputError(field, `at most ${max} characters`);
  if (!plain.test(v.replace(/\r?\n/g, " "))) throw new InputError(field, "invalid characters");
  return v;
}

function int(value: unknown, field: string, min: number, max: number): number {
  const n = typeof value === "number" ? value : typeof value === "string" && /^-?\d{1,6}$/.test(value.trim()) ? Number(value) : NaN;
  if (!Number.isInteger(n) || n < min || n > max) throw new InputError(field, `whole number ${min}–${max}`);
  return n;
}

function bool(value: unknown): boolean {
  return value === true || value === "on" || value === "true" || value === "1";
}

function hhmmToMinute(value: unknown, field: string): number {
  if (typeof value !== "string" || !/^([01]\d|2[0-3]):[0-5]\d$/.test(value)) throw new InputError(field, "time HH:MM required");
  return Number(value.slice(0, 2)) * 60 + Number(value.slice(3));
}

export type SevaInput = Record<string, unknown> & { weekdays?: unknown };

function parseSeva(input: SevaInput, utsavSlugs: readonly string[]) {
  const slug = typeof input.slug === "string" ? input.slug.trim().toLowerCase() : "";
  if (!/^[a-z0-9][a-z0-9-]{1,58}[a-z0-9]$/.test(slug)) throw new InputError("slug", "a-z, 0-9 and - only (3–60)");
  const weekdays = (Array.isArray(input.weekdays) ? input.weekdays : input.weekdays == null ? [] : [input.weekdays]).map((d) => int(d, "weekdays", 0, 6));
  const utsavSlug = typeof input.utsavSlug === "string" && input.utsavSlug.trim() ? input.utsavSlug.trim() : null;
  if (utsavSlug && !utsavSlugs.includes(utsavSlug)) throw new InputError("utsavSlug", "not an allowed value");
  const weekdayMask = weekdaysToMask(weekdays);
  if (!utsavSlug && weekdayMask === 0) throw new InputError("weekdays", "pick at least one day (or link a festival)");
  const proofType: "photo" | "video" | null = input.proofType === "photo" || input.proofType === "video" ? input.proofType : null;
  if (!proofType) throw new InputError("proofType", "not an allowed value");
  return {
    slug,
    titleHi: text(input.titleHi, "titleHi", 80),
    titleEn: text(input.titleEn, "titleEn", 80),
    summaryHi: text(input.summaryHi, "summaryHi", 200),
    summaryEn: text(input.summaryEn, "summaryEn", 200),
    deityHi: text(input.deityHi, "deityHi", 80),
    deityEn: text(input.deityEn, "deityEn", 80),
    whatHi: text(input.whatHi, "whatHi", 1200),
    whatEn: text(input.whatEn, "whatEn", 1200),
    byHi: text(input.byHi, "byHi", 120),
    byEn: text(input.byEn, "byEn", 120),
    whereHi: text(input.whereHi, "whereHi", 120),
    whereEn: text(input.whereEn, "whereEn", 120),
    startMinute: hhmmToMinute(input.startTime, "startTime"),
    durationMinutes: int(input.durationMinutes, "durationMinutes", 5, 1440),
    weekdayMask: utsavSlug ? 0 : weekdayMask,
    utsavSlug,
    dailyCapacity: int(input.dailyCapacity, "dailyCapacity", 1, 10000),
    bookingCutoffHours: int(input.bookingCutoffHours, "bookingCutoffHours", 0, 720),
    proofType,
    proofSlaHours: int(input.proofSlaHours, "proofSlaHours", 1, 720),
    inPerson: bool(input.inPerson),
    cancelCutoffHours: int(input.cancelCutoffHours, "cancelCutoffHours", 0, 720),
    cancelRefundPercent: int(input.cancelRefundPercent, "cancelRefundPercent", 0, 100),
  };
}

function id(value: unknown, field = "id"): string {
  if (typeof value !== "string" || !uuidRe.test(value)) throw new InputError(field, "invalid");
  return value;
}

/** Bad ids or a race on the slug come back as a field error, never as DB text. */
function slugTaken(e: unknown): boolean {
  return /sevas_slug_uq|duplicate key/i.test(String((e as { message?: string })?.message ?? "") + String((e as { cause?: { message?: string } })?.cause?.message ?? ""));
}

export async function createSeva(db: Db, actor: Actor, input: SevaInput, utsavSlugs: readonly string[], meta: Meta) {
  assertCan(actor.role, "seva.manage");
  const values = parseSeva(input, utsavSlugs);
  try {
    const row = await db.transaction(async (tx) => {
      const [s] = await tx.insert(sevas).values({ ...values, published: false, createdBy: actor.id, createdAt: meta.now, updatedAt: meta.now }).returning();
      await recordAudit(tx, { actor, action: "seva.created", entity: "seva", entityId: s.id, after: s, ipMasked: meta.ipMasked });
      return s;
    });
    return { row, tags: [sevaTag] };
  } catch (e) {
    if (slugTaken(e)) throw new InputError("slug", "already used");
    throw e;
  }
}

export async function updateSeva(db: Db, actor: Actor, sevaId: unknown, input: SevaInput, utsavSlugs: readonly string[], meta: Meta) {
  assertCan(actor.role, "seva.manage");
  const sid = id(sevaId);
  const values = parseSeva(input, utsavSlugs);
  try {
    await db.transaction(async (tx) => {
      const [before] = await tx.select().from(sevas).where(and(eq(sevas.id, sid), isNull(sevas.archivedAt))).for("update").limit(1);
      if (!before) throw new InputError("id", "not found");
      const [after] = await tx.update(sevas).set({ ...values, updatedAt: meta.now }).where(eq(sevas.id, sid)).returning();
      // A new daily capacity applies to every day not yet past; a day that already has more
      // bookings than the new number keeps its old limit (nobody is un-booked).
      if (after.dailyCapacity !== before.dailyCapacity) {
        await tx
          .update(capacityPools)
          .set({ capacity: after.dailyCapacity })
          .where(and(like(capacityPools.key, `seva:${sid}:%`), sql`right(${capacityPools.key}, 10) >= ${istDay(meta.now)}`, sql`${capacityPools.held} + ${capacityPools.booked} <= ${after.dailyCapacity}`));
      }
      await recordAudit(tx, { actor, action: "seva.updated", entity: "seva", entityId: sid, before, after, ipMasked: meta.ipMasked });
    });
  } catch (e) {
    if (slugTaken(e)) throw new InputError("slug", "already used");
    throw e;
  }
  return { tags: [sevaTag] };
}

/** Publishing needs at least one live package: a seva without a price can't be booked. */
export async function setSevaPublished(db: Db, actor: Actor, sevaId: unknown, published: boolean, meta: Meta) {
  assertCan(actor.role, "seva.manage");
  const sid = id(sevaId);
  await db.transaction(async (tx) => {
    const [before] = await tx.select().from(sevas).where(and(eq(sevas.id, sid), isNull(sevas.archivedAt))).for("update").limit(1);
    if (!before) throw new InputError("id", "not found");
    if (published) {
      const [p] = await tx.select({ id: sevaPackages.id }).from(sevaPackages).where(and(eq(sevaPackages.sevaId, sid), isNull(sevaPackages.archivedAt))).limit(1);
      if (!p) throw new InputError("packages", "add a package first");
    }
    await tx.update(sevas).set({ published, updatedAt: meta.now }).where(eq(sevas.id, sid));
    await recordAudit(tx, { actor, action: published ? "seva.published" : "seva.unpublished", entity: "seva", entityId: sid, before: { published: before.published }, after: { published }, ipMasked: meta.ipMasked });
  });
  return { tags: [sevaTag] };
}

export async function addPackage(db: Db, actor: Actor, sevaId: unknown, input: Record<string, unknown>, meta: Meta) {
  assertCan(actor.role, "seva.manage");
  const sid = id(sevaId, "sevaId");
  const pricePaise = parseRupees(input.price);
  if (pricePaise === null || pricePaise <= 0) throw new InputError("price", "a rupee amount like 501 or 1100.50");
  const values = {
    sevaId: sid,
    titleHi: text(input.titleHi, "titleHi", 60),
    titleEn: text(input.titleEn, "titleEn", 60),
    inclusionsHi: text(input.inclusionsHi, "inclusionsHi", 300),
    inclusionsEn: text(input.inclusionsEn, "inclusionsEn", 300),
    pricePaise,
    popular: bool(input.popular),
    proofPerBooking: bool(input.proofPerBooking),
    position: int(input.position ?? "0", "position", 0, 99),
    createdAt: meta.now,
  };
  const row = await db.transaction(async (tx) => {
    const [s] = await tx.select({ id: sevas.id }).from(sevas).where(and(eq(sevas.id, sid), isNull(sevas.archivedAt))).limit(1);
    if (!s) throw new InputError("sevaId", "not found");
    const [p] = await tx.insert(sevaPackages).values(values).returning();
    await recordAudit(tx, { actor, action: "seva.package_added", entity: "seva_package", entityId: p.id, after: p, ipMasked: meta.ipMasked });
    return p;
  });
  return { row, tags: [sevaTag] };
}

/** Packages are archived, never edited: a booking always points at the price it was paid at. */
export async function archivePackage(db: Db, actor: Actor, packageId: unknown, meta: Meta) {
  assertCan(actor.role, "seva.manage");
  const pid = id(packageId);
  await db.transaction(async (tx) => {
    const [before] = await tx.select().from(sevaPackages).where(and(eq(sevaPackages.id, pid), isNull(sevaPackages.archivedAt))).limit(1);
    if (!before) throw new InputError("id", "not found");
    await tx.update(sevaPackages).set({ archivedAt: meta.now }).where(eq(sevaPackages.id, pid));
    // The last package gone = the seva can't be priced, so it is unpublished too.
    const [left] = await tx.select({ id: sevaPackages.id }).from(sevaPackages).where(and(eq(sevaPackages.sevaId, before.sevaId), isNull(sevaPackages.archivedAt))).limit(1);
    if (!left) await tx.update(sevas).set({ published: false, updatedAt: meta.now }).where(eq(sevas.id, before.sevaId));
    await recordAudit(tx, { actor, action: "seva.package_archived", entity: "seva_package", entityId: pid, before, ipMasked: meta.ipMasked });
  });
  return { tags: [sevaTag] };
}

/* ---------- Reads ---------- */

export async function listSevasForStaff(db: Db) {
  const rows = await db.select().from(sevas).where(isNull(sevas.archivedAt)).orderBy(asc(sevas.titleEn));
  const packs = rows.length ? await db.select().from(sevaPackages).where(and(inArray(sevaPackages.sevaId, rows.map((r) => r.id)), isNull(sevaPackages.archivedAt))).orderBy(asc(sevaPackages.position), asc(sevaPackages.pricePaise)) : [];
  return rows.map((s) => ({ seva: s, packages: packs.filter((p) => p.sevaId === s.id) }));
}

export async function getSevaForStaff(db: Db, sevaId: string) {
  if (!uuidRe.test(sevaId)) return null;
  const [s] = await db.select().from(sevas).where(and(eq(sevas.id, sevaId), isNull(sevas.archivedAt))).limit(1);
  if (!s) return null;
  const packages = await db.select().from(sevaPackages).where(and(eq(sevaPackages.sevaId, s.id), isNull(sevaPackages.archivedAt))).orderBy(asc(sevaPackages.position), asc(sevaPackages.pricePaise));
  return { seva: s, packages };
}

/** Published sevas with their live packages: what the public catalogue shows (no capacity). */
export async function listPublicSevas(db: Db) {
  const rows = await db.select().from(sevas).where(and(eq(sevas.published, true), isNull(sevas.archivedAt))).orderBy(asc(sevas.titleEn));
  if (!rows.length) return [];
  const packs = await db.select().from(sevaPackages).where(and(inArray(sevaPackages.sevaId, rows.map((r) => r.id)), isNull(sevaPackages.archivedAt))).orderBy(asc(sevaPackages.position), asc(sevaPackages.pricePaise));
  return rows.map((s) => ({ seva: s, packages: packs.filter((p) => p.sevaId === s.id) })).filter((x) => x.packages.length > 0);
}

/** Live dates of a festival from today on (staff publish them in /admin/utsav). */
export async function utsavDaysFor(db: Db | Tx, slug: string, now: Date): Promise<string[]> {
  const today = istDay(now);
  const rows = await db
    .select({ date: utsavDates.date, endDate: utsavDates.endDate })
    .from(utsavDates)
    .where(and(eq(utsavDates.slug, slug), isNull(utsavDates.archivedAt), gte(sql`coalesce(${utsavDates.endDate}, ${utsavDates.date})`, today), lte(utsavDates.date, addDays(today, EVENT_WINDOW_DAYS))));
  const days: string[] = [];
  for (const r of rows) {
    for (let d = r.date; d <= (r.endDate ?? r.date) && days.length < 400; d = addDays(d, 1)) days.push(d);
  }
  return days;
}

export const poolKeyFor = (sevaId: string, day: string) => `seva:${sevaId}:${day}`;

export type DayAvailability = { date: string; left: number };

/** The bookable days of a seva with places left (0 = "भर गया"). Read at request time, never cached. */
export async function sevaAvailability(db: Db, sevaId: string, now: Date): Promise<DayAvailability[] | null> {
  if (!uuidRe.test(sevaId)) return null;
  const [s] = await db.select().from(sevas).where(and(eq(sevas.id, sevaId), eq(sevas.published, true), isNull(sevas.archivedAt))).limit(1);
  if (!s) return null;
  const days = candidateDays(s, now, s.utsavSlug ? await utsavDaysFor(db, s.utsavSlug, now) : []);
  if (!days.length) return [];
  const pools = await db.select().from(capacityPools).where(inArray(capacityPools.key, days.map((d) => poolKeyFor(s.id, d))));
  return days.map((date) => {
    const p = pools.find((x) => x.key === poolKeyFor(s.id, date));
    return { date, left: p ? Math.max(0, p.capacity - p.held - p.booked) : s.dailyCapacity };
  });
}

/* ---------- The catalogue entry (server-side pricing) ---------- */

const nameRe = /^[\p{L}\p{M} .'-]+$/u;
const nameField = z.string().trim().min(2).max(60).regex(nameRe);

export const sankalpSchema = z.object({
  date: z.string().refine(validDay),
  name: nameField,
  family: z.array(nameField).max(MAX_FAMILY_NAMES).default([]),
  gotra: z.string().trim().max(40).regex(nameRe).optional().nullable().or(z.literal("").transform(() => null)),
  wish: z.string().trim().max(WISH_MAX).regex(plain).optional().nullable().or(z.literal("").transform(() => null)),
  whatsapp: z.string().max(20),
});

export type SankalpDetails = { date: string; name: string; family: string[]; gotra: string | null; wish: string | null; whatsapp: string };

export function parseSankalp(details: unknown): SankalpDetails {
  const r = sankalpSchema.safeParse(details);
  if (!r.success) throw new InputError(`details.${r.error.issues[0].path.join(".") || "input"}`, "invalid");
  const whatsapp = normalisePhone(r.data.whatsapp);
  if (!whatsapp) throw new InputError("details.whatsapp", "invalid");
  return { date: r.data.date, name: r.data.name, family: r.data.family, gotra: r.data.gotra ?? null, wish: r.data.wish ?? null, whatsapp };
}

export const sevaCatalogEntry: CatalogEntry = {
  kind: "seva",
  async price(db: Db | Tx, line: LineInput, now: Date): Promise<PricedLine> {
    if (line.qty !== 1 || typeof line.ref !== "string" || !uuidRe.test(line.ref)) throw new InputError("ref", "unavailable");
    const [row] = await db
      .select({ p: sevaPackages, s: sevas })
      .from(sevaPackages)
      .innerJoin(sevas, eq(sevas.id, sevaPackages.sevaId))
      .where(and(eq(sevaPackages.id, line.ref), isNull(sevaPackages.archivedAt), eq(sevas.published, true), isNull(sevas.archivedAt)))
      .limit(1);
    if (!row) throw new InputError("ref", "unavailable");
    const sankalp = parseSankalp(line.details);
    const festivalDays = row.s.utsavSlug ? await utsavDaysFor(db, row.s.utsavSlug, now) : [];
    if (!isBookableDay(row.s, sankalp.date, now, festivalDays)) throw new InputError("details.date", "unavailable");
    const poolKey = poolKeyFor(row.s.id, sankalp.date);
    await ensurePool(db, poolKey, row.s.dailyCapacity);
    return {
      kind: "seva",
      ref: row.p.id,
      titleHi: `${row.s.titleHi} · ${row.p.titleHi}`,
      titleEn: `${row.s.titleEn} · ${row.p.titleEn}`,
      unitPaise: row.p.pricePaise,
      qty: 1,
      poolKey,
      needsAddress: false,
      // The rule shown before payment travels with the line and is kept on the booking.
      details: { ...sankalp, sevaId: row.s.id, startsAt: startsAt(sankalp.date, row.s.startMinute).toISOString(), cancelCutoffHours: row.s.cancelCutoffHours, cancelRefundPercent: row.s.cancelRefundPercent, proofPerBooking: row.p.proofPerBooking },
    };
  },
};
