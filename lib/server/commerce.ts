import "server-only";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { legalDocs } from "@/content/legal";
import { getDb } from "@/lib/server/db";
import { razorpayGateway, razorpayKeys } from "@/lib/server/razorpay";
import { smsSender } from "@/lib/server/sms";
import { brand, commerceReady, remindersReady } from "@/lib/site";
import { loadKey } from "@/server/auth/crypto";
import { makeCatalog, type Catalog, type CatalogEntry } from "@/server/commerce/catalog";
import type { PaymentGateway } from "@/server/commerce/gateway";
import type { Db } from "@/server/db/client";
import type { OtpSender } from "@/server/devotee/otp";
import { daanCatalogEntry, type TrustSnapshot } from "@/server/daan/purposes";
import { sevaCatalogEntry } from "@/server/seva/catalog";
import { prasadCatalogEntry, type SupplierSnapshot } from "@/server/prasad/catalog";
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
    key = loadKey(process.env.AUTH_ENCRYPTION_KEY, process.env.AUTH_ENCRYPTION_KEY_PREVIOUS);
  } catch {
    return null;
  }
  return { db, key, gateway: razorpayGateway(keys), keyId: keys.keyId, webhookSecret: keys.webhookSecret, sms, catalog: liveCatalog(key) };
}

/** Donation pages and actions (Plan F): the commerce gate plus the donations switch. */
export async function daanContext(): Promise<CommerceContext> {
  const ctx = await commerceContext();
  if (!brand.features.donations) notFound();
  return ctx;
}

/** Aarti reminders (Plan H4): devotee accounts plus the reminders switch and a working channel. */
export async function remindersContext(): Promise<CommerceContext> {
  const ctx = await commerceContext();
  if (!remindersReady(process.env)) notFound();
  return ctx;
}

/** The trust's facts as printed on a receipt (PRD DAAN-12), fixed at payment time. */
export function trustSnapshot(): TrustSnapshot {
  const t = brand.trust;
  return {
    legalName: t.legalName.hi,
    registrationNo: t.registrationNo.hi,
    pan: t.pan.hi,
    address: brand.contact.address.isPlaceholder ? `${brand.contact.address.hi} · ${brand.contact.address.en}` : brand.contact.address.hi,
    templeHi: brand.name.hi,
    templeEn: brand.name.en,
    urn80G: t.has80G ? t.urn80G : null,
    urn80GDate: t.has80G ? t.urn80GDate : null,
  };
}

/** Prasad pages and actions (Plan G): the commerce gate plus the prasad switch. */
export async function prasadContext(): Promise<CommerceContext> {
  const ctx = await commerceContext();
  if (!brand.features.prasadShop) notFound();
  return ctx;
}

/** The seller's facts printed on the prasad sale document (PRD BASKET-03), fixed at payment. */
export function supplierSnapshot(): SupplierSnapshot | null {
  const g = brand.trust.gst;
  if (!g) return null;
  return {
    kind: g.mode,
    legalName: brand.trust.legalName.hi,
    address: brand.contact.address.isPlaceholder ? `${brand.contact.address.hi} · ${brand.contact.address.en}` : brand.contact.address.hi,
    gstin: g.gstin,
    state: g.state,
    fssai: brand.trust.fssai,
    templeHi: brand.name.hi,
    templeEn: brand.name.en,
  };
}

/** Seva booking pages and actions (Plan E): the commerce gate plus the seva switch. */
export async function sevaContext(): Promise<CommerceContext> {
  const ctx = await commerceContext();
  if (!brand.features.sevaBooking) notFound();
  return ctx;
}

/** Event sign-ups (Plan I batch 2): devotee sign-in (commerce) + FEATURE_EVENTS, else 404. */
export async function eventsContext(): Promise<CommerceContext> {
  const ctx = await commerceContext();
  if (!brand.features.events) notFound();
  return ctx;
}

/**
 * The catalogue entries of the money modules that are switched on: seva (Phase E), daan
 * (Phase F) and prasad (Phase G), each behind its own switch. A line of a switched-off module
 * can never be priced, quoted or paid.
 */
function liveCatalog(key: Buffer): Catalog {
  const entries: CatalogEntry[] = [];
  if (brand.features.sevaBooking) entries.push(sevaCatalogEntry);
  if (brand.features.donations) entries.push(daanCatalogEntry({ trust: trustSnapshot(), key }));
  const supplier = supplierSnapshot();
  if (brand.features.prasadShop && supplier) entries.push(prasadCatalogEntry({ supplier }));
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
