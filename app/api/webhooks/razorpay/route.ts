import { headers } from "next/headers";
import { tryCommerceContext } from "@/lib/server/commerce";
import { parseRazorpayEvent, validSignature } from "@/lib/server/razorpay";
import { maskIp } from "@/server/auth/crypto";
import { hit } from "@/server/auth/throttle";
import { handleGatewayEvent } from "@/server/commerce/payments";

/**
 * Razorpay webhook (Plan D5): the source of truth for "paid". Order of checks: switched on →
 * size cap → constant-time signature → event id → one DB transaction (server/commerce/payments.ts).
 * Bad signatures are throttled per IP; a processing error returns 500 so Razorpay retries, and
 * the event id makes every retry safe. Nothing here calls the gateway or sends a message.
 */
const MAX_BODY = 256 * 1024;

export async function POST(request: Request): Promise<Response> {
  const ctx = await tryCommerceContext();
  if (!ctx) return new Response(null, { status: 404 });

  const length = Number(request.headers.get("content-length") ?? "0");
  if (length > MAX_BODY) return new Response(null, { status: 413 });
  const raw = await request.text();
  if (raw.length > MAX_BODY) return new Response(null, { status: 413 });

  if (!validSignature(raw, request.headers.get("x-razorpay-signature"), ctx.webhookSecret)) {
    const h = await headers();
    const ip = maskIp(h.get("x-real-ip") ?? h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null) ?? "none";
    const limit = await hit(ctx.db, `webhook:badsig:${ip}`, 30, 15 * 60, new Date());
    return new Response(null, { status: limit.allowed ? 401 : 429 });
  }
  const eventId = request.headers.get("x-razorpay-event-id") ?? "";
  if (!/^[A-Za-z0-9_-]{6,64}$/.test(eventId)) return new Response(null, { status: 400 });

  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return new Response(null, { status: 400 });
  }
  try {
    const result = await handleGatewayEvent(ctx.db, parseRazorpayEvent(eventId, body), new Date());
    return Response.json({ ok: true, result });
  } catch (e) {
    console.error("razorpay webhook failed", e instanceof Error ? e.name : "error");
    return new Response(null, { status: 500 });
  }
}
