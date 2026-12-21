/**
 * Donation purposes and the daan catalogue entry (Plan F1, PRD DAAN-10/11/13).
 *
 * Purposes are created by staff (role accounts or admin); the list starts empty and nothing is
 * seeded (owner decision 2026-12-20). Each change: permission → validation → write + audit in
 * one transaction.
 *
 * The catalogue entry is the only place a daan line's amount is checked. A donation's amount is
 * the donor's own choice, so the server accepts it only inside the safety limits; everything
 * else (purpose, 80G, the trust's facts) comes from the server. 80G is possible only when the
 * trust has it switched on with its PAN and URN: a donor can't ask for it otherwise.
 */
import { and, asc, eq, isNull } from "drizzle-orm";
import { z } from "zod";
import { parseRupees } from "../../lib/money.ts";
import { recordAudit, type Actor, type Tx } from "../audit.ts";
import { seal } from "../auth/crypto.ts";
import { assertCan } from "../authz.ts";
import type { CatalogEntry, LineInput, PricedLine } from "../commerce/catalog.ts";
import type { Db } from "../db/client.ts";
import { daanPurposes } from "../db/schema.ts";
import { InputError } from "../services/operations.ts";
import { DAAN_MAX_PAISE, DAAN_MIN_PAISE, DEDICATION_MAX, NAME_MAX, NAME_RE, PAN_RE } from "./rules.ts";

export const daanTag = "daan-purposes";
type Meta = { ipMasked: string | null; now: Date };
export type PurposeRow = typeof daanPurposes.$inferSelect;

const uuidRe = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const plain = /^[^\p{Cc}\p{Cf}]*$/u;

function text(value: unknown, field: string, max: number, min = 1): string {
  const v = typeof value === "string" ? value.trim().replace(/\s+/g, " ") : "";
  if (v.length < min) throw new InputError(field, "required");
  if (v.length > max) throw new InputError(field, `at most ${max} characters`);
  if (!plain.test(v)) throw new InputError(field, "invalid characters");
  return v;
}

function id(value: unknown, field = "id"): string {
  if (typeof value !== "string" || !uuidRe.test(value)) throw new InputError(field, "not found");
  return value;
}

function position(value: unknown): number {
  const n = typeof value === "string" && /^\d{1,2}$/.test(value.trim()) ? Number(value) : typeof value === "number" ? value : 0;
  if (!Number.isInteger(n) || n < 0 || n > 99) throw new InputError("position", "whole number 0–99");
  return n;
}

function parsePurpose(input: Record<string, unknown>) {
  return {
    titleHi: text(input.titleHi, "titleHi", 40),
    titleEn: text(input.titleEn, "titleEn", 40),
    whereHi: text(input.whereHi, "whereHi", 160),
    whereEn: text(input.whereEn, "whereEn", 160),
    position: position(input.position),
  };
}

/** New purposes start switched off: staff check the text, then switch them on. */
export async function createPurpose(db: Db, actor: Actor, input: Record<string, unknown>, meta: Meta) {
  assertCan(actor.role, "daan.manage");
  const values = parsePurpose(input);
  const row = await db.transaction(async (tx) => {
    const [p] = await tx.insert(daanPurposes).values({ ...values, active: false, createdBy: actor.id, createdAt: meta.now, updatedAt: meta.now }).returning();
    await recordAudit(tx, { actor, action: "daan.purpose.created", entity: "daan_purpose", entityId: p.id, after: p, ipMasked: meta.ipMasked });
    return p;
  });
  return { row, tags: [daanTag] };
}

export async function updatePurpose(db: Db, actor: Actor, purposeId: unknown, input: Record<string, unknown>, meta: Meta) {
  assertCan(actor.role, "daan.manage");
  const pid = id(purposeId);
  const values = parsePurpose(input);
  await db.transaction(async (tx) => {
    const [before] = await tx.select().from(daanPurposes).where(and(eq(daanPurposes.id, pid), isNull(daanPurposes.archivedAt))).for("update").limit(1);
    if (!before) throw new InputError("id", "not found");
    const [after] = await tx.update(daanPurposes).set({ ...values, updatedAt: meta.now }).where(eq(daanPurposes.id, pid)).returning();
    await recordAudit(tx, { actor, action: "daan.purpose.updated", entity: "daan_purpose", entityId: pid, before, after, ipMasked: meta.ipMasked });
  });
  return { tags: [daanTag] };
}

export async function setPurposeActive(db: Db, actor: Actor, purposeId: unknown, active: boolean, meta: Meta) {
  assertCan(actor.role, "daan.manage");
  const pid = id(purposeId);
  await db.transaction(async (tx) => {
    const [after] = await tx
      .update(daanPurposes)
      .set({ active, updatedAt: meta.now })
      .where(and(eq(daanPurposes.id, pid), isNull(daanPurposes.archivedAt)))
      .returning();
    if (!after) throw new InputError("id", "not found");
    await recordAudit(tx, { actor, action: active ? "daan.purpose.activated" : "daan.purpose.deactivated", entity: "daan_purpose", entityId: pid, after: { active }, ipMasked: meta.ipMasked });
  });
  return { tags: [daanTag] };
}

/** Archived purposes vanish from the form; old receipts keep their purpose name (snapshot). */
export async function archivePurpose(db: Db, actor: Actor, purposeId: unknown, meta: Meta) {
  assertCan(actor.role, "daan.manage");
  const pid = id(purposeId);
  await db.transaction(async (tx) => {
    const [after] = await tx
      .update(daanPurposes)
      .set({ archivedAt: meta.now, active: false, updatedAt: meta.now })
      .where(and(eq(daanPurposes.id, pid), isNull(daanPurposes.archivedAt)))
      .returning();
    if (!after) throw new InputError("id", "not found");
    await recordAudit(tx, { actor, action: "daan.purpose.archived", entity: "daan_purpose", entityId: pid, ipMasked: meta.ipMasked });
  });
  return { tags: [daanTag] };
}

export async function listPurposesForStaff(db: Db | Tx) {
  return db.select().from(daanPurposes).where(isNull(daanPurposes.archivedAt)).orderBy(asc(daanPurposes.position), asc(daanPurposes.createdAt));
}

export async function listActivePurposes(db: Db | Tx) {
  return db
    .select({ id: daanPurposes.id, titleHi: daanPurposes.titleHi, titleEn: daanPurposes.titleEn, whereHi: daanPurposes.whereHi, whereEn: daanPurposes.whereEn })
    .from(daanPurposes)
    .where(and(eq(daanPurposes.active, true), isNull(daanPurposes.archivedAt)))
    .orderBy(asc(daanPurposes.position), asc(daanPurposes.createdAt));
}

/* ---------- the donor's details ---------- */

const nameField = z
  .string()
  .transform((s) => s.trim().replace(/\s+/g, " "))
  .pipe(z.string().min(2).max(NAME_MAX).regex(NAME_RE));

export const daanDetailsSchema = z
  .object({
    rupees: z.union([z.string(), z.number()]),
    anonymous: z.boolean().default(false),
    name: z.string().optional().nullable(),
    dedication: z.string().optional().nullable(),
    want80G: z.boolean().default(false),
    pan: z.string().optional().nullable(),
    /** DAAN-13: Indian citizen, own funds, Indian source. Must be ticked by the donor. */
    declaration: z.literal(true),
  })
  .strict();

export type DaanDetails = { amountPaise: number; anonymous: boolean; name: string | null; dedication: string | null; want80G: boolean; pan: string | null };

/** Validates what the donor typed. `allow80G` is the trust's switch, never the donor's say. */
export function parseDaanDetails(input: unknown, allow80G: boolean): DaanDetails {
  const r = daanDetailsSchema.safeParse(input);
  if (!r.success) {
    const issue = r.error.issues[0];
    throw new InputError(`details.${issue.path.join(".") || "input"}`, issue.path[0] === "declaration" ? "required" : "invalid");
  }
  const d = r.data;
  const amountPaise = parseRupees(d.rupees);
  if (amountPaise === null || amountPaise < DAAN_MIN_PAISE || amountPaise > DAAN_MAX_PAISE) throw new InputError("details.rupees", "out of range");
  const name = d.anonymous ? null : parseName(d.name, "details.name", true);
  const dedication = d.dedication && d.dedication.trim() ? parseName(d.dedication, "details.dedication", false, DEDICATION_MAX) : null;
  if (d.want80G && !allow80G) throw new InputError("details.want80G", "unavailable");
  if (d.want80G && d.anonymous) throw new InputError("details.want80G", "not with anonymous");
  let pan: string | null = null;
  if (d.want80G) {
    pan = (d.pan ?? "").trim().toUpperCase();
    if (!PAN_RE.test(pan)) throw new InputError("details.pan", "invalid");
  }
  return { amountPaise, anonymous: d.anonymous, name, dedication, want80G: d.want80G, pan };
}

function parseName(value: unknown, field: string, required: boolean, max = NAME_MAX): string | null {
  if (typeof value !== "string" || !value.trim()) {
    if (required) throw new InputError(field, "required");
    return null;
  }
  const r = nameField.safeParse(value);
  if (!r.success || r.data.length > max) throw new InputError(field, "invalid");
  return r.data;
}

/** The trust's facts printed on a receipt, fixed when the donor pays (PRD DAAN-12). */
export type TrustSnapshot = {
  legalName: string;
  registrationNo: string;
  pan: string;
  address: string;
  templeHi: string;
  templeEn: string;
  /** Present only when 80G is on with its URN. */
  urn80G: string | null;
  urn80GDate: string | null;
};

/**
 * The daan catalogue entry. Built per request by the Next layer with the trust's facts and the
 * sealing key, so a PAN never sits in a checkout line in plain text.
 */
export function daanCatalogEntry(opts: { trust: TrustSnapshot; key: Buffer }): CatalogEntry {
  const allow80G = Boolean(opts.trust.urn80G);
  return {
    kind: "daan",
    async price(db: Db | Tx, line: LineInput): Promise<PricedLine> {
      if (line.qty !== 1 || typeof line.ref !== "string" || !uuidRe.test(line.ref)) throw new InputError("ref", "unavailable");
      const [p] = await db
        .select()
        .from(daanPurposes)
        .where(and(eq(daanPurposes.id, line.ref), eq(daanPurposes.active, true), isNull(daanPurposes.archivedAt)))
        .limit(1);
      if (!p) throw new InputError("ref", "unavailable");
      const d = parseDaanDetails(line.details, allow80G);
      return {
        kind: "daan",
        ref: p.id,
        titleHi: `दान · ${p.titleHi}`,
        titleEn: `Donation · ${p.titleEn}`,
        unitPaise: d.amountPaise,
        qty: 1,
        poolKey: null,
        // An 80G receipt needs the donor's postal address (Income-tax Rule 18AB data).
        needsAddress: d.want80G,
        details: {
          purposeId: p.id,
          purposeHi: p.titleHi,
          purposeEn: p.titleEn,
          anonymous: d.anonymous,
          name: d.name,
          dedication: d.dedication,
          is80G: d.want80G,
          panSealed: d.pan ? seal(d.pan, opts.key) : null,
          panLast4: d.pan ? d.pan.slice(-4) : null,
          declaredIndian: true,
          trust: { ...opts.trust, urn80G: d.want80G ? opts.trust.urn80G : null, urn80GDate: d.want80G ? opts.trust.urn80GDate : null },
        },
      };
    },
  };
}
