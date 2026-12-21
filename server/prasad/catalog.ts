/**
 * Prasad products, delivery settings and pincodes (Plan G1/G2, PRD PRASAD-10/11). Staff create
 * every product, price, food fact, fee and pincode in /admin/prasad (role prasad_manager or
 * admin); nothing is typed into the code, so the shop starts empty. Each change: permission →
 * allow-list validation → write + audit in one transaction.
 *
 * The catalogue entry at the end is the ONLY place a prasad line's price comes from (Plan D4):
 * it re-reads the product, re-checks the mode, the per-order limit and a gift pincode, and adds
 * the delivery fee as a server-made line. Stock is held by the checkout, atomically.
 */
import { randomUUID } from "node:crypto";
import { and, asc, count, eq, inArray, isNull, sql } from "drizzle-orm";
import { z } from "zod";
import { parseRupees } from "../../lib/money.ts";
import { recordAudit, type Actor, type Tx } from "../audit.ts";
import { assertCan } from "../authz.ts";
import type { Address, CatalogEntry, LineInput, PricedLine } from "../commerce/catalog.ts";
import { availableUnits, ensurePool, setAvailableUnits } from "../commerce/capacity.ts";
import type { Db } from "../db/client.ts";
import { capacityPools, prasadPincodes, prasadProducts, prasadSettings } from "../db/schema.ts";
import { normalisePhone } from "../devotee/phone.ts";
import { InputError } from "../services/operations.ts";
import { DELIVERY_REF, deliveryFee, GIFT_MESSAGE_MAX, GST_RATES, HSN_RE, parsePincodeList, PINCODE_RE } from "./rules.ts";

export const prasadTag = "prasad";
type Meta = { ipMasked: string | null; now: Date };
type Q = Db | Tx;
export type ProductRow = typeof prasadProducts.$inferSelect;
export type SettingsRow = typeof prasadSettings.$inferSelect;

const uuidRe = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
/** No control or bidi-override characters in anything shown to devotees or printed. */
const plain = /^[^\p{Cc}\p{Cf}]*$/u;

function text(value: unknown, field: string, max: number, min = 1): string {
  const v = typeof value === "string" ? value.trim().replace(/[ \t]+/g, " ") : "";
  if (v.length < min) throw new InputError(field, "required");
  if (v.length > max) throw new InputError(field, `at most ${max} characters`);
  if (!plain.test(v.replace(/\r?\n/g, " "))) throw new InputError(field, "invalid characters");
  return v;
}

const optText = (value: unknown, field: string, max: number) => (typeof value === "string" && value.trim() ? text(value, field, max) : null);

function int(value: unknown, field: string, min: number, max: number): number {
  const n = typeof value === "number" ? value : typeof value === "string" && /^-?\d{1,7}$/.test(value.trim()) ? Number(value) : NaN;
  if (!Number.isInteger(n) || n < min || n > max) throw new InputError(field, `whole number ${min}–${max}`);
  return n;
}

const optInt = (value: unknown, field: string, min: number, max: number) => (value === null || value === undefined || (typeof value === "string" && !value.trim()) ? null : int(value, field, min, max));

function bool(value: unknown): boolean {
  return value === true || value === "on" || value === "true" || value === "1";
}

function money(value: unknown, field: string, min: number, max: number): number {
  const p = typeof value === "string" ? parseRupees(value.trim()) : null;
  if (p === null || p < min || p > max) throw new InputError(field, `amount ₹${min / 100}–₹${max / 100}`);
  return p;
}

function gstRate(value: unknown, field: string): number | null {
  const n = optInt(value, field, 0, 28);
  if (n !== null && !(GST_RATES as readonly number[]).includes(n)) throw new InputError(field, "0, 5, 12, 18 or 28");
  return n;
}

function id(value: unknown, field = "id"): string {
  if (typeof value !== "string" || !uuidRe.test(value)) throw new InputError(field, "invalid");
  return value;
}

/* ---------- Products ---------- */

function parseProduct(input: Record<string, unknown>) {
  const slug = typeof input.slug === "string" ? input.slug.trim().toLowerCase() : "";
  if (!/^[a-z0-9][a-z0-9-]{1,58}[a-z0-9]$/.test(slug)) throw new InputError("slug", "a-z, 0-9 and - only (3–60)");
  const isFood = bool(input.isFood);
  const values = {
    slug,
    titleHi: text(input.titleHi, "titleHi", 60),
    titleEn: text(input.titleEn, "titleEn", 60),
    summaryHi: text(input.summaryHi, "summaryHi", 300),
    summaryEn: text(input.summaryEn, "summaryEn", 300),
    isFood,
    weightGrams: isFood ? int(input.weightGrams, "weightGrams", 1, 100000) : optInt(input.weightGrams, "weightGrams", 1, 100000),
    ingredientsHi: isFood ? text(input.ingredientsHi, "ingredientsHi", 300) : optText(input.ingredientsHi, "ingredientsHi", 300),
    ingredientsEn: isFood ? text(input.ingredientsEn, "ingredientsEn", 300) : optText(input.ingredientsEn, "ingredientsEn", 300),
    shelfLifeDays: isFood ? int(input.shelfLifeDays, "shelfLifeDays", 1, 3650) : optInt(input.shelfLifeDays, "shelfLifeDays", 1, 3650),
    sanctumNoteHi: optText(input.sanctumNoteHi, "sanctumNoteHi", 120),
    sanctumNoteEn: optText(input.sanctumNoteEn, "sanctumNoteEn", 120),
    pricePaise: money(input.price, "price", 100, 1_00_000 * 100),
    hsn: typeof input.hsn === "string" && input.hsn.trim() ? input.hsn.trim() : null,
    gstRatePercent: gstRate(input.gstRatePercent, "gstRatePercent"),
    maxPerOrder: int(input.maxPerOrder, "maxPerOrder", 1, 20),
    delivery: bool(input.delivery),
    pickup: bool(input.pickup),
    position: optInt(input.position, "position", 0, 99) ?? 0,
  };
  if (values.hsn !== null && !HSN_RE.test(values.hsn)) throw new InputError("hsn", "4–8 digits");
  if ((values.sanctumNoteHi === null) !== (values.sanctumNoteEn === null)) throw new InputError("sanctumNoteEn", "both languages or neither");
  if (!values.delivery && !values.pickup) throw new InputError("delivery", "choose delivery, pickup or both");
  return values;
}

function slugTaken(e: unknown): boolean {
  return e instanceof Error && /prasad_products_slug_uq|duplicate key/.test(`${e.message} ${(e as { cause?: Error }).cause?.message ?? ""}`);
}

export const poolKeyFor = (productId: string) => `prasad:${productId}`;

/** A new product starts unpublished with no stock. */
export async function createProduct(db: Db, actor: Actor, input: Record<string, unknown>, meta: Meta) {
  assertCan(actor.role, "prasad.manage");
  const values = parseProduct(input);
  try {
    const row = await db.transaction(async (tx) => {
      const productId = randomUUID();
      const poolId = await ensurePool(tx, poolKeyFor(productId), 0);
      const [p] = await tx.insert(prasadProducts).values({ ...values, id: productId, poolId, published: false, createdBy: actor.id, createdAt: meta.now, updatedAt: meta.now }).returning();
      await recordAudit(tx, { actor, action: "prasad.product.created", entity: "prasad_product", entityId: p.id, after: p, ipMasked: meta.ipMasked });
      return p;
    });
    return { row, tags: [prasadTag] };
  } catch (e) {
    if (slugTaken(e)) throw new InputError("slug", "already used");
    throw e;
  }
}

export async function updateProduct(db: Db, actor: Actor, productId: unknown, input: Record<string, unknown>, meta: Meta) {
  assertCan(actor.role, "prasad.manage");
  const pid = id(productId);
  const values = parseProduct(input);
  try {
    await db.transaction(async (tx) => {
      const [before] = await tx.select().from(prasadProducts).where(and(eq(prasadProducts.id, pid), isNull(prasadProducts.archivedAt))).for("update").limit(1);
      if (!before) throw new InputError("id", "not found");
      const [after] = await tx.update(prasadProducts).set({ ...values, updatedAt: meta.now }).where(eq(prasadProducts.id, pid)).returning();
      await recordAudit(tx, { actor, action: "prasad.product.updated", entity: "prasad_product", entityId: pid, before, after, ipMasked: meta.ipMasked });
    });
  } catch (e) {
    if (slugTaken(e)) throw new InputError("slug", "already used");
    throw e;
  }
  return { tags: [prasadTag] };
}

/** Publishing needs a delivery or pickup mode that is actually live, and (tax invoice) HSN + rate. */
export async function setProductPublished(db: Db, actor: Actor, productId: unknown, published: boolean, opts: { taxInvoice: boolean }, meta: Meta) {
  assertCan(actor.role, "prasad.manage");
  const pid = id(productId);
  await db.transaction(async (tx) => {
    const [p] = await tx.select().from(prasadProducts).where(and(eq(prasadProducts.id, pid), isNull(prasadProducts.archivedAt))).for("update").limit(1);
    if (!p) throw new InputError("id", "not found");
    if (published) {
      if (opts.taxInvoice && (p.hsn === null || p.gstRatePercent === null)) throw new InputError("hsn", "a tax invoice needs the HSN code and GST rate");
      const modes = await liveModes(tx);
      if (!((p.delivery && modes.delivery) || (p.pickup && modes.pickup))) throw new InputError("published", "switch on delivery or pickup in the settings first");
    }
    await tx.update(prasadProducts).set({ published, updatedAt: meta.now }).where(eq(prasadProducts.id, pid));
    await recordAudit(tx, { actor, action: published ? "prasad.product.published" : "prasad.product.unpublished", entity: "prasad_product", entityId: pid, ipMasked: meta.ipMasked });
  });
  return { tags: [prasadTag] };
}

export async function archiveProduct(db: Db, actor: Actor, productId: unknown, meta: Meta) {
  assertCan(actor.role, "prasad.manage");
  const pid = id(productId);
  await db.transaction(async (tx) => {
    const r = await tx.update(prasadProducts).set({ archivedAt: meta.now, published: false, updatedAt: meta.now }).where(and(eq(prasadProducts.id, pid), isNull(prasadProducts.archivedAt))).returning({ id: prasadProducts.id });
    if (r.length !== 1) throw new InputError("id", "not found");
    await recordAudit(tx, { actor, action: "prasad.product.archived", entity: "prasad_product", entityId: pid, ipMasked: meta.ipMasked });
  });
  return { tags: [prasadTag] };
}

/** "On the shelf now": units held by open checkouts and units sold stay counted. */
export async function setStock(db: Db, actor: Actor, productId: unknown, available: unknown, meta: Meta) {
  assertCan(actor.role, "prasad.manage");
  const pid = id(productId);
  const n = int(available, "available", 0, 100000);
  await db.transaction(async (tx) => {
    const [p] = await tx.select({ poolId: prasadProducts.poolId }).from(prasadProducts).where(and(eq(prasadProducts.id, pid), isNull(prasadProducts.archivedAt))).limit(1);
    if (!p) throw new InputError("id", "not found");
    const before = await availableUnits(tx, p.poolId);
    await setAvailableUnits(tx, p.poolId, n);
    await recordAudit(tx, { actor, action: "prasad.stock.set", entity: "prasad_product", entityId: pid, before: { available: before }, after: { available: n }, ipMasked: meta.ipMasked });
  });
  return { tags: [prasadTag] };
}

export async function listProductsForStaff(db: Db) {
  return db
    .select({ p: prasadProducts, capacity: capacityPools.capacity, held: capacityPools.held, booked: capacityPools.booked })
    .from(prasadProducts)
    .innerJoin(capacityPools, eq(capacityPools.id, prasadProducts.poolId))
    .where(isNull(prasadProducts.archivedAt))
    .orderBy(asc(prasadProducts.position), asc(prasadProducts.titleHi));
}

export async function getProductForStaff(db: Db, productId: string) {
  if (!uuidRe.test(productId)) return null;
  const [row] = await db
    .select({ p: prasadProducts, capacity: capacityPools.capacity, held: capacityPools.held, booked: capacityPools.booked })
    .from(prasadProducts)
    .innerJoin(capacityPools, eq(capacityPools.id, prasadProducts.poolId))
    .where(and(eq(prasadProducts.id, productId), isNull(prasadProducts.archivedAt)))
    .limit(1);
  return row ?? null;
}

/* ---------- Settings and pincodes ---------- */

export async function getSettings(q: Q): Promise<SettingsRow | null> {
  const [row] = await q.select().from(prasadSettings).where(eq(prasadSettings.id, 1)).limit(1);
  return row ?? null;
}

/** Which modes devotees can choose now: delivery needs a fee and at least one pincode. */
export async function liveModes(q: Q): Promise<{ delivery: boolean; pickup: boolean; settings: SettingsRow | null }> {
  const settings = await getSettings(q);
  const [{ n }] = await q.select({ n: count() }).from(prasadPincodes);
  return {
    delivery: !!settings?.deliveryOn && settings.deliveryFeePaise !== null && Number(n) > 0,
    pickup: !!settings?.pickupOn && !!settings.pickupWhereHi && !!settings.pickupWhereEn,
    settings,
  };
}

export async function saveSettings(db: Db, actor: Actor, input: Record<string, unknown>, opts: { taxInvoice: boolean }, meta: Meta) {
  assertCan(actor.role, "prasad.manage");
  const deliveryOn = bool(input.deliveryOn);
  const pickupOn = bool(input.pickupOn);
  const fee = typeof input.deliveryFee === "string" && input.deliveryFee.trim() ? (input.deliveryFee.trim() === "0" ? 0 : money(input.deliveryFee, "deliveryFee", 100, 10_000 * 100)) : null;
  const values = {
    deliveryOn,
    deliveryFeePaise: fee,
    freeAbovePaise: typeof input.freeAbove === "string" && input.freeAbove.trim() ? money(input.freeAbove, "freeAbove", 100, 1_00_000 * 100) : null,
    feeHsn: typeof input.feeHsn === "string" && input.feeHsn.trim() ? input.feeHsn.trim() : null,
    feeGstRatePercent: gstRate(input.feeGstRatePercent, "feeGstRatePercent"),
    pickupOn,
    pickupWhereHi: optText(input.pickupWhereHi, "pickupWhereHi", 160),
    pickupWhereEn: optText(input.pickupWhereEn, "pickupWhereEn", 160),
  };
  if (values.feeHsn !== null && !HSN_RE.test(values.feeHsn)) throw new InputError("feeHsn", "4–8 digits");
  if (deliveryOn && fee === null) throw new InputError("deliveryFee", "required to switch delivery on (0 = free)");
  if (deliveryOn && fee! > 0 && opts.taxInvoice && (values.feeHsn === null || values.feeGstRatePercent === null)) throw new InputError("feeHsn", "a tax invoice needs the delivery fee's SAC/HSN code and GST rate");
  if (pickupOn && (!values.pickupWhereHi || !values.pickupWhereEn)) throw new InputError("pickupWhereHi", "say where devotees collect it (both languages)");
  await db.transaction(async (tx) => {
    const before = await getSettings(tx);
    const row = { ...values, updatedBy: actor.id, updatedAt: meta.now };
    await tx.insert(prasadSettings).values({ id: 1, ...row }).onConflictDoUpdate({ target: prasadSettings.id, set: row });
    await recordAudit(tx, { actor, action: "prasad.settings.saved", entity: "prasad_settings", entityId: null, before, after: values, ipMasked: meta.ipMasked });
  });
  return { tags: [prasadTag] };
}

/**
 * Replaces the pincode list (staff upload, PRASAD-11a): all or nothing, in one transaction. Open
 * checkouts are not affected; a new checkout to a removed pincode is refused.
 */
export async function replacePincodes(db: Db, actor: Actor, list: unknown, defaultDays: unknown, meta: Meta) {
  assertCan(actor.role, "prasad.manage");
  if (typeof list !== "string" || list.length > 600_000) throw new InputError("pincodes", "upload a CSV under 600 KB");
  const dd = typeof defaultDays === "string" && defaultDays.trim() ? int(defaultDays, "defaultDays", 1, 30) : null;
  const parsed = parsePincodeList(list, dd);
  if (!parsed.ok) throw new InputError("pincodes", `line ${parsed.line} is not "pincode,days" (days 1–30)`);
  if (parsed.rows.length === 0) throw new InputError("pincodes", "the list is empty");
  await db.transaction(async (tx) => {
    const [{ n: before }] = await tx.select({ n: count() }).from(prasadPincodes);
    await tx.delete(prasadPincodes).where(sql`true`);
    for (let i = 0; i < parsed.rows.length; i += 1000) await tx.insert(prasadPincodes).values(parsed.rows.slice(i, i + 1000).map((r) => ({ ...r, createdAt: meta.now })));
    await recordAudit(tx, { actor, action: "prasad.pincodes.replaced", entity: "prasad_pincodes", entityId: null, before: { count: Number(before) }, after: { count: parsed.rows.length }, ipMasked: meta.ipMasked });
  });
  return { count: parsed.rows.length, tags: [prasadTag] };
}

export async function pincodeCount(db: Db): Promise<number> {
  const [{ n }] = await db.select({ n: count() }).from(prasadPincodes);
  return Number(n);
}

/** Delivery days to a pincode, or null when it isn't served. */
export async function serviceDays(q: Q, pincode: unknown): Promise<number | null> {
  if (typeof pincode !== "string" || !PINCODE_RE.test(pincode.trim())) return null;
  const [row] = await q.select({ days: prasadPincodes.days }).from(prasadPincodes).where(eq(prasadPincodes.pincode, pincode.trim())).limit(1);
  return row?.days ?? null;
}

/* ---------- Public reads (cached by lib/data/public.ts) ---------- */

export async function listPublicProducts(db: Db) {
  const modes = await liveModes(db);
  if (!modes.delivery && !modes.pickup) return { products: [], modes: { delivery: false, pickup: false }, settings: null };
  const rows = await db
    .select()
    .from(prasadProducts)
    .where(and(eq(prasadProducts.published, true), isNull(prasadProducts.archivedAt)))
    .orderBy(asc(prasadProducts.position), asc(prasadProducts.titleHi));
  return { products: rows.filter((p) => (p.delivery && modes.delivery) || (p.pickup && modes.pickup)), modes: { delivery: modes.delivery, pickup: modes.pickup }, settings: modes.settings };
}

/** Live stock for product pages (never cached). */
export async function stockFor(db: Db, productIds: readonly string[]): Promise<Record<string, number>> {
  const ids = productIds.filter((x) => uuidRe.test(x));
  if (!ids.length) return {};
  const rows = await db
    .select({ id: prasadProducts.id, left: sql<number>`${capacityPools.capacity} - ${capacityPools.held} - ${capacityPools.booked}` })
    .from(prasadProducts)
    .innerJoin(capacityPools, eq(capacityPools.id, prasadProducts.poolId))
    .where(inArray(prasadProducts.id, ids));
  return Object.fromEntries(rows.map((r) => [r.id, Math.max(0, Number(r.left))]));
}

/* ---------- Line details + the catalogue entry ---------- */

const nameRe = /^[\p{L}\p{M} .'-]+$/u;
const giftSchema = z
  .object({
    name: z.string().trim().min(2).max(80).regex(nameRe),
    phone: z.string().trim().max(20),
    line1: z.string().trim().min(3).max(120).regex(plain),
    line2: z.string().trim().max(120).regex(plain).optional().nullable(),
    city: z.string().trim().min(2).max(60).regex(plain),
    state: z.string().trim().min(2).max(60).regex(plain),
    pincode: z.string().trim().regex(PINCODE_RE),
    message: z.string().trim().max(GIFT_MESSAGE_MAX).regex(plain).optional().nullable(),
  })
  .strict();

export const prasadDetailsSchema = z
  .object({
    mode: z.enum(["delivery", "pickup"]),
    gift: giftSchema.optional().nullable(),
  })
  .strict();

export type GiftDetails = z.infer<typeof giftSchema> & { phone: string };
export type PrasadDetails = { mode: "delivery" | "pickup"; gift: GiftDetails | null };

export function parsePrasadDetails(details: unknown): PrasadDetails {
  const r = prasadDetailsSchema.safeParse(details ?? {});
  if (!r.success) throw new InputError(`details.${r.error.issues[0]?.path.join(".") ?? ""}`, "invalid");
  const gift = r.data.gift ?? null;
  if (gift && r.data.mode !== "delivery") throw new InputError("details.gift", "a gift is delivered");
  if (!gift) return { mode: r.data.mode, gift: null };
  const phone = normalisePhone(gift.phone);
  if (!phone) throw new InputError("details.gift.phone", "invalid");
  return { mode: r.data.mode, gift: { ...gift, line2: gift.line2 || null, message: gift.message || null, phone } };
}

const destinationKey = (a: { line1: string; line2?: string | null; pincode: string; name: string }) => [a.name, a.line1, a.line2 ?? "", a.pincode].map((x) => x.trim().toLowerCase().replace(/\s+/g, " ")).join("|");

/** The seller's facts printed on the sale document, fixed at payment (from lib/site.ts). */
export type SupplierSnapshot = {
  kind: "bill_of_supply" | "tax_invoice";
  legalName: string;
  address: string;
  gstin: string | null;
  state: string | null;
  fssai: string | null;
  templeHi: string;
  templeEn: string;
};

export function prasadCatalogEntry(opts: { supplier: SupplierSnapshot }): CatalogEntry {
  return {
  kind: "prasad",
  async price(db: Db | Tx, line: LineInput): Promise<PricedLine> {
    if (typeof line.ref !== "string" || !uuidRe.test(line.ref)) throw new InputError("ref", "unavailable");
    const [p] = await db.select().from(prasadProducts).where(and(eq(prasadProducts.id, line.ref), eq(prasadProducts.published, true), isNull(prasadProducts.archivedAt))).limit(1);
    if (!p) throw new InputError("ref", "unavailable");
    if (!Number.isInteger(line.qty) || line.qty < 1 || line.qty > p.maxPerOrder) throw new InputError("qty", `at most ${p.maxPerOrder}`);
    const d = parsePrasadDetails(line.details);
    const modes = await liveModes(db);
    if (d.mode === "delivery" ? !(p.delivery && modes.delivery) : !(p.pickup && modes.pickup)) throw new InputError("details.mode", "unavailable");
    if (d.gift && (await serviceDays(db, d.gift.pincode)) === null) throw new InputError("details.gift.pincode", "not served");
    const [pool] = await db.select({ key: capacityPools.key }).from(capacityPools).where(eq(capacityPools.id, p.poolId)).limit(1);
    return {
      kind: "prasad",
      ref: p.id,
      titleHi: p.titleHi,
      titleEn: p.titleEn,
      unitPaise: p.pricePaise,
      qty: line.qty,
      poolKey: pool.key,
      // Own delivery uses the checkout address; a gift carries the recipient's.
      needsAddress: d.mode === "delivery" && !d.gift,
      details: { mode: d.mode, gift: d.gift, hsn: p.hsn, gstRatePercent: p.gstRatePercent, supplier: opts.supplier },
    };
  },

  async extras(db, priced) {
    const prasad = priced.filter((l) => l.kind === "prasad" && l.ref !== DELIVERY_REF);
    const delivery = prasad.filter((l) => (l.details as { mode?: string } | null)?.mode === "delivery");
    if (!delivery.length) return [];
    const { settings } = await liveModes(db);
    if (!settings || settings.deliveryFeePaise === null) throw new InputError("details.mode", "unavailable");
    const destinations = new Set(delivery.map((l) => {
      const g = (l.details as { gift?: GiftDetails | null }).gift;
      return g ? destinationKey(g) : "self";
    })).size;
    const subtotal = prasad.reduce((s, l) => s + l.unitPaise * l.qty, 0);
    const fee = deliveryFee({ feePaise: settings.deliveryFeePaise, freeAbovePaise: settings.freeAbovePaise }, subtotal, destinations);
    if (fee <= 0) return [];
    return [
      {
        kind: "prasad",
        ref: DELIVERY_REF,
        titleHi: destinations > 1 ? `प्रसाद डिलीवरी शुल्क (${destinations} पते)` : "प्रसाद डिलीवरी शुल्क",
        titleEn: destinations > 1 ? `Prasad delivery charge (${destinations} addresses)` : "Prasad delivery charge",
        unitPaise: fee,
        qty: 1,
        poolKey: null,
        needsAddress: false,
        details: { destinations, hsn: settings.feeHsn, gstRatePercent: settings.feeGstRatePercent, supplier: opts.supplier },
      },
    ];
  },

  async checkAddress(db, priced, address: Address | null) {
    const own = priced.some((l) => l.kind === "prasad" && l.needsAddress);
    if (!own) return;
    if (!address || (await serviceDays(db, address.pincode)) === null) throw new InputError("address.pincode", "not served");
  },
  };
}
