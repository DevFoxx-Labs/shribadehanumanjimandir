/**
 * Money (Plan D3): integer paise only, never floats. Amounts are always computed on the server
 * from catalogue prices; these helpers only parse, check, add and format.
 */

/** Largest single amount we accept anywhere: ₹10 crore. Far below Number.MAX_SAFE_INTEGER. */
export const MAX_PAISE = 100_000_000 * 100;

export class MoneyError extends Error {}

/** True for a whole, non-negative number of paise within MAX_PAISE. */
export function isPaise(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0 && value <= MAX_PAISE;
}

export function assertPaise(value: unknown, what = "amount"): number {
  if (!isPaise(value)) throw new MoneyError(`${what} must be whole paise between 0 and ${MAX_PAISE}`);
  return value;
}

/**
 * Parses a rupee amount typed by a person ("501", "1,001", "250.5", "250.50") into paise without
 * floating point. Returns null for anything else (signs, exponents, 3+ decimals, empty).
 */
export function parseRupees(input: unknown): number | null {
  if (typeof input !== "string" && typeof input !== "number") return null;
  const text = String(input).trim().replace(/,/g, "");
  const m = /^(\d{1,9})(?:\.(\d{1,2}))?$/.exec(text);
  if (!m) return null;
  const paise = Number(m[1]) * 100 + Number((m[2] ?? "").padEnd(2, "0"));
  return isPaise(paise) ? paise : null;
}

/** unit × qty, checked. */
export function lineAmount(unitPaise: number, qty: number): number {
  assertPaise(unitPaise, "unit price");
  if (!Number.isSafeInteger(qty) || qty <= 0) throw new MoneyError("quantity must be a positive whole number");
  return assertPaise(unitPaise * qty, "line amount");
}

export function sumPaise(values: readonly number[]): number {
  let total = 0;
  for (const v of values) total = assertPaise(total + assertPaise(v), "total");
  return total;
}

/** "₹1,23,456" or "₹250.50" (Indian digit grouping; paise shown only when not zero). */
export function formatPaise(paise: number, locale: "hi" | "en" = "en"): string {
  assertPaise(paise);
  const rupees = Math.floor(paise / 100);
  const rest = paise % 100;
  const grouped = rupees.toLocaleString(locale === "hi" ? "hi-IN" : "en-IN", { useGrouping: true, numberingSystem: "latn" } as Intl.NumberFormatOptions);
  return `₹${grouped}${rest ? `.${String(rest).padStart(2, "0")}` : ""}`;
}
