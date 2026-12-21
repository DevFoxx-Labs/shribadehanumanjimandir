/**
 * Settlement reconciliation (Plan F5, PRD DAAN-15; owner decision: the gateway's Settlements
 * API, no CSV upload). A daily job fetches the recon report of one day and stores its lines;
 * the accounts screen compares them with our captured payments. Read-only towards the gateway.
 */
import { and, desc, eq, gte, isNull, lt, sql } from "drizzle-orm";
import { assertCan } from "../authz.ts";
import type { Actor } from "../audit.ts";
import { enqueue, type JobHandlers } from "../commerce/jobs.ts";
import type { Db } from "../db/client.ts";
import { payments, settlementItems } from "../db/schema.ts";

export const SETTLEMENT_JOB = "settlement.fetch";

export type SettlementLine = {
  type: string;
  entityId: string;
  paymentId: string | null;
  orderId: string | null;
  settlementId: string;
  utr: string | null;
  amountPaise: number;
  feePaise: number;
  taxPaise: number;
  settledAt: Date | null;
};

/** The gateway side, implemented with the razorpay SDK (lib/server/razorpay.ts) or a fake in tests. */
export interface SettlementSource {
  report(day: { year: number; month: number; day: number }, page: { skip: number; count: number }): Promise<SettlementLine[]>;
}

const dayRe = /^\d{4}-\d{2}-\d{2}$/;

/** Enqueue a fetch for each of the last `days` days (IST), once per day (dedupe key). */
export async function scheduleSettlementFetches(db: Db, now: Date, days = 3): Promise<void> {
  for (let i = 1; i <= days; i++) {
    const day = new Date(now.getTime() + 5.5 * 3600e3 - i * 86400e3).toISOString().slice(0, 10);
    await enqueue(db, SETTLEMENT_JOB, { day }, { dedupeKey: `settle:${day}` });
  }
}

export async function recordSettlementLines(db: Db, day: string, lines: readonly SettlementLine[]): Promise<number> {
  if (!dayRe.test(day)) throw new Error("bad day");
  if (lines.length === 0) return 0;
  const rows = await db
    .insert(settlementItems)
    .values(lines.map((l) => ({ ...l, gateway: "razorpay", reportDay: day })))
    .onConflictDoNothing()
    .returning({ id: settlementItems.id });
  return rows.length;
}

export function settlementJobs(db: Db, source: SettlementSource): JobHandlers {
  return {
    [SETTLEMENT_JOB]: async (payload) => {
      const day = String(payload.day ?? "");
      if (!dayRe.test(day)) throw new Error("bad day");
      const [year, month, d] = day.split("-").map(Number);
      const count = 1000;
      for (let skip = 0; skip < 50_000; skip += count) {
        const lines = await source.report({ year, month, day: d }, { skip, count });
        await recordSettlementLines(db, day, lines);
        if (lines.length < count) break;
      }
    },
  };
}

/**
 * What doesn't match (permission ledger.view):
 *  - captured payments older than `graceDays` with no settlement line,
 *  - settlement lines for payments we never recorded,
 *  - payment lines whose gross amount differs from ours.
 */
export async function reconSummary(db: Db, actor: Actor, now: Date, graceDays = 4) {
  assertCan(actor.role, "ledger.view");
  const cutoff = new Date(now.getTime() - graceDays * 86400e3);
  const since = new Date(now.getTime() - 120 * 86400e3);
  const unsettled = await db
    .select({ id: payments.id, gatewayPaymentId: payments.gatewayPaymentId, amountPaise: payments.amountPaise, createdAt: payments.createdAt })
    .from(payments)
    .leftJoin(settlementItems, and(eq(settlementItems.type, "payment"), eq(settlementItems.entityId, payments.gatewayPaymentId)))
    .where(and(isNull(settlementItems.id), lt(payments.createdAt, cutoff), gte(payments.createdAt, since)))
    .orderBy(desc(payments.createdAt))
    .limit(100);
  const unknown = await db
    .select({ entityId: settlementItems.entityId, amountPaise: settlementItems.amountPaise, reportDay: settlementItems.reportDay, settlementId: settlementItems.settlementId })
    .from(settlementItems)
    .leftJoin(payments, eq(payments.gatewayPaymentId, settlementItems.entityId))
    .where(and(eq(settlementItems.type, "payment"), isNull(payments.id)))
    .orderBy(desc(settlementItems.reportDay))
    .limit(100);
  const mismatched = await db
    .select({ entityId: settlementItems.entityId, settled: settlementItems.amountPaise, ours: payments.amountPaise, reportDay: settlementItems.reportDay })
    .from(settlementItems)
    .innerJoin(payments, eq(payments.gatewayPaymentId, settlementItems.entityId))
    .where(and(eq(settlementItems.type, "payment"), sql`${settlementItems.amountPaise} <> ${payments.amountPaise}`))
    .limit(100);
  const [totals] = await db
    .select({
      lines: sql<number>`count(*)`.mapWith(Number),
      grossPaise: sql<number>`coalesce(sum(${settlementItems.amountPaise}), 0)`.mapWith(Number),
      feesPaise: sql<number>`coalesce(sum(${settlementItems.feePaise} + ${settlementItems.taxPaise}), 0)`.mapWith(Number),
      lastDay: sql<string | null>`max(${settlementItems.reportDay})`,
    })
    .from(settlementItems)
    .where(gte(settlementItems.fetchedAt, since));
  return { unsettled, unknown, mismatched, totals };
}
