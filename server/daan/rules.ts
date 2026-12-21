/**
 * Donation rules (Plan F, PRD DAAN-10…13), pure functions. Amount limits are safety limits for
 * a single online gift, not business facts: the owner confirms them (docs/owner-todo.md).
 */
import { istDay } from "../seva/rules.ts";

/** ₹1 to ₹5,00,000 per donation line (owner to confirm; also the gateway's per-payment limit). */
export const DAAN_MIN_PAISE = 100;
export const DAAN_MAX_PAISE = 5_00_000 * 100;
export const NAME_MAX = 80;
export const DEDICATION_MAX = 80;

/** Indian PAN: 5 letters, 4 digits, 1 letter. */
export const PAN_RE = /^[A-Z]{5}[0-9]{4}[A-Z]$/;
/** A name as printed on a receipt: letters (any script), marks, space, dot, apostrophe, hyphen. */
export const NAME_RE = /^[\p{L}\p{M} .'-]+$/u;

/** Indian financial year (1 April – 31 March, IST) of a moment: "2026-27". */
export function fyOf(at: Date): string {
  const day = istDay(at);
  const y = Number(day.slice(0, 4));
  const start = Number(day.slice(5, 7)) >= 4 ? y : y - 1;
  return `${start}-${String((start + 1) % 100).padStart(2, "0")}`;
}

/** The first and last calendar day of a financial year ("2026-27" → 2026-04-01 … 2027-03-31). */
export function fyRange(fy: string): { from: string; to: string } {
  if (!/^\d{4}-\d{2}$/.test(fy)) throw new Error("bad financial year");
  const y = Number(fy.slice(0, 4));
  return { from: `${y}-04-01`, to: `${y + 1}-03-31` };
}

/** DN/2027-28/000123 (PRD DAAN-12). */
export function receiptNo(fy: string, serial: number): string {
  return `DN/${fy}/${String(serial).padStart(6, "0")}`;
}

export function maskPan(last4: string | null): string | null {
  return last4 ? `XXXXXX${last4}` : null;
}

const ones = ["", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen"];
const tens = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];

function below100(n: number): string {
  return n < 20 ? ones[n] : `${tens[Math.floor(n / 10)]}${n % 10 ? ` ${ones[n % 10]}` : ""}`;
}

function below1000(n: number): string {
  const h = Math.floor(n / 100);
  const r = n % 100;
  return [h ? `${ones[h]} Hundred` : "", r ? below100(r) : ""].filter(Boolean).join(" ");
}

/** Indian-system words for whole rupees: 1,25,001 → "One Lakh Twenty Five Thousand One". */
export function rupeesInWords(rupees: number): string {
  if (!Number.isSafeInteger(rupees) || rupees < 0) throw new Error("bad amount");
  if (rupees === 0) return "Zero";
  const parts: string[] = [];
  const crore = Math.floor(rupees / 1_00_00_000);
  const lakh = Math.floor((rupees % 1_00_00_000) / 1_00_000);
  const thousand = Math.floor((rupees % 1_00_000) / 1000);
  const rest = rupees % 1000;
  if (crore) parts.push(`${crore >= 1000 ? rupeesInWords(crore) : below1000(crore)} Crore`);
  if (lakh) parts.push(`${below100(lakh)} Lakh`);
  if (thousand) parts.push(`${below100(thousand)} Thousand`);
  if (rest) parts.push(below1000(rest));
  return parts.join(" ");
}

/** "Rupees One Thousand One Hundred and Fifty Paise Only". */
export function amountInWords(paise: number): string {
  const r = Math.floor(paise / 100);
  const p = paise % 100;
  return `Rupees ${rupeesInWords(r)}${p ? ` and ${below100(p)} Paise` : ""} Only`;
}
