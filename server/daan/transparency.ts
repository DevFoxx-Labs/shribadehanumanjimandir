/**
 * Public donation transparency (Plan I batch 3; owner decision: income by fund only).
 *
 * Figures come only from issued receipts that stand (a cancelled or refunded receipt is out);
 * nothing is typed in by hand. No names, no single gifts, no small groups:
 * - a fund with fewer than MIN_GROUP gifts in the year joins "other funds"; if that group is
 *   itself below MIN_GROUP it is left out of every figure (only the number of such funds is
 *   said), so no total minus another total can reveal a small group;
 * - months are shown over the same funds, and a month below MIN_GROUP is merged with the next
 *   (the last with the one before) into a range, so every cell holds at least MIN_GROUP gifts.
 */
import { and, eq, isNull, sql } from "drizzle-orm";
import type { Db } from "../db/client.ts";
import { donations, receiptCancellations } from "../db/schema.ts";

export const MIN_GROUP = 5;
export const transparencyTag = "transparency";

export type IncomeRow = { purposeId: string; purposeHi: string; purposeEn: string; month: string; receipts: number; totalPaise: number };

export type PublicIncome =
  | { fy: string; enough: false }
  | {
      fy: string;
      enough: true;
      receipts: number;
      totalPaise: number;
      funds: { titleHi: string; titleEn: string; receipts: number; totalPaise: number }[];
      other: { funds: number; receipts: number; totalPaise: number } | null;
      leftOutFunds: number;
      months: { from: string; to: string; receipts: number; totalPaise: number }[];
    };

/** Pure: applies the small-group rules to per-fund, per-month rows. */
export function summariseIncome(fy: string, rows: IncomeRow[]): PublicIncome {
  const funds = new Map<string, { titleHi: string; titleEn: string; receipts: number; totalPaise: number }>();
  for (const r of rows) {
    const f = funds.get(r.purposeId) ?? { titleHi: r.purposeHi, titleEn: r.purposeEn, receipts: 0, totalPaise: 0 };
    f.receipts += r.receipts;
    f.totalPaise += r.totalPaise;
    funds.set(r.purposeId, f);
  }
  const big = [...funds].filter(([, f]) => f.receipts >= MIN_GROUP);
  const small = [...funds].filter(([, f]) => f.receipts < MIN_GROUP);
  const otherReceipts = small.reduce((a, [, f]) => a + f.receipts, 0);
  const otherShown = small.length > 0 && otherReceipts >= MIN_GROUP;
  const shown = new Set([...big.map(([id]) => id), ...(otherShown ? small.map(([id]) => id) : [])]);
  const kept = rows.filter((r) => shown.has(r.purposeId));
  const receipts = kept.reduce((a, r) => a + r.receipts, 0);
  if (receipts < MIN_GROUP) return { fy, enough: false };

  const byMonth = new Map<string, { receipts: number; totalPaise: number }>();
  for (const r of kept) {
    const m = byMonth.get(r.month) ?? { receipts: 0, totalPaise: 0 };
    m.receipts += r.receipts;
    m.totalPaise += r.totalPaise;
    byMonth.set(r.month, m);
  }
  type Span = { from: string; to: string; receipts: number; totalPaise: number };
  const months: Span[] = [];
  const pending: Span[] = [];
  for (const [month, m] of [...byMonth].sort(([a], [b]) => a.localeCompare(b))) {
    pending.push({ from: month, to: month, receipts: m.receipts, totalPaise: m.totalPaise });
    const span = merge(pending);
    if (span.receipts >= MIN_GROUP) {
      months.push(span);
      pending.length = 0;
    }
  }
  if (pending.length) {
    // Too few in the last months: fold them into the range before (there is one, as receipts ≥ MIN_GROUP).
    months.push(merge([months.pop()!, ...pending]));
  }

  return {
    fy,
    enough: true,
    receipts,
    totalPaise: kept.reduce((a, r) => a + r.totalPaise, 0),
    funds: big.map(([, f]) => f).sort((a, b) => b.totalPaise - a.totalPaise),
    other: otherShown ? { funds: small.length, receipts: otherReceipts, totalPaise: small.reduce((a, [, f]) => a + f.totalPaise, 0) } : null,
    leftOutFunds: otherShown ? 0 : small.length,
    months,
  };
}

function merge(spans: { from: string; to: string; receipts: number; totalPaise: number }[]) {
  return { from: spans[0].from, to: spans[spans.length - 1].to, receipts: spans.reduce((a, x) => a + x.receipts, 0), totalPaise: spans.reduce((a, x) => a + x.totalPaise, 0) };
}

/** A year's public income figures (standing receipts, months in IST). */
export async function publicIncome(db: Db, fy: string): Promise<PublicIncome> {
  if (!/^\d{4}-\d{2}$/.test(fy)) throw new Error("bad financial year");
  const month = sql<string>`to_char((${donations.createdAt} at time zone 'UTC') + interval '330 minutes', 'YYYY-MM')`;
  const rows = await db
    .select({
      purposeId: donations.purposeId,
      purposeHi: sql<string>`min(${donations.purposeHi})`,
      purposeEn: sql<string>`min(${donations.purposeEn})`,
      month,
      receipts: sql<number>`count(*)`.mapWith(Number),
      totalPaise: sql<number>`sum(${donations.amountPaise})`.mapWith(Number),
    })
    .from(donations)
    .leftJoin(receiptCancellations, eq(receiptCancellations.donationId, donations.id))
    .where(and(eq(donations.fy, fy), isNull(receiptCancellations.id)))
    .groupBy(donations.purposeId, month);
  return summariseIncome(fy, rows);
}
