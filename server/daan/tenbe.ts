/**
 * Form 10BD filings and Form 10BE certificates (Plan I batch 3).
 *
 * Form 10BE is generated on the income-tax e-filing portal, per donor, after the trust files
 * Form 10BD (incometax.gov.in help: "Form 10BD/10BE"). We never make our own 10BE: accounts staff
 * record the filing (ARN + date) and attach each donor's portal PDF to the devotee whose 80G
 * receipts it covers. Safeguards against handing one donor's certificate (name, PAN, address)
 * to another:
 * - staff type the last four characters of the PAN printed on the certificate; the server
 *   accepts it only if this devotee has a standing 80G receipt that year with that PAN ending;
 * - only a PDF (magic bytes, %%EOF, no script or launch actions), at most 1 MB;
 * - the donor downloads it only from their own signed-in account (owner check in the query);
 * - every filing and upload is in the audit log, in the same transaction.
 */
import { createHash } from "node:crypto";
import { and, desc, eq, isNull, max, sql } from "drizzle-orm";
import { recordAudit, type Actor } from "../audit.ts";
import { assertCan } from "../authz.ts";
import { enqueue } from "../commerce/jobs.ts";
import type { Db } from "../db/client.ts";
import { donations, receiptCancellations, receiptSeries, tenbdFilings, tenbeCertificates } from "../db/schema.ts";
import { InputError } from "../services/operations.ts";
import { istDay } from "../seva/rules.ts";
import { fyRange, maskPan } from "./rules.ts";

export const TENBE_JOB = "notify.tenbe";
export const TENBE_MAX_BYTES = 1024 * 1024;

type Meta = { ipMasked: string | null; now: Date };

const FY_RE = /^\d{4}-\d{2}$/;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const PAN_END_RE = /^[0-9]{3}[A-Z]$/;
const ARN_RE = /^[A-Za-z0-9/-]{5,40}$/;

function fyOrThrow(value: unknown): string {
  if (typeof value !== "string" || !FY_RE.test(value)) throw new InputError("fy", "financial year like 2026-27");
  const y = Number(value.slice(0, 4));
  if (value.slice(5) !== String((y + 1) % 100).padStart(2, "0")) throw new InputError("fy", "financial year like 2026-27");
  return value;
}

/** Standing (not cancelled) 80G receipts of a year. */
const standing80G = (fy: string) => and(eq(donations.fy, fy), eq(donations.is80G, true), isNull(receiptCancellations.id));

/* ---------- Form 10BD filing ---------- */

export async function recordFiling(db: Db, actor: Actor, input: { fy: unknown; arn: unknown; filedOn: unknown }, meta: Meta) {
  assertCan(actor.role, "tenbe.manage");
  const fy = fyOrThrow(input.fy);
  const arn = typeof input.arn === "string" ? input.arn.trim() : "";
  if (!ARN_RE.test(arn)) throw new InputError("arn", "5–40 letters, digits, / or -");
  const filedOn = typeof input.filedOn === "string" ? input.filedOn : "";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(filedOn) || Number.isNaN(Date.parse(`${filedOn}T00:00:00Z`)) || new Date(`${filedOn}T00:00:00Z`).toISOString().slice(0, 10) !== filedOn) throw new InputError("filedOn", "date YYYY-MM-DD required");
  if (filedOn > istDay(meta.now)) throw new InputError("filedOn", "cannot be in the future");
  if (filedOn < fyRange(fy).from) throw new InputError("filedOn", "before the financial year");
  return db.transaction(async (tx) => {
    const [series] = await tx.select({ fy: receiptSeries.fy }).from(receiptSeries).where(eq(receiptSeries.fy, fy)).limit(1);
    if (!series) throw new InputError("fy", "no receipts in this year");
    const [last] = await tx.select({ rev: max(tenbdFilings.revision) }).from(tenbdFilings).where(eq(tenbdFilings.fy, fy));
    const revision = last?.rev === null || last?.rev === undefined ? 0 : last.rev + 1;
    // Two clicks at once: the unique (fy, revision) index refuses the second.
    const [row] = await tx.insert(tenbdFilings).values({ fy, revision, arn, filedOn, actorId: actor.id, createdAt: meta.now }).onConflictDoNothing().returning({ id: tenbdFilings.id });
    if (!row) throw new InputError("fy", "saved by someone else just now; reload");
    await recordAudit(tx, { actor, action: "tenbd.recorded", entity: "tenbd_filing", entityId: row.id, after: { fy, revision, arn, filedOn }, ipMasked: meta.ipMasked });
    return { id: row.id, revision };
  });
}

export async function latestFiling(db: Db, fy: string) {
  const [row] = await db.select().from(tenbdFilings).where(eq(tenbdFilings.fy, fy)).orderBy(desc(tenbdFilings.revision)).limit(1);
  return row ?? null;
}

/* ---------- Form 10BE: staff ---------- */

/**
 * The year's 80G donors as the portal sees them: one row per devotee + PAN ending (a devotee
 * may give for family members with their own PAN). Masked PAN only.
 */
export async function tenbeDonors(db: Db, actor: Actor, fyInput: unknown) {
  assertCan(actor.role, "tenbe.manage");
  const fy = fyOrThrow(fyInput);
  const groups = await db
    .select({
      devoteeId: donations.devoteeId,
      panLast4: donations.panLast4,
      name: sql<string>`min(${donations.donorName})`,
      receipts: sql<number>`count(*)`.mapWith(Number),
      totalPaise: sql<number>`sum(${donations.amountPaise})`.mapWith(Number),
    })
    .from(donations)
    .leftJoin(receiptCancellations, eq(receiptCancellations.donationId, donations.id))
    .where(standing80G(fy))
    .groupBy(donations.devoteeId, donations.panLast4)
    .orderBy(sql`3`);
  const certs = await db
    .select({ devoteeId: tenbeCertificates.devoteeId, panLast4: tenbeCertificates.panLast4, at: max(tenbeCertificates.createdAt) })
    .from(tenbeCertificates)
    .where(eq(tenbeCertificates.fy, fy))
    .groupBy(tenbeCertificates.devoteeId, tenbeCertificates.panLast4);
  const key = (d: string, p: string | null) => `${d}:${p}`;
  const done = new Map(certs.map((c) => [key(c.devoteeId, c.panLast4), c.at]));
  return groups.map((g) => ({ devoteeId: g.devoteeId, pan: maskPan(g.panLast4), name: g.name, receipts: g.receipts, totalPaise: g.totalPaise, certificateAt: done.get(key(g.devoteeId, g.panLast4)) ?? null }));
}

/** A PDF and nothing that runs: magic bytes, an end marker, no script or launch actions. */
export function checkPdf(bytes: Uint8Array): void {
  if (bytes.length === 0) throw new InputError("file", "choose the PDF");
  if (bytes.length > TENBE_MAX_BYTES) throw new InputError("file", "at most 1 MB");
  const head = Buffer.from(bytes.subarray(0, 5)).toString("latin1");
  const tail = Buffer.from(bytes.subarray(Math.max(0, bytes.length - 1024))).toString("latin1");
  if (head !== "%PDF-" || !tail.includes("%%EOF")) throw new InputError("file", "not a PDF");
  const body = Buffer.from(bytes).toString("latin1");
  if (/\/(JavaScript|JS|Launch|EmbeddedFile|RichMedia|XFA)\b/.test(body)) throw new InputError("file", "the PDF contains scripts or attachments");
}

export async function attachCertificate(db: Db, actor: Actor, input: { fy: unknown; devoteeId: unknown; panLast4: unknown; pdf: Uint8Array }, meta: Meta) {
  assertCan(actor.role, "tenbe.manage");
  const fy = fyOrThrow(input.fy);
  if (typeof input.devoteeId !== "string" || !UUID_RE.test(input.devoteeId)) throw new InputError("devoteeId", "not found");
  const devoteeId = input.devoteeId;
  const panLast4 = typeof input.panLast4 === "string" ? input.panLast4.trim().toUpperCase() : "";
  if (!PAN_END_RE.test(panLast4)) throw new InputError("panLast4", "the last 4 characters of the PAN on the certificate, like 234F");
  checkPdf(input.pdf);
  const sha256 = createHash("sha256").update(input.pdf).digest("hex");
  return db.transaction(async (tx) => {
    const [filing] = await tx.select({ id: tenbdFilings.id }).from(tenbdFilings).where(eq(tenbdFilings.fy, fy)).orderBy(desc(tenbdFilings.revision)).limit(1);
    if (!filing) throw new InputError("fy", "record the Form 10BD filing for this year first");
    const [match] = await tx
      .select({ id: donations.id })
      .from(donations)
      .leftJoin(receiptCancellations, eq(receiptCancellations.donationId, donations.id))
      .where(and(standing80G(fy), eq(donations.devoteeId, devoteeId), eq(donations.panLast4, panLast4)))
      .limit(1);
    // The same answer for an unknown devotee and a PAN mismatch: nothing to probe.
    if (!match) throw new InputError("panLast4", "this donor has no 80G receipt this year with that PAN; check the certificate");
    const [same] = await tx
      .select({ sha: tenbeCertificates.sha256 })
      .from(tenbeCertificates)
      .where(and(eq(tenbeCertificates.devoteeId, devoteeId), eq(tenbeCertificates.fy, fy), eq(tenbeCertificates.panLast4, panLast4)))
      .orderBy(desc(tenbeCertificates.createdAt))
      .limit(1);
    if (same?.sha === sha256) throw new InputError("file", "this file is already attached");
    const [row] = await tx
      .insert(tenbeCertificates)
      .values({ fy, filingId: filing.id, devoteeId, panLast4, pdf: input.pdf, sizeBytes: input.pdf.length, sha256, uploadedBy: actor.id, createdAt: meta.now })
      .returning({ id: tenbeCertificates.id });
    await recordAudit(tx, { actor, action: "tenbe.attached", entity: "tenbe_certificate", entityId: row.id, after: { fy, pan: maskPan(panLast4), replaces: same ? true : false, sizeBytes: input.pdf.length, sha256 }, ipMasked: meta.ipMasked });
    await enqueue(tx, TENBE_JOB, { certificateId: row.id }, { dedupeKey: `tenbe:${row.id}` });
    return { id: row.id, replaced: Boolean(same) };
  });
}

/* ---------- Form 10BE: the donor ---------- */

/**
 * The donor's years with 80G receipts, with the newest certificate per PAN if staff attached one.
 * The devotee comes from the session (no IDOR).
 */
export async function ownTenbe(db: Db, devoteeId: string) {
  const years = await db
    .select({ fy: donations.fy, panLast4: donations.panLast4 })
    .from(donations)
    .leftJoin(receiptCancellations, eq(receiptCancellations.donationId, donations.id))
    .where(and(eq(donations.devoteeId, devoteeId), eq(donations.is80G, true), isNull(receiptCancellations.id)))
    .groupBy(donations.fy, donations.panLast4)
    .orderBy(desc(donations.fy));
  const certs = await db
    .selectDistinctOn([tenbeCertificates.fy, tenbeCertificates.panLast4], { id: tenbeCertificates.id, fy: tenbeCertificates.fy, panLast4: tenbeCertificates.panLast4, createdAt: tenbeCertificates.createdAt })
    .from(tenbeCertificates)
    .where(eq(tenbeCertificates.devoteeId, devoteeId))
    .orderBy(tenbeCertificates.fy, tenbeCertificates.panLast4, desc(tenbeCertificates.createdAt));
  const byKey = new Map(certs.map((c) => [`${c.fy}:${c.panLast4}`, c]));
  return years.map((y) => {
    const c = byKey.get(`${y.fy}:${y.panLast4}`);
    return { fy: y.fy, pan: maskPan(y.panLast4), certificateId: c?.id ?? null, attachedAt: c?.createdAt ?? null };
  });
}

/** The PDF, only for its own devotee and only the newest one for that year and PAN. */
export async function ownTenbePdf(db: Db, devoteeId: string, id: string) {
  if (!UUID_RE.test(id)) return null;
  const [row] = await db
    .select({ fy: tenbeCertificates.fy, panLast4: tenbeCertificates.panLast4, pdf: tenbeCertificates.pdf, createdAt: tenbeCertificates.createdAt })
    .from(tenbeCertificates)
    .where(and(eq(tenbeCertificates.id, id), eq(tenbeCertificates.devoteeId, devoteeId)))
    .limit(1);
  if (!row) return null;
  const [newest] = await db
    .select({ id: tenbeCertificates.id })
    .from(tenbeCertificates)
    .where(and(eq(tenbeCertificates.devoteeId, devoteeId), eq(tenbeCertificates.fy, row.fy), eq(tenbeCertificates.panLast4, row.panLast4)))
    .orderBy(desc(tenbeCertificates.createdAt))
    .limit(1);
  return newest?.id === id ? { fy: row.fy, pdf: row.pdf } : null;
}
