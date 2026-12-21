/**
 * Prasad orders and sale documents (Plan G2–G4, PRD PRASAD-11/12, BASKET-03): the one place an
 * order is created or changes state.
 *
 *   delivery: placed ──pack──▶ packed ──dispatch (courier + tracking)──▶ dispatched ──▶ delivered
 *   pickup:   placed ──pack──▶ packed ──ready──▶ ready ──counter QR──▶ collected
 *   placed | packed | ready ──office cancel──▶ cancelled ──gateway refund──▶ refunded
 *
 * Orders exist only from a paid line (the webhook's transaction). Every change is a conditional
 * move on the expected status, writes a prasad_order_events row and an audit row (staff) in the
 * same transaction, and queues the devotee's message in the outbox. A DB trigger refuses any
 * other edge; another trigger keeps the paid facts (product, qty, amount, mode) fixed.
 *
 * One sale document per paid checkout with prasad: a bill of supply or a tax invoice, as the CA
 * decided (RAMDOOT_GST_MODE), numbered from a gap-free series per financial year taken by a row
 * lock in the payment transaction (like donation receipts). It is append-only.
 */
import { and, asc, desc, eq, gte, inArray, isNull, lte, notExists, sql } from "drizzle-orm";
import { recordAudit, type Actor, type Tx } from "../audit.ts";
import { assertCan } from "../authz.ts";
import { releaseBookedUnits } from "../commerce/capacity.ts";
import { enqueue } from "../commerce/jobs.ts";
import type { Db } from "../db/client.ts";
import { checkoutLines, checkouts, devotees, invoiceSeries, payments, prasadInvoices, prasadOrderEvents, prasadOrders, refunds } from "../db/schema.ts";
import { InputError } from "../services/operations.ts";
import { csvCell, type FulfilContext, type FulfilResult } from "../daan/donations.ts";
import { fyOf, fyRange } from "../daan/rules.ts";
import type { GiftDetails, SupplierSnapshot } from "./catalog.ts";
import { serviceDays } from "./catalog.ts";
import { checkInvoiceToken, DELIVERY_REF, invoiceNo, invoiceToken, newOrderCode, orderCodeRe, parsePickupToken, pickupTokenValid, sameState, splitInclusive } from "./rules.ts";

export const PRASAD_NOTIFY_JOB = "notify.prasad";
export type PrasadEvent = "placed" | "dispatched" | "delivered" | "ready" | "cancelled" | "refunded";
export type OrderRow = typeof prasadOrders.$inferSelect;
export type OrderStatus = OrderRow["status"];
export type InvoiceRow = typeof prasadInvoices.$inferSelect;
type Line = typeof checkoutLines.$inferSelect;
type Meta = { ipMasked: string | null; now: Date };
type By = { type: "staff"; actor: Actor; ipMasked: string | null } | { type: "system" };

const uuidRe = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const plain = /^[^\p{Cc}\p{Cf}]*$/u;

/** Order messages (one per order event; "placed" once per checkout, with the invoice link). */
export async function notifyPrasad(tx: Tx | Db, payload: { orderId?: string; checkoutId?: string }, event: PrasadEvent): Promise<void> {
  const subject = payload.orderId ?? payload.checkoutId ?? "";
  await enqueue(tx, PRASAD_NOTIFY_JOB, { ...payload, event }, { dedupeKey: `prasad:${subject}:${event}` });
}

async function logEvent(tx: Tx, orderId: string, from: OrderStatus | null, to: OrderStatus, by: By, note: string | null, now: Date) {
  await tx.insert(prasadOrderEvents).values({ orderId, fromStatus: from, toStatus: to, actorType: by.type, actorId: by.type === "staff" ? by.actor.id : null, note: note?.slice(0, 300) ?? null, createdAt: now });
}

/** Moves one order from `from` to `to`; null if it was no longer in `from` (lost a race). */
async function move(tx: Tx, orderId: string, from: readonly OrderStatus[], to: OrderStatus, by: By, note: string | null, now: Date, set: Partial<OrderRow> = {}): Promise<OrderRow | null> {
  const [prev] = await tx.select().from(prasadOrders).where(eq(prasadOrders.id, orderId)).for("update").limit(1);
  if (!prev || !from.includes(prev.status)) return null;
  const [after] = await tx
    .update(prasadOrders)
    .set({ ...set, status: to, updatedAt: now })
    .where(and(eq(prasadOrders.id, orderId), eq(prasadOrders.status, prev.status)))
    .returning();
  if (!after) return null;
  await logEvent(tx, orderId, prev.status, to, by, note, now);
  if (by.type === "staff") await recordAudit(tx, { actor: by.actor, action: `prasad.order.${to}`, entity: "prasad_order", entityId: orderId, before: { status: prev.status }, after: { status: to, note }, ipMasked: by.ipMasked });
  return prev;
}

/* ---------- Created by the payment (inside the webhook's transaction) ---------- */

/**
 * Called by handleGatewayEvent for each confirmed prasad line, in the transaction that marks the
 * checkout paid. The delivery fee line makes no order (it goes on the invoice). A gift carries
 * the recipient's address; own delivery uses the checkout's.
 */
export async function createPrasadOrderForLine(tx: Tx, line: Line, c: FulfilContext, now: Date): Promise<FulfilResult> {
  if (line.ref === DELIVERY_REF) return;
  const d = (line.details ?? {}) as { mode?: string; gift?: GiftDetails | null; hsn?: string | null; gstRatePercent?: number | null };
  if (!line.poolId || (d.mode !== "delivery" && d.mode !== "pickup")) return { refund: "prasad_details_missing" };
  const gift = d.mode === "delivery" ? (d.gift ?? null) : null;
  const shipTo = d.mode === "delivery" ? (gift ? { name: gift.name, phone: gift.phone, line1: gift.line1, line2: gift.line2 ?? null, city: gift.city, state: gift.state, pincode: gift.pincode } : c.checkout.address) : null;
  if (d.mode === "delivery" && !shipTo) return { refund: "prasad_address_missing" };
  const pincode = shipTo ? String((shipTo as { pincode?: unknown }).pincode ?? "") : null;
  const etaDays = pincode ? await serviceDays(tx, pincode) : null;
  const [o] = await tx
    .insert(prasadOrders)
    .values({
      code: newOrderCode(),
      devoteeId: c.devoteeId,
      checkoutId: line.checkoutId,
      lineId: line.id,
      productId: line.ref,
      poolId: line.poolId,
      titleHi: line.titleHi,
      titleEn: line.titleEn,
      qty: line.qty,
      amountPaise: line.amountPaise,
      hsn: d.hsn ?? null,
      gstRatePercent: d.gstRatePercent ?? null,
      mode: d.mode,
      shipTo,
      gift: !!gift,
      giftMessage: gift?.message ?? null,
      etaDays,
      createdAt: now,
      updatedAt: now,
    })
    .returning({ id: prasadOrders.id });
  // The address now lives on the order (one copy); the line keeps only references.
  await tx.update(checkoutLines).set({ details: { productId: line.ref, orderId: o.id, mode: d.mode, supplier: (line.details as { supplier?: unknown }).supplier ?? null } }).where(eq(checkoutLines.id, line.id));
  await logEvent(tx, o.id, null, "placed", { type: "system" }, null, now);
}

/** Next number in the financial year's invoice series (row lock; a rollback gives it back). */
export async function nextInvoiceSerial(tx: Tx, fy: string): Promise<number> {
  const [row] = await tx
    .insert(invoiceSeries)
    .values({ fy, last: 1 })
    .onConflictDoUpdate({ target: invoiceSeries.fy, set: { last: sql`${invoiceSeries.last} + 1` } })
    .returning({ last: invoiceSeries.last });
  return row.last;
}

export type InvoiceLine = {
  titleHi: string;
  titleEn: string;
  hsn: string | null;
  qty: number;
  unitPaise: number;
  amountPaise: number;
  ratePercent: number | null;
  taxablePaise: number;
  cgstPaise: number;
  sgstPaise: number;
  igstPaise: number;
};

const addressText = (a: Record<string, unknown>) => [a.line1, a.line2, a.city, a.state, a.pincode].filter((x) => typeof x === "string" && x.trim()).join(", ");

/**
 * After the paid checkout's lines are fulfilled (same transaction): one sale document for the
 * prasad that was actually confirmed, plus the delivery fee if something is delivered. A fee
 * with nothing left to deliver (every delivery line sold out) is refunded.
 */
export async function issueInvoiceForCheckout(tx: Tx, checkout: typeof checkouts.$inferSelect, original: readonly Line[], now: Date): Promise<{ refund: { lineId: string; reason: string }[] }> {
  const prasadLines = original.filter((l) => l.kind === "prasad");
  if (!prasadLines.length) return { refund: [] };
  const ids = prasadLines.map((l) => l.id);
  const status = new Map((await tx.select({ id: checkoutLines.id, status: checkoutLines.status }).from(checkoutLines).where(inArray(checkoutLines.id, ids))).map((r) => [r.id, r.status]));
  const orders = await tx.select().from(prasadOrders).where(eq(prasadOrders.checkoutId, checkout.id)).orderBy(asc(prasadOrders.createdAt));
  const fee = prasadLines.find((l) => l.ref === DELIVERY_REF && status.get(l.id) === "confirmed") ?? null;
  const refund: { lineId: string; reason: string }[] = [];
  const keepFee = fee && orders.some((o) => o.mode === "delivery");
  if (fee && !keepFee) refund.push({ lineId: fee.id, reason: "no_delivery_items" });
  if (!orders.length) return { refund };

  const supplier = (prasadLines.find((l) => (l.details as { supplier?: unknown } | null)?.supplier)?.details as { supplier: SupplierSnapshot }).supplier;
  const tax = supplier.kind === "tax_invoice";
  const own = checkout.address as Record<string, unknown> | null;
  const firstGift = orders.find((o) => o.gift)?.shipTo as Record<string, unknown> | undefined;
  const placeOfSupply = tax ? String(own?.state ?? firstGift?.state ?? supplier.state ?? "") || null : null;
  const intra = sameState(placeOfSupply, supplier.state);
  const row = (titleHi: string, titleEn: string, hsn: string | null, qty: number, amountPaise: number, rate: number | null): InvoiceLine => {
    const split = tax ? splitInclusive(amountPaise, rate ?? 0, intra) : { taxablePaise: amountPaise, cgstPaise: 0, sgstPaise: 0, igstPaise: 0 };
    return { titleHi, titleEn, hsn: tax ? hsn : null, qty, unitPaise: Math.round(amountPaise / qty), amountPaise, ratePercent: tax ? (rate ?? 0) : null, ...split };
  };
  const lines = orders.map((o) => row(o.titleHi, o.titleEn, o.hsn, o.qty, o.amountPaise, o.gstRatePercent));
  if (keepFee && fee) {
    const fd = fee.details as { hsn?: string | null; gstRatePercent?: number | null };
    lines.push(row(fee.titleHi, fee.titleEn, fd.hsn ?? null, 1, fee.amountPaise, fd.gstRatePercent ?? null));
  }
  const totalPaise = lines.reduce((s, l) => s + l.amountPaise, 0);
  const taxPaise = lines.reduce((s, l) => s + l.cgstPaise + l.sgstPaise + l.igstPaise, 0);
  const fy = fyOf(now);
  const serial = await nextInvoiceSerial(tx, fy);
  await tx.insert(prasadInvoices).values({
    fy,
    serial,
    invoiceNo: invoiceNo(fy, serial),
    kind: supplier.kind,
    checkoutId: checkout.id,
    devoteeId: checkout.devoteeId,
    supplier,
    buyer: own ? { name: String(own.name ?? ""), address: addressText(own) } : null,
    placeOfSupply,
    lines,
    totalPaise,
    taxPaise,
    createdAt: now,
  });
  await notifyPrasad(tx, { checkoutId: checkout.id }, "placed");
  return { refund };
}

/* ---------- Staff moves (G2/G3) ---------- */

function orderId(value: unknown): string {
  if (typeof value !== "string" || !uuidRe.test(value)) throw new InputError("id", "invalid");
  return value;
}

async function staffMove(db: Db, actor: Actor, action: "prasad.orders" | "prasad.pickup", id: unknown, mode: "delivery" | "pickup" | null, from: readonly OrderStatus[], to: OrderStatus, meta: Meta, set: Partial<OrderRow> = {}, event: PrasadEvent | null = null, note: string | null = null) {
  assertCan(actor.role, action);
  const oid = orderId(id);
  return db.transaction(async (tx) => {
    const [o] = await tx.select({ mode: prasadOrders.mode, status: prasadOrders.status }).from(prasadOrders).where(eq(prasadOrders.id, oid)).limit(1);
    if (!o) throw new InputError("id", "not found");
    if (mode && o.mode !== mode) throw new InputError("id", `this is a ${o.mode} order`);
    const prev = await move(tx, oid, from, to, { type: "staff", actor, ipMasked: meta.ipMasked }, note, meta.now, set);
    if (!prev) throw new InputError("id", `order is ${o.status}`);
    if (event) await notifyPrasad(tx, { orderId: oid }, event);
    return { orderId: oid };
  });
}

export const markPacked = (db: Db, actor: Actor, id: unknown, meta: Meta) => staffMove(db, actor, "prasad.orders", id, null, ["placed"], "packed", meta, { packedAt: meta.now });

export async function markDispatched(db: Db, actor: Actor, id: unknown, input: { courier: unknown; tracking: unknown }, meta: Meta) {
  const courier = typeof input.courier === "string" ? input.courier.trim().replace(/\s+/g, " ") : "";
  const tracking = typeof input.tracking === "string" ? input.tracking.trim() : "";
  if (courier.length < 2 || courier.length > 40 || !plain.test(courier)) throw new InputError("courier", "2–40 characters");
  if (!/^[A-Za-z0-9-]{4,40}$/.test(tracking)) throw new InputError("tracking", "4–40 letters, digits or -");
  return staffMove(db, actor, "prasad.orders", id, "delivery", ["placed", "packed"], "dispatched", meta, { courier, tracking, dispatchedAt: meta.now }, "dispatched", `${courier} ${tracking}`);
}

/** Delivered: the gift message has done its job and is erased (minimisation). */
export const markDelivered = (db: Db, actor: Actor, id: unknown, meta: Meta) => staffMove(db, actor, "prasad.orders", id, "delivery", ["dispatched"], "delivered", meta, { deliveredAt: meta.now, giftMessage: null }, "delivered");

export const markReady = (db: Db, actor: Actor, id: unknown, meta: Meta) => staffMove(db, actor, "prasad.orders", id, "pickup", ["placed", "packed"], "ready", meta, { readyAt: meta.now }, "ready");

/** Counter scan or typed code (PRASAD-11b). The QR's signature is checked; a code alone works too (staff read it from the devotee's phone). */
export async function collectAtCounter(db: Db, actor: Actor, key: Buffer, input: { token?: unknown; code?: unknown }, meta: Meta) {
  assertCan(actor.role, "prasad.pickup");
  let code: string;
  if (typeof input.token === "string" && input.token) {
    const t = parsePickupToken(input.token);
    if (!t) throw new InputError("code", "invalid");
    code = t.code;
    const [o] = await db.select({ id: prasadOrders.id }).from(prasadOrders).where(eq(prasadOrders.code, code)).limit(1);
    if (!o || !pickupTokenValid(key, o.id, t)) throw new InputError("code", "not found");
  } else {
    code = typeof input.code === "string" ? input.code.trim().toUpperCase() : "";
    if (!orderCodeRe.test(code)) throw new InputError("code", "invalid");
  }
  return db.transaction(async (tx) => {
    const [o] = await tx.select().from(prasadOrders).where(eq(prasadOrders.code, code)).for("update").limit(1);
    if (!o) throw new InputError("code", "not found");
    if (o.mode !== "pickup") throw new InputError("code", "this order is delivered by courier");
    if (o.status === "collected") return { already: true, orderId: o.id };
    const by = { type: "staff" as const, actor, ipMasked: meta.ipMasked };
    if (o.status === "placed" || o.status === "packed") await move(tx, o.id, ["placed", "packed"], "ready", by, "handed over at the counter", meta.now, { readyAt: meta.now });
    const prev = await move(tx, o.id, ["ready"], "collected", by, null, meta.now, { collectedAt: meta.now });
    if (!prev) throw new InputError("code", `order is ${o.status}`);
    return { already: false, orderId: o.id };
  });
}

/**
 * Office cancellation (PRASAD-13: damaged/wrong item reported with a photo, or the temple can't
 * fulfil it): before dispatch or collection only. Stock is given back and the order's amount is
 * refunded to the original method through the refund job.
 */
export async function cancelOrderByStaff(db: Db, actor: Actor, id: unknown, reasonInput: unknown, meta: Meta) {
  assertCan(actor.role, "prasad.cancel");
  const oid = orderId(id);
  const reason = typeof reasonInput === "string" ? reasonInput.trim().replace(/\s+/g, " ") : "";
  if (reason.length < 5 || reason.length > 200 || !plain.test(reason)) throw new InputError("reason", "5–200 characters");
  return db.transaction(async (tx) => {
    const prev = await move(tx, oid, ["placed", "packed", "ready"], "cancelled", { type: "staff", actor, ipMasked: meta.ipMasked }, reason, meta.now, { cancelledAt: meta.now, giftMessage: null });
    if (!prev) throw new InputError("id", "can no longer be cancelled (dispatched, collected or already cancelled)");
    await releaseBookedUnits(tx, prev.poolId, prev.qty);
    const [p] = await tx
      .select({ id: payments.id })
      .from(payments)
      .where(and(eq(payments.checkoutId, prev.checkoutId), notExists(tx.select({ x: sql`1` }).from(refunds).where(and(eq(refunds.paymentId, payments.id), isNull(refunds.lineId))))))
      .orderBy(asc(payments.createdAt))
      .limit(1);
    if (!p) throw new Error("order without payment");
    const [r] = await tx.insert(refunds).values({ paymentId: p.id, lineId: prev.lineId, amountPaise: prev.amountPaise, reason: "prasad_cancelled_by_office", createdAt: meta.now, updatedAt: meta.now }).returning({ id: refunds.id });
    await tx.update(checkoutLines).set({ status: "refund_pending" }).where(eq(checkoutLines.id, prev.lineId));
    await enqueue(tx, "refund.issue", { refundId: r.id }, { dedupeKey: `refund:${r.id}` });
    await notifyPrasad(tx, { orderId: oid }, "cancelled");
    return { refundPaise: prev.amountPaise };
  });
}

/** The refund for a cancelled order was paid out by the gateway (from the refund webhook). */
export async function markPrasadRefundedByLine(tx: Tx, lineId: string, now: Date): Promise<void> {
  const [o] = await tx.select({ id: prasadOrders.id }).from(prasadOrders).where(and(eq(prasadOrders.lineId, lineId), eq(prasadOrders.status, "cancelled"))).limit(1);
  if (!o) return;
  if (await move(tx, o.id, ["cancelled"], "refunded", { type: "system" }, null, now)) await notifyPrasad(tx, { orderId: o.id }, "refunded");
}

/* ---------- Reads ---------- */

export async function listOrdersForStaff(db: Db, actor: Actor, filter: { status?: string | null; mode?: string | null; limit?: number }) {
  assertCan(actor.role, "prasad.orders");
  const statuses = ["placed", "packed", "dispatched", "delivered", "ready", "collected", "cancelled", "refunded"] as const;
  const st = statuses.find((s) => s === filter.status) ?? null;
  const md = filter.mode === "delivery" || filter.mode === "pickup" ? filter.mode : null;
  const where = and(st ? eq(prasadOrders.status, st) : inArray(prasadOrders.status, ["placed", "packed", "dispatched", "ready"]), md ? eq(prasadOrders.mode, md) : undefined);
  return db.select().from(prasadOrders).where(where).orderBy(asc(prasadOrders.createdAt)).limit(Math.min(filter.limit ?? 200, 500));
}

export async function orderByCode(db: Db, actor: Actor, code: string) {
  assertCan(actor.role, "prasad.pickup");
  if (!orderCodeRe.test(code)) return null;
  const [o] = await db.select().from(prasadOrders).where(eq(prasadOrders.code, code)).limit(1);
  return o ?? null;
}

/** What the prasad dashboard tile shows: to pack/dispatch and ready for pickup. */
export async function prasadQueue(db: Db) {
  const rows = await db
    .select({ status: prasadOrders.status, mode: prasadOrders.mode, n: sql<number>`count(*)` })
    .from(prasadOrders)
    .where(inArray(prasadOrders.status, ["placed", "packed", "ready"]))
    .groupBy(prasadOrders.status, prasadOrders.mode);
  const n = (f: (r: (typeof rows)[number]) => boolean) => rows.filter(f).reduce((s, r) => s + Number(r.n), 0);
  return { toDispatch: n((r) => r.mode === "delivery"), toReady: n((r) => r.mode === "pickup" && r.status !== "ready"), ready: n((r) => r.status === "ready") };
}

export async function listOwnOrders(db: Db, devoteeId: string) {
  const orders = await db.select().from(prasadOrders).where(eq(prasadOrders.devoteeId, devoteeId)).orderBy(desc(prasadOrders.createdAt)).limit(100);
  const invoices = orders.length
    ? await db.select({ id: prasadInvoices.id, checkoutId: prasadInvoices.checkoutId, invoiceNo: prasadInvoices.invoiceNo, kind: prasadInvoices.kind }).from(prasadInvoices).where(and(eq(prasadInvoices.devoteeId, devoteeId), inArray(prasadInvoices.checkoutId, [...new Set(orders.map((o) => o.checkoutId))])))
    : [];
  const byCheckout = new Map(invoices.map((i) => [i.checkoutId, i]));
  return orders.map((o) => ({ o, invoice: byCheckout.get(o.checkoutId) ?? null }));
}

export async function ordersForCheckout(db: Db, devoteeId: string, checkoutId: string) {
  if (!uuidRe.test(checkoutId)) return { orders: [], invoice: null };
  const orders = await db.select().from(prasadOrders).where(and(eq(prasadOrders.checkoutId, checkoutId), eq(prasadOrders.devoteeId, devoteeId))).orderBy(asc(prasadOrders.createdAt));
  const [invoice] = await db.select().from(prasadInvoices).where(and(eq(prasadInvoices.checkoutId, checkoutId), eq(prasadInvoices.devoteeId, devoteeId))).limit(1);
  return { orders, invoice: invoice ?? null };
}

export async function getInvoice(db: Db, invoiceId: string): Promise<InvoiceRow | null> {
  if (!uuidRe.test(invoiceId)) return null;
  const [row] = await db.select().from(prasadInvoices).where(eq(prasadInvoices.id, invoiceId)).limit(1);
  return row ?? null;
}

/** The devotee's own invoice; another devotee's id gives the same null as an unknown one. */
export async function ownInvoice(db: Db, devoteeId: string, invoiceId: string): Promise<InvoiceRow | null> {
  if (!uuidRe.test(invoiceId)) return null;
  const [row] = await db.select().from(prasadInvoices).where(and(eq(prasadInvoices.id, invoiceId), eq(prasadInvoices.devoteeId, devoteeId))).limit(1);
  return row ?? null;
}

export { checkInvoiceToken, invoiceToken };

const rupees = (paise: number) => (paise / 100).toFixed(2);
const istDate = (d: Date) => new Date(d.getTime() + 5.5 * 3600e3).toISOString().slice(0, 10);

/** Sales register for the CA (one row per invoice line), audited. */
export async function invoicesCsv(db: Db, actor: Actor, fy: string, meta: Meta): Promise<string> {
  assertCan(actor.role, "ledger.export");
  const { from, to } = fyRange(fy);
  const rows = await db
    .select()
    .from(prasadInvoices)
    .where(and(gte(prasadInvoices.createdAt, new Date(`${from}T00:00:00+05:30`)), lte(prasadInvoices.createdAt, new Date(`${to}T23:59:59.999+05:30`))))
    .orderBy(asc(prasadInvoices.fy), asc(prasadInvoices.serial));
  const head = ["invoice_no", "date", "kind", "buyer", "place_of_supply", "item", "hsn", "qty", "amount", "taxable", "gst_rate", "cgst", "sgst", "igst"];
  const out = [head.join(",")];
  for (const inv of rows) {
    for (const l of inv.lines as InvoiceLine[]) {
      out.push(
        [inv.invoiceNo, istDate(inv.createdAt), inv.kind, (inv.buyer as { name?: string } | null)?.name ?? "", inv.placeOfSupply ?? "", l.titleEn, l.hsn ?? "", l.qty, rupees(l.amountPaise), rupees(l.taxablePaise), l.ratePercent ?? "", rupees(l.cgstPaise), rupees(l.sgstPaise), rupees(l.igstPaise)]
          .map(csvCell)
          .join(","),
      );
    }
  }
  await recordAudit(db, { actor, action: "prasad.invoices.export", entity: "prasad_invoices", entityId: null, after: { fy, rows: rows.length }, ipMasked: meta.ipMasked });
  return `${out.join("\r\n")}\r\n`;
}

/** Message recipient for an order or a checkout: the buyer's phone and email (never the gift recipient's). */
export async function prasadRecipient(db: Db, payload: { orderId?: string; checkoutId?: string }) {
  const checkoutId = payload.checkoutId ?? (payload.orderId ? (await db.select({ c: prasadOrders.checkoutId }).from(prasadOrders).where(eq(prasadOrders.id, payload.orderId)).limit(1))[0]?.c : undefined);
  if (!checkoutId || !uuidRe.test(checkoutId)) return null;
  const [c] = await db.select({ email: checkouts.email, phone: devotees.phone }).from(checkouts).innerJoin(devotees, eq(devotees.id, checkouts.devoteeId)).where(eq(checkouts.id, checkoutId)).limit(1);
  return c ? { checkoutId, ...c } : null;
}
