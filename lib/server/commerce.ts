import "server-only";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { legalDocs } from "@/content/legal";
import { getDb } from "@/lib/server/db";
import { razorpayGateway, razorpayKeys } from "@/lib/server/razorpay";
import { smsSender } from "@/lib/server/sms";
import { commerceReady } from "@/lib/site";
import { loadKey } from "@/server/auth/crypto";
import { makeCatalog, type Catalog, type CatalogEntry } from "@/server/commerce/catalog";
import type { PaymentGateway } from "@/server/commerce/gateway";
import type { Db } from "@/server/db/client";
import type { OtpSender } from "@/server/devotee/otp";
import { DEVOTEE_MAX_MS, readDevoteeSession, type Devotee } from "@/server/devotee/sessions";

/**
 * Basket, checkout and devotee sign-in gate (Plan D). Every page, action and route handler of
 * the money flow goes through `commerceContext()`. Fail closed: no money module switched on
 * (official mode + flag + trust name), no database, no AUTH_ENCRYPTION_KEY, no Razorpay keys or
 * no SMS sender → 404, whatever the UI shows.
 */
export type CommerceContext = { db: Db; key: Buffer; gateway: PaymentGateway; keyId: string; webhookSecret: string; sms: OtpSender; catalog: Catalog };

export async function commerceContext(): Promise<CommerceContext> {
  await connection();
  const ctx = await tryCommerceContext();
  if (!ctx) notFound();
  return ctx;
}

export async function tryCommerceContext(): Promise<CommerceContext | null> {
  if (!commerceReady(process.env)) return null;
  const db = await getDb();
  const keys = razorpayKeys();
  const sms = smsSender();
  if (!db || !keys || !sms) return null;
  let key: Buffer;
  try {
    key = loadKey(process.env.AUTH_ENCRYPTION_KEY);
  } catch {
    return null;
  }
  return { db, key, gateway: razorpayGateway(keys), keyId: keys.keyId, webhookSecret: keys.webhookSecret, sms, catalog: liveCatalog() };
}

/**
 * The catalogue entries of the money modules that are switched on. Phase D ships none: seva
 * (Phase E), daan (Phase F) and prasad (Phase G) each add their entry here behind their own
 * switch, so a line of a switched-off module can never be priced or paid.
 */
function liveCatalog(): Catalog {
  const entries: CatalogEntry[] = [];
  return makeCatalog(entries);
}

/** "terms@1.1;privacy@1.2;refund@1.1": the notice versions a consent row refers to. */
export function noticeVersion(): string {
  const v = (slug: string) => legalDocs.find((d) => d.slug === slug)?.version ?? "?";
  return `terms@${v("terms")};privacy@${v("privacy")};refund@${v("refund")}`;
}

const secure = process.env.NODE_ENV === "production";
/** Strictly necessary (Cookie Policy). Lax so the return from a bank's 3-D Secure page keeps the session. */
export const DEVOTEE_COOKIE = secure ? "__Host-rd_devotee" : "rd_devotee";

export async function readDevoteeToken(): Promise<string | undefined> {
  return (await cookies()).get(DEVOTEE_COOKIE)?.value;
}

export async function setDevoteeCookie(token: string): Promise<void> {
  (await cookies()).set(DEVOTEE_COOKIE, token, { httpOnly: true, secure, sameSite: "lax", path: "/", maxAge: Math.floor(DEVOTEE_MAX_MS / 1000) });
}

export async function clearDevoteeCookie(): Promise<void> {
  (await cookies()).delete(DEVOTEE_COOKIE);
}

/** The signed-in devotee, or null (pages then show the phone step). */
export async function currentDevotee(ctx: CommerceContext): Promise<Devotee | null> {
  const s = await readDevoteeSession(ctx.db, await readDevoteeToken(), new Date());
  return s?.devotee ?? null;
}
