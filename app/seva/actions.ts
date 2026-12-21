"use server";

import { currentDevotee, sevaContext } from "@/lib/server/commerce";
import { requestMeta } from "@/lib/server/staff";
import { hit } from "@/server/auth/throttle";
import { cancelOwnBooking, rescheduleOwnBooking } from "@/server/seva/bookings";
import { sevaAvailability, type DayAvailability } from "@/server/seva/catalog";
import { issueProofLink } from "@/server/seva/proofs";
import { InputError } from "@/server/services/operations";

/**
 * Seva booking actions (Plan E2/E4/E5). Each re-checks the seva gate (404 when switched off),
 * takes the devotee from the session cookie (never from the client) and is rate-limited.
 * Booking ids from the client are only ever looked up together with that devotee's id.
 */
export type SevaFail = { ok: false; error: "throttled" | "signin" | "unavailable" | "full" | "cutoff" | "once" | "generic"; retryAfter?: number };

async function limited(key: string, limit: number, windowSec: number): Promise<SevaFail | null> {
  const ctx = await sevaContext();
  const r = await hit(ctx.db, key, limit, windowSec, new Date());
  return r.allowed ? null : { ok: false, error: "throttled", retryAfter: r.retryAfter };
}

function fail(e: unknown): SevaFail {
  if (e instanceof InputError) {
    if (e.message === "full") return { ok: false, error: "full" };
    if (/cut-off|contact the temple office|not open/.test(e.message)) return { ok: false, error: /once/.test(e.message) ? "once" : "cutoff" };
    return { ok: false, error: "unavailable" };
  }
  console.error("seva action failed", e instanceof Error ? e.name : "error");
  return { ok: false, error: "generic" };
}

/** Live bookable days with places left (never cached: capacity changes every minute). */
export async function sevaDaysAction(sevaId: string): Promise<{ ok: true; days: DayAvailability[] } | SevaFail> {
  const ctx = await sevaContext();
  const meta = await requestMeta();
  const stop = await limited(`seva-days:ip:${meta.ipMasked ?? "none"}`, 120, 15 * 60);
  if (stop) return stop;
  const days = await sevaAvailability(ctx.db, String(sevaId), meta.now);
  return days ? { ok: true, days } : { ok: false, error: "unavailable" };
}

export async function cancelBookingAction(bookingId: string): Promise<{ ok: true; refundPaise: number } | SevaFail> {
  const ctx = await sevaContext();
  const d = await currentDevotee(ctx);
  if (!d) return { ok: false, error: "signin" };
  const stop = await limited(`seva-change:dev:${d.id}`, 10, 60 * 60);
  if (stop) return stop;
  try {
    const r = await cancelOwnBooking(ctx.db, d.id, bookingId, new Date());
    return { ok: true, refundPaise: r.refundPaise };
  } catch (e) {
    return fail(e);
  }
}

export async function rescheduleBookingAction(bookingId: string, day: string): Promise<{ ok: true; date: string } | SevaFail> {
  const ctx = await sevaContext();
  const d = await currentDevotee(ctx);
  if (!d) return { ok: false, error: "signin" };
  const stop = await limited(`seva-change:dev:${d.id}`, 10, 60 * 60);
  if (stop) return stop;
  try {
    return { ok: true, ...(await rescheduleOwnBooking(ctx.db, d.id, bookingId, day, new Date())) };
  } catch (e) {
    return fail(e);
  }
}

/** A fresh 7-day proof link for the devotee's own booking (until 90 days after the proof). */
export async function proofLinkAction(bookingId: string): Promise<{ ok: true; href: string } | SevaFail> {
  const ctx = await sevaContext();
  const d = await currentDevotee(ctx);
  if (!d) return { ok: false, error: "signin" };
  const stop = await limited(`seva-proof:dev:${d.id}`, 30, 60 * 60);
  if (stop) return stop;
  const link = await issueProofLink(ctx.db, ctx.key, d.id, String(bookingId), new Date());
  return link ? { ok: true, href: `/seva/praman/${link.token}` } : { ok: false, error: "unavailable" };
}
