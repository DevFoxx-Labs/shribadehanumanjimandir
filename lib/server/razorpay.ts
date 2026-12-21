import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import Razorpay from "razorpay";
import { z } from "zod";
import type { GatewayEvent } from "@/server/commerce/payments";
import type { PaymentGateway } from "@/server/commerce/gateway";
import type { SettlementLine, SettlementSource } from "@/server/daan/recon";
import { RAZORPAY_KEY_ID_RE } from "@/lib/site";

/**
 * Razorpay (Plan D5; owner decision: the official SDK). Keys only from server env, never
 * NEXT_PUBLIC_ (the key id is sent to the checkout page by the server action that opens it).
 * Fails closed: any of the three values missing → not configured → checkout is a 404.
 */
type Keys = { keyId: string; keySecret: string; webhookSecret: string };

export function razorpayKeys(): Keys | null {
  const keyId = process.env.RAZORPAY_KEY_ID?.trim();
  const keySecret = process.env.RAZORPAY_KEY_SECRET?.trim();
  const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET?.trim();
  if (!keyId || !keySecret || !webhookSecret || !RAZORPAY_KEY_ID_RE.test(keyId)) return null;
  return { keyId, keySecret, webhookSecret };
}

/** The SDK sets no timeout of its own: every call is cut at 15 s so a slow gateway can't hang a request. */
function withTimeout<T>(p: Promise<T>, ms = 15_000): Promise<T> {
  return Promise.race([p, new Promise<T>((_, reject) => setTimeout(() => reject(new Error("gateway timeout")), ms))]);
}

export function razorpayGateway(keys: Keys): PaymentGateway {
  const client = new Razorpay({ key_id: keys.keyId, key_secret: keys.keySecret });
  return {
    name: "razorpay",
    async createOrder({ amountPaise, receipt, notes }) {
      const order = await withTimeout(client.orders.create({ amount: amountPaise, currency: "INR", receipt, notes }));
      if (order.amount !== amountPaise || order.currency !== "INR") throw new Error("gateway order mismatch");
      return { id: order.id };
    },
    async refund({ paymentId, amountPaise, notes }) {
      const r = await withTimeout(client.payments.refund(paymentId, { amount: amountPaise, speed: "normal", notes }));
      return { id: r.id };
    },
    async findRefund({ paymentId, refundId }) {
      const list = await withTimeout(client.payments.fetchMultipleRefund(paymentId, { count: 100 }));
      const hit = list.items.find((r) => String((r.notes as Record<string, unknown> | undefined)?.refund_id ?? "") === refundId);
      return hit ? { id: hit.id } : null;
    },
  };
}

/**
 * Webhook signature: HMAC-SHA256 of the raw body with the webhook secret, compared in constant
 * time (the SDK's helper uses `===`, so it isn't used here).
 */
export function validSignature(rawBody: string, signature: string | null, secret: string): boolean {
  if (!signature || !/^[0-9a-f]{64}$/.test(signature)) return false;
  const expected = createHmac("sha256", secret).update(rawBody).digest();
  return timingSafeEqual(expected, Buffer.from(signature, "hex"));
}

const entity = <T extends z.ZodType>(schema: T) => z.object({ entity: schema });
const paymentEntity = z.object({ id: z.string().regex(/^pay_[A-Za-z0-9]{6,40}$/), order_id: z.string().regex(/^order_[A-Za-z0-9]{6,40}$/), amount: z.number().int().positive(), currency: z.string().length(3), method: z.string().max(30).nullable().optional(), international: z.boolean().optional() });
const refundEntity = z.object({ id: z.string().regex(/^rfnd_[A-Za-z0-9]{6,40}$/), payment_id: z.string(), notes: z.union([z.record(z.string(), z.unknown()), z.array(z.unknown())]).optional() });
const envelope = z.object({ event: z.string().max(60), payload: z.record(z.string(), z.unknown()) });

/** Parses a verified webhook body into our event shape. Unknown or malformed events → "other". */
export function parseRazorpayEvent(eventId: string, body: unknown): GatewayEvent {
  const env = envelope.safeParse(body);
  if (!env.success) return { eventId, type: "other", name: "malformed" };
  const { event, payload } = env.data;
  if (event === "payment.captured" || event === "order.paid") {
    const p = entity(paymentEntity).safeParse(payload.payment);
    if (p.success) {
      const e = p.data.entity;
      return { eventId, type: "payment.captured", payment: { id: e.id, orderId: e.order_id, amountPaise: e.amount, currency: e.currency, method: e.method ?? null, international: e.international ?? null } };
    }
  }
  if (event === "refund.processed" || event === "refund.failed") {
    const r = entity(refundEntity).safeParse(payload.refund);
    if (r.success) {
      const notes = Array.isArray(r.data.entity.notes) ? {} : (r.data.entity.notes ?? {});
      const ours = typeof notes.refund_id === "string" ? notes.refund_id : null;
      return { eventId, type: event, refund: { id: r.data.entity.id, paymentId: r.data.entity.payment_id, refundId: ours } };
    }
  }
  return { eventId, type: "other", name: event };
}

const reconItem = z.object({
  entity_id: z.string().min(3).max(60),
  type: z.string().min(1).max(30),
  amount: z.union([z.number(), z.string()]),
  fee: z.union([z.number(), z.string()]).nullable().optional(),
  tax: z.union([z.number(), z.string()]).nullable().optional(),
  credit: z.union([z.number(), z.string()]).nullable().optional(),
  debit: z.union([z.number(), z.string()]).nullable().optional(),
  settlement_id: z.string().min(3).max(60),
  settlement_utr: z.string().max(60).nullable().optional(),
  settled_at: z.number().nullable().optional(),
  order_id: z.string().max(60).nullable().optional(),
  payment_id: z.string().max(60).nullable().optional(),
});

const paise = (v: unknown) => {
  const n = typeof v === "number" ? v : typeof v === "string" && /^-?\d+$/.test(v) ? Number(v) : 0;
  return Number.isSafeInteger(n) ? n : 0;
};

/**
 * Settlement recon report (owner decision 2026-12-20: Settlements API). Read-only. Lines that
 * don't parse are skipped, never guessed. A debit (refund, adjustment) is stored negative.
 */
export function razorpaySettlements(keys: Keys): SettlementSource {
  const client = new Razorpay({ key_id: keys.keyId, key_secret: keys.keySecret });
  return {
    async report(day, page) {
      const res = (await withTimeout(client.settlements.reports({ year: day.year, month: day.month, day: day.day, count: page.count, skip: page.skip } as never))) as unknown as { items?: unknown[] };
      const out: SettlementLine[] = [];
      for (const raw of res.items ?? []) {
        const r = reconItem.safeParse(raw);
        if (!r.success) continue;
        const i = r.data;
        const debit = paise(i.debit) > 0;
        const gross = Math.abs(paise(i.amount));
        out.push({
          type: i.type,
          entityId: i.entity_id,
          paymentId: i.type === "payment" ? i.entity_id : (i.payment_id ?? null),
          orderId: i.order_id ?? null,
          settlementId: i.settlement_id,
          utr: i.settlement_utr ?? null,
          amountPaise: debit ? -gross : gross,
          feePaise: paise(i.fee),
          taxPaise: paise(i.tax),
          settledAt: i.settled_at ? new Date(i.settled_at * 1000) : null,
        });
      }
      return out;
    },
  };
}
