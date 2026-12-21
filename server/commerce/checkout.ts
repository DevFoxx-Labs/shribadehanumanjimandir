/**
 * Checkout (Plan D4–D5, PRD BASKET-02/04). The client sends only what it wants (kind, ref,
 * qty, details); every price is re-read from the catalogue here. Capacity is held for 15 minutes
 * in the same transaction that writes the snapshot, so 100 parallel checkouts for 10 places
 * give exactly 10 holds. A double click or retry with the same idempotency key returns the same
 * checkout. The gateway order is created after the transaction commits, never inside it.
 */
import { and, asc, eq, isNull } from "drizzle-orm";
import { z } from "zod";
import type { Db } from "../db/client.ts";
import { capacityPools, checkoutLines, checkouts } from "../db/schema.ts";
import { hasConsent, recordConsent, type ConsentMeta } from "../devotee/consent.ts";
import { InputError } from "../services/operations.ts";
import { holdUnits } from "./capacity.ts";
import type { Catalog, PricedLine } from "./catalog.ts";
import type { PaymentGateway } from "./gateway.ts";
import { lineAmount, sumPaise } from "../../lib/money.ts";

export const CHECKOUT_HOLD_MS = 15 * 60 * 1000;
export const MAX_LINES = 20;

export class SoldOutError extends InputError {
  constructor(public readonly position: number) {
    super(`lines.${position}`, "sold out");
  }
}

const lineSchema = z.object({
  kind: z.string().regex(/^[a-z]{2,16}$/),
  ref: z.string().regex(/^[A-Za-z0-9:_-]{1,64}$/),
  qty: z.number().int().min(1).max(100),
  details: z.unknown().optional(),
});

export const addressSchema = z.object({
  name: z.string().trim().min(2).max(80),
  line1: z.string().trim().min(3).max(120),
  line2: z.string().trim().max(120).optional().nullable(),
  city: z.string().trim().min(2).max(60),
  state: z.string().trim().min(2).max(60),
  pincode: z.string().trim().regex(/^[1-9][0-9]{5}$/),
});

export const checkoutInputSchema = z.object({
  lines: z.array(lineSchema).min(1).max(MAX_LINES),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .max(254)
    .regex(/^[^\s@]+@[^\s@]+\.[^\s@]+$/)
    .optional()
    .nullable()
    .or(z.literal("").transform(() => null)),
  address: addressSchema.optional().nullable(),
  whatsappUpdates: z.boolean().default(false),
  idempotencyKey: z.string().regex(/^[A-Za-z0-9_-]{16,64}$/),
});
export type CheckoutInput = z.input<typeof checkoutInputSchema>;

function parseInput(input: unknown) {
  const r = checkoutInputSchema.safeParse(input);
  if (!r.success) {
    const issue = r.error.issues[0];
    throw new InputError(issue.path.join(".") || "input", "invalid");
  }
  return r.data;
}

/**
 * Re-prices every line (used by the basket page too: prices shown are always the server's).
 * `lines` = the devotee's lines in order, then the lines the server adds (delivery fee); the
 * first `clientCount` match the basket one to one.
 */
export async function priceLines(db: Db, catalog: Catalog, lines: readonly z.infer<typeof lineSchema>[], now: Date): Promise<{ lines: PricedLine[]; clientCount: number; totalPaise: number; needsAddress: boolean }> {
  const priced: PricedLine[] = [];
  for (const [i, line] of lines.entries()) {
    const entry = catalog.get(line.kind);
    if (!entry) throw new InputError(`lines.${i}`, "unavailable");
    const p = await entry.price(db, line, now);
    if (p.kind !== line.kind || p.qty !== line.qty) throw new InputError(`lines.${i}`, "unavailable");
    lineAmount(p.unitPaise, p.qty);
    priced.push(p);
  }
  const clientCount = priced.length;
  for (const entry of catalog.values()) {
    if (!entry.extras) continue;
    for (const x of await entry.extras(db, priced.slice(0, clientCount), now)) {
      lineAmount(x.unitPaise, x.qty);
      priced.push(x);
    }
  }
  return { lines: priced, clientCount, totalPaise: sumPaise(priced.map((p) => p.unitPaise * p.qty)), needsAddress: priced.some((p) => p.needsAddress) };
}

export async function quoteBasket(db: Db, catalog: Catalog, input: unknown, now: Date) {
  const r = z.object({ lines: z.array(lineSchema).min(1).max(MAX_LINES) }).safeParse(input);
  if (!r.success) throw new InputError("lines", "invalid");
  return priceLines(db, catalog, r.data.lines, now);
}

export type CheckoutRow = typeof checkouts.$inferSelect;

export async function startCheckout(db: Db, catalog: Catalog, devoteeId: string, input: unknown, meta: ConsentMeta): Promise<CheckoutRow> {
  const data = parseInput(input);
  const now = meta.now;

  const existing = await findByKey(db, devoteeId, data.idempotencyKey);
  if (existing) return existing;

  const quote = await priceLines(db, catalog, data.lines, now);
  if (quote.needsAddress && !data.address) throw new InputError("address", "required");
  for (const entry of catalog.values()) await entry.checkAddress?.(db, quote.lines, quote.needsAddress ? (data.address ?? null) : null);

  try {
    return await db.transaction(async (tx) => {
      const [checkout] = await tx
        .insert(checkouts)
        .values({
          devoteeId,
          totalPaise: quote.totalPaise,
          idempotencyKey: data.idempotencyKey,
          email: data.email ?? null,
          address: quote.needsAddress ? data.address : null,
          noticeVersion: meta.noticeVersion,
          createdAt: now,
          expiresAt: new Date(now.getTime() + CHECKOUT_HOLD_MS),
        })
        .returning();
      for (const [i, p] of quote.lines.entries()) {
        let poolId: string | null = null;
        if (p.poolKey) {
          const [pool] = await tx.select({ id: capacityPools.id }).from(capacityPools).where(eq(capacityPools.key, p.poolKey)).limit(1);
          if (!pool || !(await holdUnits(tx, pool.id, p.qty))) throw new SoldOutError(i);
          poolId = pool.id;
        }
        await tx.insert(checkoutLines).values({
          checkoutId: checkout.id,
          position: i,
          kind: p.kind,
          ref: p.ref,
          titleHi: p.titleHi,
          titleEn: p.titleEn,
          unitPaise: p.unitPaise,
          qty: p.qty,
          amountPaise: p.unitPaise * p.qty,
          poolId,
          holding: poolId !== null,
          details: p.details as never,
        });
      }
      // The processing notice shown above the pay button (required for this checkout).
      await recordConsent(tx, { devoteeId, purpose: "checkout", status: "granted", method: "checkout_notice" }, meta);
      // Optional WhatsApp updates: an unticked box changes nothing; ticking it is recorded once.
      if (data.whatsappUpdates && !(await hasConsent(tx, devoteeId, "whatsapp_updates"))) {
        await recordConsent(tx, { devoteeId, purpose: "whatsapp_updates", status: "granted", method: "checkbox" }, meta);
      }
      return checkout;
    });
  } catch (e) {
    // Lost a race with the same idempotency key: return the winner.
    const again = await findByKey(db, devoteeId, data.idempotencyKey);
    if (again) return again;
    throw e;
  }
}

async function findByKey(db: Db, devoteeId: string, key: string): Promise<CheckoutRow | null> {
  const [row] = await db.select().from(checkouts).where(and(eq(checkouts.devoteeId, devoteeId), eq(checkouts.idempotencyKey, key))).limit(1);
  return row ?? null;
}

/**
 * The gateway order for an open checkout (created once). Runs outside any transaction; if two
 * requests race, the second order is simply never used (it can't be paid without our page).
 */
export async function ensureGatewayOrder(db: Db, gateway: PaymentGateway, devoteeId: string, checkoutId: string, now: Date): Promise<{ orderId: string; amountPaise: number }> {
  const [c] = await db.select().from(checkouts).where(and(eq(checkouts.id, checkoutId), eq(checkouts.devoteeId, devoteeId))).limit(1);
  if (!c) throw new InputError("checkout", "not found");
  if (c.status !== "open" || c.expiresAt <= now) throw new InputError("checkout", "expired");
  if (c.gatewayOrderId) return { orderId: c.gatewayOrderId, amountPaise: c.totalPaise };
  const order = await gateway.createOrder({ amountPaise: c.totalPaise, receipt: c.id.replace(/-/g, "").slice(0, 32), notes: { checkout_id: c.id } });
  await db.update(checkouts).set({ gatewayOrderId: order.id }).where(and(eq(checkouts.id, c.id), isNull(checkouts.gatewayOrderId)));
  const [after] = await db.select({ orderId: checkouts.gatewayOrderId }).from(checkouts).where(eq(checkouts.id, c.id)).limit(1);
  return { orderId: after.orderId as string, amountPaise: c.totalPaise };
}

/** A checkout and its lines, only for its own devotee (others get null → 404). */
export async function getOwnCheckout(db: Db, devoteeId: string, checkoutId: string) {
  if (!/^[0-9a-f-]{36}$/.test(checkoutId)) return null;
  const [c] = await db.select().from(checkouts).where(and(eq(checkouts.id, checkoutId), eq(checkouts.devoteeId, devoteeId))).limit(1);
  if (!c) return null;
  const lines = await db.select().from(checkoutLines).where(eq(checkoutLines.checkoutId, c.id)).orderBy(asc(checkoutLines.position));
  return { checkout: c, lines };
}
