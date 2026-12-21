/**
 * Prasad rules (Plan G, PRD PRASAD-10…13, BASKET-03): pure functions, tested without a DB.
 * Money is integer paise. GST is worked out from GST-inclusive prices, never added on top: the
 * devotee pays exactly the price shown.
 */
import { createHmac, randomInt, timingSafeEqual } from "node:crypto";

export const GST_RATES = [0, 5, 12, 18, 28] as const;
export const MAX_PINCODES = 30000;
export const GIFT_MESSAGE_MAX = 150;
export const INVOICE_LINK_MS = 30 * 24 * 60 * 60 * 1000;
/** The server-added delivery fee line's ref (a client line with this ref is refused). */
export const DELIVERY_REF = "delivery";
export const PINCODE_RE = /^[1-9][0-9]{5}$/;
export const HSN_RE = /^[0-9]{4,8}$/;

const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
export const orderCodeRe = /^PR-[A-HJ-NP-Z2-9]{8}$/;

/** "PR-7K2M9QXA": for the counter and messages; random, so it says nothing about the devotee. */
export function newOrderCode(): string {
  let s = "";
  for (let i = 0; i < 8; i++) s += CODE_ALPHABET[randomInt(CODE_ALPHABET.length)];
  return `PR-${s}`;
}

/** PR/2026-27/000123: one gap-free series per financial year for both document kinds. */
export function invoiceNo(fy: string, serial: number): string {
  return `PR/${fy}/${String(serial).padStart(6, "0")}`;
}

/** Normalised state name for comparing place of supply ("uttar  pradesh" = "Uttar Pradesh"). */
export function sameState(a: string | null | undefined, b: string | null | undefined): boolean {
  const n = (s: string | null | undefined) => (s ?? "").toLowerCase().replace(/[^a-z]/g, "");
  return n(a) !== "" && n(a) === n(b);
}

export type TaxSplit = { taxablePaise: number; cgstPaise: number; sgstPaise: number; igstPaise: number };

/**
 * Splits a GST-inclusive amount. taxable = round(amount × 100 / (100 + rate)); the rest is tax.
 * Within the trust's state the tax is CGST + SGST (SGST takes the odd paisa), otherwise IGST.
 */
export function splitInclusive(amountPaise: number, ratePercent: number, intraState: boolean): TaxSplit {
  if (!Number.isSafeInteger(amountPaise) || amountPaise < 0) throw new Error("bad amount");
  if (!(GST_RATES as readonly number[]).includes(ratePercent)) throw new Error("bad GST rate");
  const taxablePaise = Math.round((amountPaise * 100) / (100 + ratePercent));
  const tax = amountPaise - taxablePaise;
  if (!intraState) return { taxablePaise, cgstPaise: 0, sgstPaise: 0, igstPaise: tax };
  const cgstPaise = Math.floor(tax / 2);
  return { taxablePaise, cgstPaise, sgstPaise: tax - cgstPaise, igstPaise: 0 };
}

/**
 * The delivery fee for a basket: one fee per destination (the devotee's own address counts once,
 * each gift address once), waived when the prasad subtotal reaches "free above".
 */
export function deliveryFee(settings: { feePaise: number; freeAbovePaise: number | null }, prasadSubtotalPaise: number, destinations: number): number {
  if (destinations <= 0 || settings.feePaise <= 0) return 0;
  if (settings.freeAbovePaise !== null && prasadSubtotalPaise >= settings.freeAbovePaise) return 0;
  return settings.feePaise * destinations;
}

/**
 * Parses the staff pincode list: one "pincode,days" per line (days 1–30; a bare pincode needs a
 * default). Returns the rows or the first bad line number, never a partial list.
 */
export function parsePincodeList(text: string, defaultDays: number | null): { ok: true; rows: { pincode: string; days: number }[] } | { ok: false; line: number } {
  const seen = new Map<string, number>();
  const lines = text.replace(/^\uFEFF/, "").split(/\r?\n/);
  for (const [i, raw] of lines.entries()) {
    const line = raw.trim();
    if (!line || (i === 0 && /^pincode/i.test(line))) continue;
    const m = /^([1-9][0-9]{5})\s*(?:[,;\t]\s*([0-9]{1,2}))?\s*,?$/.exec(line);
    if (!m) return { ok: false, line: i + 1 };
    const days = m[2] !== undefined ? Number(m[2]) : defaultDays;
    if (days === null || !Number.isInteger(days) || days < 1 || days > 30) return { ok: false, line: i + 1 };
    seen.set(m[1], days);
    if (seen.size > MAX_PINCODES) return { ok: false, line: i + 1 };
  }
  return { ok: true, rows: [...seen].map(([pincode, days]) => ({ pincode, days })) };
}

/* ---------- Signed links (HMAC-SHA256 with AUTH_ENCRYPTION_KEY, constant-time compare) ---------- */

function mac(key: Buffer, data: string, len: number): string {
  return createHmac("sha256", key).update(data).digest("base64url").slice(0, len);
}

function same(a: string, b: string): boolean {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

/** Counter pickup pass in the QR: "<code>.<sig>". Works only with a staff session (PRASAD-11b). */
export function pickupToken(key: Buffer, orderId: string, code: string): string {
  return `${code}.${mac(key, `pickup:v1:${orderId}:${code}`, 16)}`;
}

export function parsePickupToken(token: string): { code: string; sig: string } | null {
  const m = /^(PR-[A-HJ-NP-Z2-9]{8})\.([A-Za-z0-9_-]{16})$/.exec(token);
  return m ? { code: m[1], sig: m[2] } : null;
}

export function pickupTokenValid(key: Buffer, orderId: string, t: { code: string; sig: string }): boolean {
  return same(t.sig, mac(key, `pickup:v1:${orderId}:${t.code}`, 16));
}

/** Invoice link in messages: "<invoiceId>.<exp>.<sig>", valid 30 days. */
export function invoiceToken(key: Buffer, invoiceId: string, expiresAt: Date): string {
  const exp = Math.floor(expiresAt.getTime() / 1000);
  return `${invoiceId}.${exp}.${mac(key, `invoice:v1:${invoiceId}:${exp}`, 32)}`;
}

export function checkInvoiceToken(key: Buffer, token: string, now: Date): string | null {
  const m = /^([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\.(\d{10})\.([A-Za-z0-9_-]{32})$/.exec(token);
  if (!m) return null;
  const exp = Number(m[2]);
  if (exp * 1000 <= now.getTime()) return null;
  return same(m[3], mac(key, `invoice:v1:${m[1]}:${exp}`, 32)) ? m[1] : null;
}
