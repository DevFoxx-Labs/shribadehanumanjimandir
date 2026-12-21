/**
 * Payment confirmation (Plan D5–D6, PRD BASKET-03/04). The signed gateway webhook is the only
 * thing that marks a checkout paid; the browser's "success" callback only redirects.
 *
 * One transaction per event: the event id is recorded (replays are no-ops), the payment row is
 * inserted (unique gateway payment id), holds become bookings, and any line that can no longer
 * be fulfilled (its hold expired and the slot sold out meanwhile) gets a refund row plus a
 * refund job. Payments we can't match, the wrong amount, or a second payment for an already
 * paid checkout are refunded in full. No gateway call happens inside the transaction.
 */
import { and, asc, eq, isNull, lt, sql } from "drizzle-orm";
import type { Tx } from "../audit.ts";
import type { Db } from "../db/client.ts";
import { checkoutLines, checkouts, devoteeSessions, otpChallenges, payments, refunds, webhookEvents } from "../db/schema.ts";
import { bookUnits, confirmHeldUnits, releaseUnits } from "./capacity.ts";
import type { PaymentGateway } from "./gateway.ts";
import { enqueue, type JobHandlers } from "./jobs.ts";
import { createBookingForLine, markRefundedByLine } from "../seva/bookings.ts";
import { createDonationForLine, reverseDonationByLine, type FulfilContext, type FulfilResult } from "../daan/donations.ts";
import { createPrasadOrderForLine, issueInvoiceForCheckout, markPrasadRefundedByLine } from "../prasad/orders.ts";

/**
 * Fulfilment per line kind, inside the paid transaction (no external calls): a seva line becomes
 * a booking, a daan line a receipt, a prasad line an order (Phase G). Work that calls out (messages,
 * gateway) goes to the outbox from inside these. A fulfiler may answer { refund: reason } (a
 * foreign card for a donation without FCRA): that line alone is refunded.
 */
export type Fulfilers = Readonly<Record<string, (tx: Tx, line: typeof checkoutLines.$inferSelect, c: FulfilContext, now: Date) => Promise<FulfilResult | unknown>>>;

const fulfilers: Fulfilers = {
  seva: (tx, line, c, now) => createBookingForLine(tx, line, c.devoteeId, now),
  daan: createDonationForLine,
  prasad: createPrasadOrderForLine,
};

/**
 * Steps after every line of a paid checkout is fulfilled, in the same transaction: the prasad
 * sale document (Phase G). One may ask for lines to be refunded (a delivery fee with nothing
 * left to deliver).
 */
export type Finaliser = (tx: Tx, checkout: typeof checkouts.$inferSelect, lines: readonly (typeof checkoutLines.$inferSelect)[], now: Date) => Promise<{ refund: { lineId: string; reason: string }[] }>;
const finalisers: readonly Finaliser[] = [issueInvoiceForCheckout];

/** The gateway event, already signature-checked and parsed by the route (lib/server/razorpay.ts). */
export type GatewayEvent =
  | { eventId: string; type: "payment.captured"; payment: { id: string; orderId: string; amountPaise: number; currency: string; method: string | null; international?: boolean | null } }
  | { eventId: string; type: "refund.processed" | "refund.failed"; refund: { id: string; paymentId: string; refundId: string | null } }
  | { eventId: string; type: "other"; name: string };

export type EventResult = "duplicate" | "paid" | "already_recorded" | "refunded_whole" | "refund_updated" | "ignored";

/** `opts.fulfilers` / `opts.finalisers` exist for tests of the generic payment flow; production uses the defaults. */
export async function handleGatewayEvent(db: Db, event: GatewayEvent, now: Date, opts: { fulfilers?: Fulfilers; finalisers?: readonly Finaliser[] } = {}): Promise<EventResult> {
  return db.transaction(async (tx) => {
    const fresh = await tx
      .insert(webhookEvents)
      .values({ gateway: "razorpay", eventId: event.eventId, type: event.type === "other" ? event.name.slice(0, 60) : event.type, receivedAt: now })
      .onConflictDoNothing()
      .returning({ id: webhookEvents.id });
    if (fresh.length === 0) return "duplicate";

    if (event.type === "payment.captured") return capture(tx, event.payment, now, opts.fulfilers ?? fulfilers, opts.finalisers ?? finalisers);
    if (event.type === "refund.processed" || event.type === "refund.failed") return refundUpdate(tx, event, now);
    return "ignored";
  });
}

async function capture(tx: Tx, p: Extract<GatewayEvent, { type: "payment.captured" }>["payment"], now: Date, fulfil: Fulfilers, finish: readonly Finaliser[]): Promise<EventResult> {
  // Same payment seen again under another event id (order.paid + payment.captured): nothing to do.
  const [seen] = await tx.select({ id: payments.id }).from(payments).where(and(eq(payments.gateway, "razorpay"), eq(payments.gatewayPaymentId, p.id))).limit(1);
  if (seen) return "already_recorded";

  const [checkout] = await tx.select().from(checkouts).where(eq(checkouts.gatewayOrderId, p.orderId)).for("update").limit(1);
  const [payment] = await tx
    .insert(payments)
    .values({ checkoutId: checkout?.id ?? null, gatewayPaymentId: p.id, gatewayOrderId: p.orderId, amountPaise: p.amountPaise, currency: p.currency, method: p.method?.slice(0, 30) ?? null, createdAt: now })
    .returning({ id: payments.id });

  const reason = !checkout ? "unmatched_order" : checkout.status === "paid" ? "duplicate_payment" : p.currency !== "INR" || p.amountPaise !== checkout.totalPaise ? "amount_mismatch" : null;
  if (reason) {
    await refundWhole(tx, payment.id, p.amountPaise, reason, now);
    return "refunded_whole";
  }

  await tx.update(checkouts).set({ status: "paid", paidAt: now }).where(eq(checkouts.id, checkout.id));
  const lines = await tx.select().from(checkoutLines).where(eq(checkoutLines.checkoutId, checkout.id)).orderBy(asc(checkoutLines.position));
  for (const line of lines) {
    let ok = true;
    if (line.poolId) ok = line.holding ? await confirmHeldUnits(tx, line.poolId, line.qty) : await bookUnits(tx, line.poolId, line.qty);
    if (ok) {
      await tx.update(checkoutLines).set({ status: "confirmed", holding: false }).where(eq(checkoutLines.id, line.id));
      const ctx: FulfilContext = { devoteeId: checkout.devoteeId, paymentId: payment.id, gatewayPaymentId: p.id, method: p.method?.slice(0, 30) ?? null, international: p.international ?? null, checkout };
      const result = (await fulfil[line.kind]?.(tx, line, ctx, now)) as FulfilResult | undefined;
      if (result && typeof result === "object" && "refund" in result) await refundLine(tx, payment.id, line, result.refund, now);
    } else {
      // Sold out after payment (D6): refund just this line, automatically.
      await refundLine(tx, payment.id, line, "sold_out_after_payment", now);
    }
  }
  for (const step of finish) {
    const { refund } = await step(tx, checkout, lines, now);
    for (const r of refund) {
      const line = lines.find((l) => l.id === r.lineId);
      if (line) await refundLine(tx, payment.id, line, r.reason, now);
    }
  }
  return "paid";
}

async function refundLine(tx: Tx, paymentId: string, line: typeof checkoutLines.$inferSelect, reason: string, now: Date) {
  await tx.update(checkoutLines).set({ status: "refund_pending", holding: false }).where(eq(checkoutLines.id, line.id));
  const [r] = await tx.insert(refunds).values({ paymentId, lineId: line.id, amountPaise: line.amountPaise, reason, createdAt: now, updatedAt: now }).returning({ id: refunds.id });
  await enqueue(tx, "refund.issue", { refundId: r.id }, { dedupeKey: `refund:${r.id}` });
}

async function refundWhole(tx: Tx, paymentId: string, amountPaise: number, reason: string, now: Date) {
  const [r] = await tx.insert(refunds).values({ paymentId, lineId: null, amountPaise, reason, createdAt: now, updatedAt: now }).returning({ id: refunds.id });
  await enqueue(tx, "refund.issue", { refundId: r.id }, { dedupeKey: `refund:${r.id}` });
}

async function refundUpdate(tx: Tx, event: Extract<GatewayEvent, { type: "refund.processed" | "refund.failed" }>, now: Date): Promise<EventResult> {
  const status = event.type === "refund.processed" ? "processed" : "failed";
  const where = event.refund.refundId && /^[0-9a-f-]{36}$/.test(event.refund.refundId) ? eq(refunds.id, event.refund.refundId) : eq(refunds.gatewayRefundId, event.refund.id);
  const [r] = await tx
    .update(refunds)
    .set({ status, gatewayRefundId: sql`coalesce(${refunds.gatewayRefundId}, ${event.refund.id})`, updatedAt: now })
    .where(where)
    .returning({ lineId: refunds.lineId });
  if (!r) return "ignored";
  if (r.lineId && status === "processed") {
    await tx.update(checkoutLines).set({ status: "refunded" }).where(eq(checkoutLines.id, r.lineId));
    await markRefundedByLine(tx, r.lineId, now);
    await reverseDonationByLine(tx, r.lineId, now);
    await markPrasadRefundedByLine(tx, r.lineId, now);
  }
  return "refund_updated";
}

/**
 * Job: ask the gateway for a refund. Safe to retry: a gateway id we already stored ends it, and
 * after a timeout the refund is looked up by our id (notes.refund_id) before asking again.
 */
export function refundJobs(db: Db, gateway: PaymentGateway): JobHandlers {
  return {
    "refund.issue": async (payload) => {
      const refundId = String(payload.refundId ?? "");
      const [row] = await db
        .select({ r: refunds, gatewayPaymentId: payments.gatewayPaymentId })
        .from(refunds)
        .innerJoin(payments, eq(payments.id, refunds.paymentId))
        .where(eq(refunds.id, refundId))
        .limit(1);
      if (!row) throw new Error("refund row missing");
      if (row.r.gatewayRefundId) return;
      const found = await gateway.findRefund({ paymentId: row.gatewayPaymentId, refundId });
      const done = found ?? (await gateway.refund({ paymentId: row.gatewayPaymentId, amountPaise: row.r.amountPaise, notes: { refund_id: refundId, reason: row.r.reason } }));
      await db.update(refunds).set({ gatewayRefundId: done.id, updatedAt: new Date() }).where(and(eq(refunds.id, refundId), isNull(refunds.gatewayRefundId)));
    },
  };
}

/** Open checkouts past their hold: release the units (each checkout in its own short transaction). */
export async function expireCheckouts(db: Db, now: Date, limit = 100): Promise<number> {
  const due = await db.select({ id: checkouts.id }).from(checkouts).where(and(eq(checkouts.status, "open"), lt(checkouts.expiresAt, now))).limit(limit);
  for (const { id } of due) {
    await db.transaction(async (tx) => {
      const [c] = await tx.select({ status: checkouts.status }).from(checkouts).where(eq(checkouts.id, id)).for("update").limit(1);
      if (c?.status !== "open") return; // paid meanwhile
      const held = await tx.select().from(checkoutLines).where(and(eq(checkoutLines.checkoutId, id), eq(checkoutLines.holding, true)));
      for (const line of held) {
        if (line.poolId) await releaseUnits(tx, line.poolId, line.qty);
        await tx.update(checkoutLines).set({ holding: false }).where(eq(checkoutLines.id, line.id));
      }
      await tx.update(checkouts).set({ status: "expired" }).where(eq(checkouts.id, id));
    });
  }
  return due.length;
}

/**
 * Retention (PRD §9): OTP rows after 30 days, dead sessions, unpaid checkouts (with their email
 * and address) 24 h after they expired, webhook ids after 90 days. Paid checkouts and payments
 * are financial records and stay.
 */
export async function purgeExpired(db: Db, now: Date): Promise<Record<string, number>> {
  const day = 24 * 60 * 60 * 1000;
  const otp = await db.delete(otpChallenges).where(lt(otpChallenges.createdAt, new Date(now.getTime() - 30 * day))).returning({ id: otpChallenges.id });
  const sessions = await db.delete(devoteeSessions).where(lt(devoteeSessions.expiresAt, now)).returning({ id: devoteeSessions.id });
  const baskets = await db
    .delete(checkouts)
    .where(and(eq(checkouts.status, "expired"), lt(checkouts.expiresAt, new Date(now.getTime() - day)), sql`not exists (select 1 from payments p where p.checkout_id = ${checkouts.id})`))
    .returning({ id: checkouts.id });
  const events = await db.delete(webhookEvents).where(lt(webhookEvents.receivedAt, new Date(now.getTime() - 90 * day))).returning({ id: webhookEvents.id });
  return { otp: otp.length, sessions: sessions.length, checkouts: baskets.length, webhookEvents: events.length };
}
