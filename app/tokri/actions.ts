"use server";

import { requestMeta } from "@/lib/server/staff";
import { clearDevoteeCookie, commerceContext, currentDevotee, noticeVersion, readDevoteeToken, setDevoteeCookie } from "@/lib/server/commerce";
import { hit } from "@/server/auth/throttle";
import { ensureGatewayOrder, quoteBasket, SoldOutError, startCheckout } from "@/server/commerce/checkout";
import { setOptionalConsent } from "@/server/devotee/consent";
import { requestOtp, verifyOtp } from "@/server/devotee/otp";
import { maskPhone } from "@/server/devotee/phone";
import { endDevoteeSession } from "@/server/devotee/sessions";
import { InputError } from "@/server/services/operations";
import { MoneyError } from "@/lib/money";

/**
 * Basket + checkout server actions (Plan D). Each one re-checks the commerce gate (404 when
 * switched off), takes the devotee from the session cookie (never from the client), validates on
 * the server and is rate-limited. Next.js rejects cross-origin action calls (Origin check).
 * Errors come back as codes the client maps to bilingual text; no internal detail leaks.
 */
export type ErrorCode = "invalid_phone" | "throttled" | "send_failed" | "invalid" | "sold_out" | "unavailable" | "address" | "pincode" | "email" | "expired" | "signin" | "generic";
export type Fail = { ok: false; error: ErrorCode; retryAfter?: number; position?: number };

export type QuoteLine = { titleHi: string; titleEn: string; unitPaise: number; qty: number; amountPaise: number; kind: "seva" | "prasad" | "daan" };
/** `lines` match the basket one to one; `fees` are lines the server adds (the prasad delivery charge). */
export type QuoteResult = { ok: true; lines: QuoteLine[]; fees: QuoteLine[]; totalPaise: number; needsAddress: boolean } | (Fail & { position?: number });

function mapError(e: unknown): Fail {
  if (e instanceof SoldOutError) return { ok: false, error: "sold_out", position: e.position };
  if (e instanceof InputError) {
    if (e.field === "address.pincode" && e.message === "not served") return { ok: false, error: "pincode" };
    if (e.field === "address" || e.field.startsWith("address.")) return { ok: false, error: "address" };
    if (e.field === "email") return { ok: false, error: "email" };
    if (e.field === "checkout" && e.message === "expired") return { ok: false, error: "expired" };
    const m = /^lines\.(\d+)/.exec(e.field);
    return { ok: false, error: "unavailable", position: m ? Number(m[1]) : undefined };
  }
  if (e instanceof MoneyError) return { ok: false, error: "unavailable" };
  console.error("checkout action failed", e instanceof Error ? e.name : "error");
  return { ok: false, error: "generic" };
}

async function throttle(key: string, limit: number, windowSec: number): Promise<Fail | null> {
  const ctx = await commerceContext();
  const r = await hit(ctx.db, key, limit, windowSec, new Date());
  return r.allowed ? null : { ok: false, error: "throttled", retryAfter: r.retryAfter };
}

/** Prices the basket on the server (the basket page shows only these numbers). */
export async function quoteAction(lines: unknown): Promise<QuoteResult> {
  const ctx = await commerceContext();
  const meta = await requestMeta();
  const limited = await throttle(`quote:ip:${meta.ipMasked ?? "none"}`, 120, 15 * 60);
  if (limited) return limited;
  try {
    const q = await quoteBasket(ctx.db, ctx.catalog, { lines }, meta.now);
    const view = (l: (typeof q.lines)[number]): QuoteLine => ({ titleHi: l.titleHi, titleEn: l.titleEn, unitPaise: l.unitPaise, qty: l.qty, amountPaise: l.unitPaise * l.qty, kind: l.kind });
    return { ok: true, totalPaise: q.totalPaise, needsAddress: q.needsAddress, lines: q.lines.slice(0, q.clientCount).map(view), fees: q.lines.slice(q.clientCount).map(view) };
  } catch (e) {
    return mapError(e);
  }
}

export async function requestOtpAction(phone: string): Promise<{ ok: true; masked: string; resendAfter: number } | Fail> {
  const ctx = await commerceContext();
  const meta = await requestMeta();
  const r = await requestOtp(ctx.db, { phone }, ctx.sms, ctx.key, meta);
  if (!r.ok) return { ok: false, error: r.reason, retryAfter: r.retryAfter };
  return { ok: true, masked: maskPhone(r.phone), resendAfter: r.resendAfter };
}

export async function verifyOtpAction(phone: string, code: string): Promise<{ ok: true; masked: string } | Fail> {
  const ctx = await commerceContext();
  const meta = await requestMeta();
  const r = await verifyOtp(ctx.db, { phone, code }, ctx.key, { ...meta, noticeVersion: noticeVersion() });
  if (!r.ok) return { ok: false, error: r.reason, retryAfter: r.retryAfter };
  await setDevoteeCookie(r.token);
  return { ok: true, masked: maskPhone(r.devotee.phone) };
}

export type StartResult = { ok: true; checkoutId: string; orderId: string; keyId: string; amountPaise: number; phone: string; email: string | null } | Fail;

/** Server-priced snapshot + capacity holds, then the Razorpay order. Same idempotency key → same checkout. */
export async function startCheckoutAction(input: unknown): Promise<StartResult> {
  const ctx = await commerceContext();
  const devotee = await currentDevotee(ctx);
  if (!devotee) return { ok: false, error: "signin" };
  const limited = await throttle(`checkout:devotee:${devotee.id}`, 20, 15 * 60);
  if (limited) return limited;
  const meta = await requestMeta();
  try {
    const checkout = await startCheckout(ctx.db, ctx.catalog, devotee.id, input, { ...meta, noticeVersion: noticeVersion() });
    const order = await ensureGatewayOrder(ctx.db, ctx.gateway, devotee.id, checkout.id, meta.now);
    return { ok: true, checkoutId: checkout.id, orderId: order.orderId, keyId: ctx.keyId, amountPaise: order.amountPaise, phone: devotee.phone, email: checkout.email };
  } catch (e) {
    return mapError(e);
  }
}

export async function setWhatsappConsentAction(on: boolean): Promise<{ ok: true } | Fail> {
  const ctx = await commerceContext();
  const devotee = await currentDevotee(ctx);
  if (!devotee) return { ok: false, error: "signin" };
  const limited = await throttle(`consent:devotee:${devotee.id}`, 30, 15 * 60);
  if (limited) return limited;
  await setOptionalConsent(ctx.db, devotee.id, "whatsapp_updates", on === true, { ...(await requestMeta()), noticeVersion: noticeVersion() });
  return { ok: true };
}

export async function signOutDevoteeAction(): Promise<{ ok: true }> {
  const ctx = await commerceContext();
  await endDevoteeSession(ctx.db, await readDevoteeToken());
  await clearDevoteeCookie();
  return { ok: true };
}
