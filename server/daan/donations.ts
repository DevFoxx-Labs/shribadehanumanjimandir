/**
 * Donations and receipts (Plan F2, F4, F5; PRD DAAN-12/13/15).
 *
 * - A receipt is written in the payment transaction (`createDonationForLine`, called by the
 *   payment capture). Its serial comes from `receipt_series` with one atomic upsert, so serials
 *   are gap-free and unique per financial year; a rollback gives the number back.
 * - No FCRA registration: a payment the gateway marks international (or doesn't mark at all)
 *   gets no receipt; the capture refunds the line instead (fail closed, DAAN-13).
 * - Receipts are never edited or deleted (DB triggers). A refund or a staff correction is a
 *   reversing entry in `receipt_cancellations`; the serial stays used.
 * - The donor's details leave the checkout line once the receipt exists (minimisation).
 */
import { createHmac, timingSafeEqual } from "node:crypto";
import { and, asc, desc, eq, isNull, sql } from "drizzle-orm";
import { recordAudit, type Actor, type Tx } from "../audit.ts";
import { open } from "../auth/crypto.ts";
import { assertCan } from "../authz.ts";
import { enqueue } from "../commerce/jobs.ts";
import type { Db } from "../db/client.ts";
import { checkoutLines, checkouts, devotees, donations, receiptCancellations, receiptSeries } from "../db/schema.ts";
import { InputError } from "../services/operations.ts";
import type { TrustSnapshot } from "./purposes.ts";
import { fyOf, fyRange, maskPan, receiptNo } from "./rules.ts";
import { transparencyTag } from "./transparency.ts";

export const RECEIPT_JOB = "notify.receipt";
export const RECEIPT_LINK_MS = 30 * 24 * 60 * 60 * 1000;
export const ledgerTag = "daan-ledger";

type Line = typeof checkoutLines.$inferSelect;
type Checkout = typeof checkouts.$inferSelect;
export type FulfilContext = { devoteeId: string; paymentId: string; gatewayPaymentId: string; method: string | null; international: boolean | null; checkout: Checkout };
export type FulfilResult = void | { refund: string };
export type DonationRow = typeof donations.$inferSelect;

/** Takes the next serial of a financial year. Must run inside the payment transaction. */
export async function nextSerial(tx: Tx, fy: string): Promise<number> {
  const [r] = await tx
    .insert(receiptSeries)
    .values({ fy, last: 1 })
    .onConflictDoUpdate({ target: receiptSeries.fy, set: { last: sql`${receiptSeries.last} + 1` } })
    .returning({ last: receiptSeries.last });
  return r.last;
}

/** Payment capture → receipt (inside the paid transaction; no external call here). */
export async function createDonationForLine(tx: Tx, line: Line, c: FulfilContext, now: Date): Promise<FulfilResult> {
  // DAAN-13 without FCRA: only domestic payments. Unknown counts as foreign (fail closed).
  if (c.international !== false) return { refund: "foreign_source_no_fcra" };
  const d = (line.details ?? {}) as Record<string, unknown>;
  const trust = d.trust as TrustSnapshot | undefined;
  if (typeof d.purposeId !== "string" || !trust || d.declaredIndian !== true) return { refund: "donation_details_missing" };
  const address = c.checkout.address ?? null;
  const is80G = d.is80G === true && typeof d.panSealed === "string" && address !== null && d.anonymous !== true;
  const fy = fyOf(now);
  const serial = await nextSerial(tx, fy);
  const [row] = await tx
    .insert(donations)
    .values({
      fy,
      serial,
      receiptNo: receiptNo(fy, serial),
      devoteeId: c.devoteeId,
      checkoutId: c.checkout.id,
      lineId: line.id,
      paymentId: c.paymentId,
      purposeId: d.purposeId,
      purposeHi: String(d.purposeHi ?? ""),
      purposeEn: String(d.purposeEn ?? ""),
      amountPaise: line.amountPaise,
      donorName: d.anonymous === true ? null : String(d.name ?? ""),
      anonymous: d.anonymous === true,
      dedication: typeof d.dedication === "string" ? d.dedication : null,
      panSealed: is80G ? (d.panSealed as string) : null,
      panLast4: is80G ? String(d.panLast4 ?? "") : null,
      address: is80G ? address : null,
      is80G,
      trust: is80G ? trust : { ...trust, urn80G: null, urn80GDate: null },
      method: c.method,
      gatewayPaymentId: c.gatewayPaymentId,
      declaredIndian: true,
      createdAt: now,
    })
    .returning({ id: donations.id });
  // The details now live on the receipt; the line keeps only references.
  await tx.update(checkoutLines).set({ details: { purposeId: d.purposeId, donationId: row.id } }).where(eq(checkoutLines.id, line.id));
  await enqueue(tx, RECEIPT_JOB, { donationId: row.id, event: "issued" }, { dedupeKey: `receipt:${row.id}:issued` });
}

/** A refunded donation line: its receipt gets a reversing entry (idempotent). */
export async function reverseDonationByLine(tx: Tx, lineId: string, now: Date): Promise<void> {
  const [d] = await tx.select({ id: donations.id }).from(donations).where(eq(donations.lineId, lineId)).limit(1);
  if (!d) return;
  await tx.insert(receiptCancellations).values({ donationId: d.id, kind: "refund", reason: "refunded", createdAt: now }).onConflictDoNothing();
}

/**
 * Staff correction (accounts or admin): a reversing entry with a reason. The money is not moved
 * here; a refund, if any, is a separate gateway decision. The serial stays used.
 */
export async function cancelReceipt(db: Db, actor: Actor, donationId: unknown, reasonInput: unknown, meta: { ipMasked: string | null; now: Date }) {
  assertCan(actor.role, "receipt.cancel");
  if (typeof donationId !== "string" || !/^[0-9a-f-]{36}$/.test(donationId)) throw new InputError("id", "not found");
  const reason = typeof reasonInput === "string" ? reasonInput.trim().replace(/\s+/g, " ") : "";
  if (reason.length < 5 || reason.length > 200 || !/^[^\p{Cc}\p{Cf}]*$/u.test(reason)) throw new InputError("reason", "5–200 characters");
  return db.transaction(async (tx) => {
    const [d] = await tx.select({ id: donations.id, receiptNo: donations.receiptNo }).from(donations).where(eq(donations.id, donationId)).limit(1);
    if (!d) throw new InputError("id", "not found");
    const done = await tx.insert(receiptCancellations).values({ donationId: d.id, kind: "staff", reason, actorId: actor.id, createdAt: meta.now }).onConflictDoNothing().returning({ id: receiptCancellations.id });
    if (done.length === 0) throw new InputError("id", "already cancelled");
    await recordAudit(tx, { actor, action: "receipt.cancelled", entity: "donation", entityId: d.id, after: { receiptNo: d.receiptNo, reason }, ipMasked: meta.ipMasked });
    return { receiptNo: d.receiptNo, tags: [ledgerTag, transparencyTag] };
  });
}

/* ---------- reads ---------- */

const receiptCols = {
  d: donations,
  cancelledAt: receiptCancellations.createdAt,
  cancelKind: receiptCancellations.kind,
  cancelReason: receiptCancellations.reason,
};

export type ReceiptView = Omit<DonationRow, "trust"> & { trust: TrustSnapshot; cancelledAt: Date | null; cancelKind: string | null; cancelReason: string | null };

function flat(r: { d: DonationRow; cancelledAt: Date | null; cancelKind: string | null; cancelReason: string | null }): ReceiptView {
  return { ...r.d, trust: r.d.trust as TrustSnapshot, cancelledAt: r.cancelledAt, cancelKind: r.cancelKind, cancelReason: r.cancelReason };
}

export async function getReceipt(db: Db | Tx, donationId: string): Promise<ReceiptView | null> {
  const [r] = await db.select(receiptCols).from(donations).leftJoin(receiptCancellations, eq(receiptCancellations.donationId, donations.id)).where(eq(donations.id, donationId)).limit(1);
  return r ? flat(r) : null;
}

/** The donor's own receipts only (IDOR: the devotee id comes from the session). */
export async function listOwnDonations(db: Db, devoteeId: string) {
  const rows = await db
    .select(receiptCols)
    .from(donations)
    .leftJoin(receiptCancellations, eq(receiptCancellations.donationId, donations.id))
    .where(eq(donations.devoteeId, devoteeId))
    .orderBy(desc(donations.createdAt))
    .limit(200);
  return rows.map(flat);
}

export async function ownDonation(db: Db, devoteeId: string, donationId: string): Promise<ReceiptView | null> {
  const r = await getReceipt(db, donationId);
  return r && r.devoteeId === devoteeId ? r : null;
}

export async function donationsForCheckout(db: Db, devoteeId: string, checkoutId: string) {
  return db
    .select({ id: donations.id, receiptNo: donations.receiptNo, amountPaise: donations.amountPaise, purposeHi: donations.purposeHi, purposeEn: donations.purposeEn })
    .from(donations)
    .where(and(eq(donations.checkoutId, checkoutId), eq(donations.devoteeId, devoteeId)))
    .orderBy(asc(donations.serial));
}

/** Ledger for the accounts screen (permission ledger.view). Newest first, paged. */
export async function ledger(db: Db, actor: Actor, opts: { fy: string; purposeId?: string | null; limit?: number; offset?: number }) {
  assertCan(actor.role, "ledger.view");
  const where = and(eq(donations.fy, opts.fy), opts.purposeId ? eq(donations.purposeId, opts.purposeId) : undefined);
  const rows = await db
    .select(receiptCols)
    .from(donations)
    .leftJoin(receiptCancellations, eq(receiptCancellations.donationId, donations.id))
    .where(where)
    .orderBy(desc(donations.serial))
    .limit(Math.min(opts.limit ?? 100, 500))
    .offset(opts.offset ?? 0);
  return rows.map((r) => {
    const v = flat(r);
    // The screen never needs the sealed PAN or the full address.
    return { ...v, panSealed: null, pan: maskPan(v.panLast4) };
  });
}

/** Fund-wise totals for a financial year: receipts minus reversing entries. */
export async function fundTotals(db: Db, actor: Actor, fy: string) {
  assertCan(actor.role, "ledger.view");
  return db
    .select({
      purposeId: donations.purposeId,
      purposeHi: sql<string>`min(${donations.purposeHi})`,
      purposeEn: sql<string>`min(${donations.purposeEn})`,
      count: sql<number>`count(*) filter (where ${receiptCancellations.id} is null)`.mapWith(Number),
      totalPaise: sql<number>`coalesce(sum(${donations.amountPaise}) filter (where ${receiptCancellations.id} is null), 0)`.mapWith(Number),
      cancelled: sql<number>`count(${receiptCancellations.id})`.mapWith(Number),
      eightyG: sql<number>`count(*) filter (where ${donations.is80G} and ${receiptCancellations.id} is null)`.mapWith(Number),
    })
    .from(donations)
    .leftJoin(receiptCancellations, eq(receiptCancellations.donationId, donations.id))
    .where(eq(donations.fy, fy))
    .groupBy(donations.purposeId)
    .orderBy(sql`2`);
}

export async function knownFinancialYears(db: Db): Promise<string[]> {
  const rows = await db.select({ fy: receiptSeries.fy }).from(receiptSeries).orderBy(desc(receiptSeries.fy));
  return rows.map((r) => r.fy);
}

/** Spreadsheet-safe CSV cell: quotes, and a leading ' before = + - @ tab CR (CSV injection). */
export function csvCell(value: unknown): string {
  let s = value === null || value === undefined ? "" : String(value);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

const csvLine = (cells: unknown[]) => cells.map(csvCell).join(",");
const rupees = (paise: number) => (paise / 100).toFixed(2);
const istDate = (d: Date) => new Date(d.getTime() + 5.5 * 3600e3).toISOString().slice(0, 10);

function addressText(a: unknown): string {
  if (!a || typeof a !== "object") return "";
  const x = a as Record<string, unknown>;
  return [x.line1, x.line2, x.city, x.state, x.pincode].filter((v) => typeof v === "string" && v).join(", ");
}

/**
 * CSV exports (permission ledger.export, audited). "ledger": every receipt of the year with its
 * status. "10bd": 80G receipts that stand, with the donor's PAN and address, as the data for
 * Form 10BD (a CA maps it to the official template; the columns are ours, not the form's).
 */
export async function exportCsv(db: Db, actor: Actor, kind: "ledger" | "10bd", fy: string, key: Buffer, meta: { ipMasked: string | null; now: Date }): Promise<string> {
  assertCan(actor.role, "ledger.export");
  fyRange(fy);
  const rows = (
    await db
      .select(receiptCols)
      .from(donations)
      .leftJoin(receiptCancellations, eq(receiptCancellations.donationId, donations.id))
      .where(and(eq(donations.fy, fy), kind === "10bd" ? and(eq(donations.is80G, true), isNull(receiptCancellations.id)) : undefined))
      .orderBy(asc(donations.serial))
  ).map(flat);
  await recordAudit(db, { actor, action: `ledger.export.${kind}`, entity: "donation", after: { fy, rows: rows.length }, ipMasked: meta.ipMasked });
  if (kind === "ledger") {
    const head = ["receipt_no", "date_ist", "purpose", "amount_inr", "donor", "anonymous", "dedication", "80g", "pan_masked", "method", "gateway_payment_id", "status", "cancel_reason"];
    return [csvLine(head), ...rows.map((r) => csvLine([r.receiptNo, istDate(r.createdAt), r.purposeEn, rupees(r.amountPaise), r.donorName ?? "Anonymous", r.anonymous, r.dedication, r.is80G, maskPan(r.panLast4), r.method, r.gatewayPaymentId, r.cancelledAt ? "cancelled" : "valid", r.cancelReason]))].join("\r\n") + "\r\n";
  }
  const head = ["receipt_no", "date_ist", "donor_name", "pan", "address", "amount_inr", "mode", "purpose"];
  return [csvLine(head), ...rows.map((r) => csvLine([r.receiptNo, istDate(r.createdAt), r.donorName, r.panSealed ? open(r.panSealed, key) : "", addressText(r.address), rupees(r.amountPaise), "Electronic", r.purposeEn]))].join("\r\n") + "\r\n";
}

/** Who to send a receipt to: the donor's verified phone and the checkout's email. */
export async function receiptRecipient(db: Db, donationId: string) {
  const [r] = await db
    .select({ d: donations, phone: devotees.phone, email: checkouts.email })
    .from(donations)
    .innerJoin(devotees, eq(devotees.id, donations.devoteeId))
    .innerJoin(checkouts, eq(checkouts.id, donations.checkoutId))
    .where(eq(donations.id, donationId))
    .limit(1);
  return r ?? null;
}

/* ---------- signed receipt links ---------- */

function mac(key: Buffer, data: string): string {
  return createHmac("sha256", key).update(data).digest("base64url").slice(0, 32);
}

/** /daan/rasid/<donationId>.<exp>.<sig>: valid 30 days; the donor's account issues new ones. */
export function receiptToken(key: Buffer, donationId: string, expiresAt: Date): string {
  const exp = Math.floor(expiresAt.getTime() / 1000);
  return `${donationId}.${exp}.${mac(key, `receipt:v1:${donationId}:${exp}`)}`;
}

export function checkReceiptToken(key: Buffer, token: string, now: Date): string | null {
  const m = /^([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\.(\d{10})\.([A-Za-z0-9_-]{32})$/.exec(token);
  if (!m) return null;
  const exp = Number(m[2]);
  if (exp * 1000 <= now.getTime()) return null;
  const a = Buffer.from(m[3]);
  const b = Buffer.from(mac(key, `receipt:v1:${m[1]}:${exp}`));
  return a.length === b.length && timingSafeEqual(a, b) ? m[1] : null;
}

