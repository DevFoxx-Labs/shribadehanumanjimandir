// Run: pnpm test. Phase G on a throwaway in-memory PGlite: staff-made prasad products, stock as a
// capacity pool, delivery settings and the uploaded pincode list, server pricing with the
// server-made delivery fee, orders created only by the paid webhook, the sale document (bill of
// supply or tax invoice) with gap-free serials per financial year, the order state machine and
// its DB guards, counter pickup by signed QR, office cancel + refund, messages without addresses,
// the invoice PDF layout (golden file) and the sales-register export.
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { test } from "node:test";
import { eq, sql } from "drizzle-orm";
import { can, ForbiddenError } from "../server/authz.ts";
import { makeCatalog } from "../server/commerce/catalog.ts";
import { ensureGatewayOrder, quoteBasket, startCheckout } from "../server/commerce/checkout.ts";
import { handleGatewayEvent } from "../server/commerce/payments.ts";
import { createShaper } from "../server/daan/shaper.ts";
import { openDb } from "../server/db/client.ts";
import { runMigrations } from "../server/db/migrate.ts";
import { auditLog, capacityPools, checkoutLines, devotees, invoiceSeries, jobs, prasadInvoices, prasadOrderEvents, prasadOrders, refunds, staffUsers } from "../server/db/schema.ts";
import { prasadJobs, prasadMessage } from "../server/notify/prasad.ts";
import { archiveProduct, createProduct, listPublicProducts, liveModes, prasadCatalogEntry, replacePincodes, saveSettings, setProductPublished, setStock, stockFor, updateProduct } from "../server/prasad/catalog.ts";
import { layoutInvoice, renderInvoicePdf } from "../server/prasad/invoice-pdf.ts";
import { cancelOrderByStaff, checkInvoiceToken, collectAtCounter, invoicesCsv, invoiceToken, listOwnOrders, markDelivered, markDispatched, markPacked, markReady, ownInvoice, PRASAD_NOTIFY_JOB } from "../server/prasad/orders.ts";
import { deliveryFee, invoiceNo, parsePickupToken, parsePincodeList, pickupToken, pickupTokenValid, splitInclusive } from "../server/prasad/rules.ts";
import { InputError } from "../server/services/operations.ts";

const key = randomBytes(32);
// Sunday 10 Jan 2027, 09:30 IST (financial year 2026-27).
const T0 = new Date("2027-01-10T04:00:00Z");
const meta = (now = T0) => ({ ipMasked: "10.0.0.0", now });
const cmeta = (now = T0) => ({ ipMasked: "10.0.0.0", userAgent: "test", now, noticeVersion: "terms@1.4;privacy@1.5;refund@1.4" });
const idem = () => randomBytes(12).toString("base64url");
const dbError = (re) => (e) => re.test(`${e?.message} ${e?.cause?.message}`);

const supplier = { kind: "bill_of_supply", legalName: "Example Trust", address: "Example address, Prayagraj", gstin: null, state: "Uttar Pradesh", fssai: "12345678901234", templeHi: "श्री बड़े हनुमान जी मंदिर", templeEn: "Shri Bade Hanuman Ji Mandir" };
const taxSupplier = { ...supplier, kind: "tax_invoice", gstin: "09ABCDE1234F1Z5" };
const bos = makeCatalog([prasadCatalogEntry({ supplier })]);
const taxCat = makeCatalog([prasadCatalogEntry({ supplier: taxSupplier })]);
const home = { name: "Test Bhakt", line1: "12 Test Road", city: "Prayagraj", state: "Uttar Pradesh", pincode: "211001" };
const gift = { name: "Test Maa", phone: "98123 45601", line1: "7 Gift Lane", city: "Lucknow", state: "Uttar Pradesh", pincode: "226001", message: "जय श्री राम" };

async function freshDb() {
  const handle = await openDb("pglite:memory", { production: false });
  await runMigrations(handle);
  return handle;
}

async function staff(db, role, email = `${role}@example.org`) {
  const [u] = await db.insert(staffUsers).values({ email, name: role, role, passwordHash: "not-used" }).returning();
  return { id: u.id, email, role };
}

let phoneN = 0;
async function devotee(db) {
  const [d] = await db.insert(devotees).values({ phone: `+9197655${String(10000 + ++phoneN).slice(-5)}`, phoneVerifiedAt: T0 }).returning();
  return d;
}

let gw = 0;
function fakeGateway() {
  let n = 1000 * ++gw;
  return { createOrder: async () => ({ id: `order_${++n}` }), refund: async () => ({ id: `rfnd_${++n}` }), findRefund: async () => null };
}

const laddoo = { slug: "besan-laddoo", titleHi: "बेसन लड्डू", titleEn: "Besan laddoo", summaryHi: "जाँच", summaryEn: "Test", isFood: "on", weightGrams: "500", ingredientsHi: "बेसन, घी, चीनी", ingredientsEn: "Gram flour, ghee, sugar", shelfLifeDays: "10", price: "251", maxPerOrder: "5", delivery: "on", pickup: "on", hsn: "1704", gstRatePercent: "5" };

/** A manager, live delivery (₹60, free above ₹1,000) + pickup, two pincodes, one laddoo with 10 in stock. */
async function setup(db, opts = {}) {
  const mgr = await staff(db, "prasad_manager");
  await saveSettings(db, mgr, { deliveryOn: "on", deliveryFee: "60", freeAbove: "1000", feeHsn: "9968", feeGstRatePercent: "18", pickupOn: "on", pickupWhereHi: "प्रसाद काउंटर", pickupWhereEn: "Prasad counter" }, { taxInvoice: true }, meta());
  await replacePincodes(db, mgr, "pincode,days\n211001,2\n226001,4\n", "", meta());
  const { row: product } = await createProduct(db, mgr, { ...laddoo, ...(opts.product ?? {}) }, meta());
  await setStock(db, mgr, product.id, opts.stock ?? "10", meta());
  await setProductPublished(db, mgr, product.id, true, { taxInvoice: true }, meta());
  return { mgr, product };
}

const line = (product, qty = 1, details = { mode: "delivery" }) => ({ kind: "prasad", ref: product.id, qty, details });

/** Checkout + signed webhook. Returns { checkout, result, paymentId }. */
async function buy(db, d, lines, opts = {}) {
  const { catalog = bos, address = home, now = T0 } = opts;
  const c = await startCheckout(db, catalog, d.id, { lines, email: "bhakt@example.org", address, idempotencyKey: idem() }, cmeta(now));
  const { orderId, amountPaise } = await ensureGatewayOrder(db, fakeGateway(), d.id, c.id, now);
  const paymentId = `pay_${idem()}`;
  const result = await handleGatewayEvent(db, { eventId: `evt_${idem()}`, type: "payment.captured", payment: { id: paymentId, orderId, amountPaise, currency: "INR", method: "upi", international: false } }, opts.payAt ?? now);
  return { checkout: c, result, paymentId };
}

// ───────────────────────────── rules ─────────────────────────────

test("rules: GST from inclusive prices, delivery fee per destination, pincode list, numbers, signed tokens", () => {
  assert.deepEqual(splitInclusive(25100, 5, true), { taxablePaise: 23905, cgstPaise: 597, sgstPaise: 598, igstPaise: 0 });
  assert.deepEqual(splitInclusive(25100, 5, false), { taxablePaise: 23905, cgstPaise: 0, sgstPaise: 0, igstPaise: 1195 });
  assert.deepEqual(splitInclusive(10000, 0, true), { taxablePaise: 10000, cgstPaise: 0, sgstPaise: 0, igstPaise: 0 });
  assert.throws(() => splitInclusive(100, 7, true), /GST rate/);
  for (const [amount, rate] of [[1, 5], [99999, 12], [123457, 18], [7, 28]]) {
    const s = splitInclusive(amount, rate, true);
    assert.equal(s.taxablePaise + s.cgstPaise + s.sgstPaise, amount, "parts add up to the price paid");
  }
  assert.equal(deliveryFee({ feePaise: 6000, freeAbovePaise: 100000 }, 50000, 2), 12000);
  assert.equal(deliveryFee({ feePaise: 6000, freeAbovePaise: 100000 }, 100000, 2), 0, "free above");
  assert.equal(deliveryFee({ feePaise: 0, freeAbovePaise: null }, 50000, 1), 0);
  assert.deepEqual(parsePincodeList("pincode,days\n211001,2\n226001\n", 5), { ok: true, rows: [{ pincode: "211001", days: 2 }, { pincode: "226001", days: 5 }] });
  assert.deepEqual(parsePincodeList("211001,2\n011001,2\n", null), { ok: false, line: 2 }, "a pincode can't start with 0");
  assert.deepEqual(parsePincodeList("211001\n", null), { ok: false, line: 1 }, "days needed without a default");
  assert.deepEqual(parsePincodeList("211001,31\n", null), { ok: false, line: 1 });
  assert.deepEqual(parsePincodeList("=cmd|' /C calc'!A0\n", 2), { ok: false, line: 1 });
  assert.equal(invoiceNo("2026-27", 42), "PR/2026-27/000042");
  const id = "6f1d1a50-3c3b-4a7e-9a55-6f0f4b1c2d3e";
  const t = parsePickupToken(pickupToken(key, id, "PR-ABCDEFGH"));
  assert.ok(t && pickupTokenValid(key, id, t));
  assert.ok(!pickupTokenValid(key, "7f1d1a50-3c3b-4a7e-9a55-6f0f4b1c2d3e", t), "bound to the order");
  assert.ok(!pickupTokenValid(randomBytes(32), id, t), "bound to the key");
  const inv = invoiceToken(key, id, new Date(T0.getTime() + 1000));
  assert.equal(checkInvoiceToken(key, inv, T0), id);
  assert.equal(checkInvoiceToken(key, inv, new Date(T0.getTime() + 2000)), null, "expired");
  assert.equal(checkInvoiceToken(key, inv.slice(0, -1) + (inv.endsWith("A") ? "B" : "A"), T0), null, "tampered");
});

// ───────────────────────────── products, settings, pincodes ─────────────────────────────

test("products: prasad managers create them unpublished with no stock; food facts required; others refused; audited", async () => {
  const { db, close } = await freshDb();
  try {
    const mgr = await staff(db, "prasad_manager");
    const other = await staff(db, "seva_manager");
    await assert.rejects(createProduct(db, other, laddoo, meta()), ForbiddenError);
    await assert.rejects(createProduct(db, mgr, { ...laddoo, weightGrams: "" }, meta()), (e) => e instanceof InputError && e.field === "weightGrams", "food needs weight");
    await assert.rejects(createProduct(db, mgr, { ...laddoo, ingredientsEn: "" }, meta()), InputError);
    await assert.rejects(createProduct(db, mgr, { ...laddoo, delivery: "", pickup: "" }, meta()), InputError, "a mode is needed");
    await assert.rejects(createProduct(db, mgr, { ...laddoo, gstRatePercent: "7" }, meta()), InputError);
    await assert.rejects(createProduct(db, mgr, { ...laddoo, titleHi: "\u202Eउल्टा" }, meta()), InputError, "bidi override refused");
    await assert.rejects(createProduct(db, mgr, { ...laddoo, sanctumNoteHi: "गर्भगृह में अर्पित" }, meta()), InputError, "sanctum note in both languages or neither");
    const { row } = await createProduct(db, mgr, laddoo, meta());
    assert.equal(row.published, false);
    assert.deepEqual(await stockFor(db, [row.id]), { [row.id]: 0 });
    await assert.rejects(createProduct(db, mgr, laddoo, meta()), (e) => e instanceof InputError && e.field === "slug", "slug unique");
    // Nothing live yet: publishing is refused (no delivery/pickup switched on).
    await assert.rejects(setProductPublished(db, mgr, row.id, true, { taxInvoice: false }, meta()), (e) => e instanceof InputError && e.field === "published");
    await saveSettings(db, mgr, { pickupOn: "on", pickupWhereHi: "काउंटर", pickupWhereEn: "Counter" }, { taxInvoice: false }, meta());
    await updateProduct(db, mgr, row.id, { ...laddoo, hsn: "", gstRatePercent: "" }, meta());
    await assert.rejects(setProductPublished(db, mgr, row.id, true, { taxInvoice: true }, meta()), (e) => e instanceof InputError && e.field === "hsn", "a tax invoice needs HSN + rate");
    await setProductPublished(db, mgr, row.id, true, { taxInvoice: false }, meta());
    assert.equal((await listPublicProducts(db)).products.length, 1);
    await setStock(db, mgr, row.id, "7", meta());
    assert.deepEqual(await stockFor(db, [row.id]), { [row.id]: 7 });
    await archiveProduct(db, mgr, row.id, meta());
    assert.equal((await listPublicProducts(db)).products.length, 0);
    const actions = (await db.select().from(auditLog)).map((a) => a.action).sort();
    assert.deepEqual(actions, ["prasad.product.archived", "prasad.product.created", "prasad.product.published", "prasad.product.updated", "prasad.settings.saved", "prasad.stock.set"]);
  } finally {
    await close();
  }
});

test("settings + pincodes: delivery needs a fee and a pincode list; the list is replaced all-or-nothing", async () => {
  const { db, close } = await freshDb();
  try {
    const mgr = await staff(db, "prasad_manager");
    assert.deepEqual({ ...(await liveModes(db)), settings: undefined }, { delivery: false, pickup: false, settings: undefined }, "nothing until staff set it");
    await assert.rejects(saveSettings(db, mgr, { deliveryOn: "on" }, { taxInvoice: false }, meta()), (e) => e.field === "deliveryFee");
    await assert.rejects(saveSettings(db, mgr, { pickupOn: "on" }, { taxInvoice: false }, meta()), (e) => e.field === "pickupWhereHi");
    await assert.rejects(saveSettings(db, mgr, { deliveryOn: "on", deliveryFee: "60" }, { taxInvoice: true }, meta()), (e) => e.field === "feeHsn", "tax invoice: the fee needs SAC + rate");
    await saveSettings(db, mgr, { deliveryOn: "on", deliveryFee: "0" }, { taxInvoice: true }, meta());
    assert.equal((await liveModes(db)).delivery, false, "no pincodes yet");
    await replacePincodes(db, mgr, "211001,2\n", "", meta());
    assert.equal((await liveModes(db)).delivery, true);
    await assert.rejects(replacePincodes(db, mgr, "226001,3\nbad line\n", "", meta()), InputError);
    const [{ n }] = await db.execute(sql`select count(*)::int as n from prasad_pincodes where pincode = '211001'`).then((r) => r.rows);
    assert.equal(n, 1, "a bad upload leaves the old list in place");
    await assert.rejects(replacePincodes(db, await staff(db, "accounts"), "211001,2\n", "", meta()), ForbiddenError);
  } finally {
    await close();
  }
});

// ───────────────────────────── pricing ─────────────────────────────

test("pricing: server price, per-order limit, mode switches, gift pincode, the delivery fee is the server's own line", async () => {
  const { db, close } = await freshDb();
  try {
    const { mgr, product } = await setup(db);
    const q = (lines) => quoteBasket(db, bos, { lines }, T0);
    const one = await q([line(product, 2)]);
    assert.equal(one.clientCount, 1);
    assert.deepEqual(one.lines.map((l) => [l.ref === product.id ? "laddoo" : l.ref, l.unitPaise, l.qty]), [["laddoo", 25100, 2], ["delivery", 6000, 1]]);
    assert.equal(one.totalPaise, 25100 * 2 + 6000);
    assert.equal(one.needsAddress, true);
    const pickup = await q([line(product, 1, { mode: "pickup" })]);
    assert.equal(pickup.lines.length, 1, "no fee for pickup");
    assert.equal(pickup.needsAddress, false);
    const free = await q([line(product, 4)]);
    assert.equal(free.lines.length, 1, "free delivery above ₹1,000");
    const withGift = await q([line(product, 1), line(product, 1, { mode: "delivery", gift })]);
    assert.equal(withGift.lines.at(-1).unitPaise, 12000, "two destinations, two fees");
    await assert.rejects(q([line(product, 6)]), InputError, "max per order");
    await assert.rejects(q([{ kind: "prasad", ref: "delivery", qty: 1, details: { mode: "delivery" } }]), InputError, "the client can't add a fee line");
    await assert.rejects(q([line(product, 1, { mode: "delivery", gift: { ...gift, pincode: "560001" } })]), InputError, "gift pincode not served");
    await assert.rejects(q([line(product, 1, { mode: "pickup", gift })]), InputError, "a gift is delivered");
    await assert.rejects(q([line(product, 1, { mode: "delivery", gift: { ...gift, phone: "12345" } })]), InputError);
    await assert.rejects(q([line(product, 1, { mode: "delivery", price: 1 })]), InputError, "unknown detail fields refused (strict)");
    await saveSettings(db, mgr, { pickupOn: "on", pickupWhereHi: "काउंटर", pickupWhereEn: "Counter" }, { taxInvoice: false }, meta());
    await assert.rejects(q([line(product, 1)]), InputError, "delivery switched off → refused, whatever the client says");
  } finally {
    await close();
  }
});

test("checkout: own address must be served; stock is held atomically", async () => {
  const { db, close } = await freshDb();
  try {
    const { product } = await setup(db, { stock: "3" });
    const d = await devotee(db);
    await assert.rejects(startCheckout(db, bos, d.id, { lines: [line(product, 1)], address: { ...home, pincode: "560001" }, idempotencyKey: idem() }, cmeta()), (e) => e.field === "address.pincode");
    await assert.rejects(startCheckout(db, bos, d.id, { lines: [line(product, 1)], address: null, idempotencyKey: idem() }, cmeta()), (e) => e.field === "address");
    const results = await Promise.allSettled(Array.from({ length: 6 }, async () => startCheckout(db, bos, (await devotee(db)).id, { lines: [line(product, 1, { mode: "pickup" })], idempotencyKey: idem() }, cmeta())));
    assert.equal(results.filter((r) => r.status === "fulfilled").length, 3, "3 in stock → 3 holds");
    const [pool] = await db.select().from(capacityPools).where(eq(capacityPools.id, product.poolId));
    assert.deepEqual([pool.held, pool.booked], [3, 0]);
  } finally {
    await close();
  }
});

// ───────────────────────────── payment → orders + sale document ─────────────────────────────

test("payment: orders from paid lines only; one bill of supply with the fee; gift address on the order, not the line", async () => {
  const { db, close } = await freshDb();
  try {
    const { product } = await setup(db);
    const d = await devotee(db);
    // ₹251 × 3 = ₹753: under "free above ₹1,000", so two destinations pay two fees.
    const { checkout, result } = await buy(db, d, [line(product, 1), line(product, 1, { mode: "delivery", gift }), line(product, 1, { mode: "pickup" })]);
    assert.equal(result, "paid");
    const orders = await db.select().from(prasadOrders).where(eq(prasadOrders.checkoutId, checkout.id));
    assert.equal(orders.length, 3, "one order per product line; the fee line makes none");
    const own = orders.find((o) => o.mode === "delivery" && !o.gift);
    const g = orders.find((o) => o.gift);
    assert.equal(own.shipTo.pincode, "211001");
    assert.equal(own.etaDays, 2);
    assert.equal(g.shipTo.name, "Test Maa");
    assert.equal(g.shipTo.phone, "+919812345601");
    assert.equal(g.giftMessage, "जय श्री राम");
    assert.equal(g.etaDays, 4);
    assert.ok(orders.every((o) => /^PR-[A-HJ-NP-Z2-9]{8}$/.test(o.code)));
    const lines = await db.select().from(checkoutLines).where(eq(checkoutLines.checkoutId, checkout.id));
    assert.ok(!JSON.stringify(lines.map((l) => l.details)).includes("Gift Lane"), "the gift address lives only on the order");
    const [inv] = await db.select().from(prasadInvoices).where(eq(prasadInvoices.checkoutId, checkout.id));
    assert.equal(inv.kind, "bill_of_supply");
    assert.equal(inv.invoiceNo, "PR/2026-27/000001");
    assert.equal(inv.taxPaise, 0);
    assert.equal(inv.lines.length, 4, "3 items + the delivery fee (2 destinations)");
    assert.equal(inv.totalPaise, checkout.totalPaise);
    assert.ok(inv.lines.every((l) => l.hsn === null && l.ratePercent === null), "no GST columns on a bill of supply");
    const queued = await db.select().from(jobs).where(eq(jobs.kind, PRASAD_NOTIFY_JOB));
    assert.equal(queued.length, 1, "one 'placed' message per checkout");
    const [pool] = await db.select().from(capacityPools).where(eq(capacityPools.id, product.poolId));
    assert.deepEqual([pool.held, pool.booked], [0, 3]);
    const mine = await listOwnOrders(db, d.id);
    assert.equal(mine.length, 3);
    assert.ok(mine.every((m) => m.invoice?.invoiceNo === inv.invoiceNo));
  } finally {
    await close();
  }
});

test("tax invoice: CGST + SGST within the state, IGST outside; parts add up to the price paid", async () => {
  const { db, close } = await freshDb();
  try {
    const { product } = await setup(db);
    const a = await buy(db, await devotee(db), [line(product, 1)], { catalog: taxCat });
    const [intra] = await db.select().from(prasadInvoices).where(eq(prasadInvoices.checkoutId, a.checkout.id));
    assert.equal(intra.kind, "tax_invoice");
    assert.equal(intra.placeOfSupply, "Uttar Pradesh");
    const [item, fee] = intra.lines;
    assert.deepEqual([item.hsn, item.ratePercent, item.igstPaise], ["1704", 5, 0]);
    assert.ok(item.cgstPaise > 0 && item.sgstPaise > 0);
    assert.deepEqual([fee.hsn, fee.ratePercent, fee.amountPaise], ["9968", 18, 6000]);
    for (const l of intra.lines) assert.equal(l.taxablePaise + l.cgstPaise + l.sgstPaise + l.igstPaise, l.amountPaise);
    assert.equal(intra.taxPaise, intra.lines.reduce((s, l) => s + l.cgstPaise + l.sgstPaise, 0));
    // Another state: a pincode served but a Delhi address → IGST.
    const b = await buy(db, await devotee(db), [line(product, 1)], { catalog: taxCat, address: { ...home, state: "Delhi" } });
    const [inter] = await db.select().from(prasadInvoices).where(eq(prasadInvoices.checkoutId, b.checkout.id));
    assert.ok(inter.lines.every((l) => l.cgstPaise === 0 && l.sgstPaise === 0 && l.igstPaise > 0));
    assert.equal(inter.invoiceNo, "PR/2026-27/000002");
  } finally {
    await close();
  }
});

test("sold out after payment: that line is refunded; a delivery fee with nothing left to deliver is refunded too", async () => {
  const { db, close } = await freshDb();
  try {
    const { mgr, product } = await setup(db, { stock: "1" });
    const d = await devotee(db);
    const c = await startCheckout(db, bos, d.id, { lines: [line(product, 1)], address: home, idempotencyKey: idem() }, cmeta());
    const { orderId, amountPaise } = await ensureGatewayOrder(db, fakeGateway(), d.id, c.id, T0);
    // The hold expires and someone else buys the last laddoo before this payment arrives.
    const later = new Date(T0.getTime() + 20 * 60 * 1000);
    const { expireCheckouts } = await import("../server/commerce/payments.ts");
    await expireCheckouts(db, later);
    await buy(db, await devotee(db), [line(product, 1, { mode: "pickup" })], { now: later });
    await handleGatewayEvent(db, { eventId: `evt_${idem()}`, type: "payment.captured", payment: { id: `pay_${idem()}`, orderId, amountPaise, currency: "INR", method: "upi", international: false } }, later);
    const lines = await db.select().from(checkoutLines).where(eq(checkoutLines.checkoutId, c.id));
    assert.deepEqual(lines.map((l) => l.status).sort(), ["refund_pending", "refund_pending"], "item and fee both refunded");
    const rf = await db.select().from(refunds).where(sql`${refunds.lineId} in (select id from checkout_lines where checkout_id = ${c.id})`);
    assert.deepEqual(rf.map((r) => r.reason).sort(), ["no_delivery_items", "sold_out_after_payment"]);
    assert.equal((await db.select().from(prasadInvoices).where(eq(prasadInvoices.checkoutId, c.id))).length, 0, "no sale document for nothing sold");
    void mgr;
  } finally {
    await close();
  }
});

test("DoD: 200 paid prasad checkouts → 200 consecutive invoice numbers, no gaps or duplicates; rollback returns the number", async () => {
  const { db, close } = await freshDb();
  try {
    const { product } = await setup(db, { stock: "1000" });
    const buyers = await Promise.all(Array.from({ length: 200 }, () => devotee(db)));
    await Promise.all(buyers.map((d) => buy(db, d, [line(product, 1, { mode: "pickup" })])));
    const serials = (await db.select({ s: prasadInvoices.serial }).from(prasadInvoices)).map((r) => r.s).sort((a, b) => a - b);
    assert.deepEqual(serials, Array.from({ length: 200 }, (_, i) => i + 1));
    await assert.rejects(
      db.transaction(async (tx) => {
        const { nextInvoiceSerial } = await import("../server/prasad/orders.ts");
        assert.equal(await nextInvoiceSerial(tx, "2026-27"), 201);
        throw new Error("rollback");
      }),
      /rollback/,
    );
    const [s] = await db.select().from(invoiceSeries).where(eq(invoiceSeries.fy, "2026-27"));
    assert.equal(s.last, 200, "a rolled-back number is given back");
  } finally {
    await close();
  }
});

// ───────────────────────────── state machine + guards ─────────────────────────────

test("orders move only along the allowed edges; the DB refuses the rest; history and invoices are append-only", async () => {
  const { db, close } = await freshDb();
  try {
    const { mgr, product } = await setup(db);
    const { checkout } = await buy(db, await devotee(db), [line(product, 1), line(product, 1, { mode: "pickup" })]);
    const orders = await db.select().from(prasadOrders).where(eq(prasadOrders.checkoutId, checkout.id));
    const del = orders.find((o) => o.mode === "delivery");
    const pick = orders.find((o) => o.mode === "pickup");
    const pujari = await staff(db, "pujari");
    await assert.rejects(markPacked(db, pujari, del.id, meta()), ForbiddenError);
    await assert.rejects(markReady(db, mgr, del.id, meta()), (e) => e instanceof InputError && /delivery order/.test(e.message), "pickup step on a delivery order");
    await assert.rejects(markDelivered(db, mgr, del.id, meta()), InputError, "not dispatched yet");
    await assert.rejects(markDispatched(db, mgr, del.id, { courier: "India Post", tracking: "x" }, meta()), (e) => e.field === "tracking");
    await markPacked(db, mgr, del.id, meta());
    await markDispatched(db, mgr, del.id, { courier: "India Post", tracking: "EE123456789IN" }, meta());
    await markDelivered(db, mgr, del.id, meta());
    await assert.rejects(cancelOrderByStaff(db, mgr, del.id, "too late now", meta()), InputError, "delivered can't be cancelled");
    // Direct SQL can't skip a state or change paid facts.
    await assert.rejects(db.execute(sql`update prasad_orders set status = 'collected' where id = ${pick.id}`), dbError(/not allowed/));
    await assert.rejects(db.execute(sql`update prasad_orders set amount_paise = 1 where id = ${pick.id}`), dbError(/fixed/));
    await assert.rejects(db.execute(sql`delete from prasad_orders where id = ${pick.id}`), dbError(/append-only/));
    await assert.rejects(db.execute(sql`update prasad_order_events set note = 'x'`), dbError(/append-only/));
    await assert.rejects(db.execute(sql`update prasad_invoices set total_paise = 1`), dbError(/append-only/));
    await assert.rejects(db.execute(sql`update invoice_series set last = last + 5`), dbError(/up by one/));
    await assert.rejects(db.execute(sql`delete from invoice_series`), dbError(/never deleted/));
    const events = await db.select().from(prasadOrderEvents).where(eq(prasadOrderEvents.orderId, del.id));
    assert.deepEqual(events.map((e) => e.toStatus), ["placed", "packed", "dispatched", "delivered"]);
    const [after] = await db.select().from(prasadOrders).where(eq(prasadOrders.id, del.id));
    assert.equal(after.courier, "India Post");
    const sent = (await db.select().from(jobs).where(eq(jobs.kind, PRASAD_NOTIFY_JOB))).map((j) => j.payload.event).sort();
    assert.deepEqual(sent, ["delivered", "dispatched", "placed"]);
  } finally {
    await close();
  }
});

test("pickup: the signed QR or the code works only for staff with pickup rights; a forged QR is refused", async () => {
  const { db, close } = await freshDb();
  try {
    const { mgr, product } = await setup(db);
    const { checkout } = await buy(db, await devotee(db), [line(product, 1, { mode: "pickup" })]);
    const [o] = await db.select().from(prasadOrders).where(eq(prasadOrders.checkoutId, checkout.id));
    const counter = await staff(db, "temple_staff");
    const acc = await staff(db, "accounts");
    await assert.rejects(collectAtCounter(db, acc, key, { token: pickupToken(key, o.id, o.code) }, meta()), ForbiddenError);
    await assert.rejects(collectAtCounter(db, counter, key, { token: pickupToken(randomBytes(32), o.id, o.code) }, meta()), InputError, "forged signature");
    await markReady(db, mgr, o.id, meta());
    const r = await collectAtCounter(db, counter, key, { token: pickupToken(key, o.id, o.code) }, meta());
    assert.equal(r.already, false);
    assert.equal((await collectAtCounter(db, counter, key, { code: o.code.toLowerCase() }, meta())).already, true, "a second scan says so");
    const [after] = await db.select().from(prasadOrders).where(eq(prasadOrders.id, o.id));
    assert.equal(after.status, "collected");
    // Handed over straight from "placed": the service walks placed → ready → collected.
    const second = await buy(db, await devotee(db), [line(product, 1, { mode: "pickup" })]);
    const [o2] = await db.select().from(prasadOrders).where(eq(prasadOrders.checkoutId, second.checkout.id));
    await collectAtCounter(db, counter, key, { code: o2.code }, meta());
    const ev = await db.select().from(prasadOrderEvents).where(eq(prasadOrderEvents.orderId, o2.id));
    assert.deepEqual(ev.map((e) => e.toStatus), ["placed", "ready", "collected"]);
  } finally {
    await close();
  }
});

test("office cancel: before dispatch only; stock back; full refund through the job; refund webhook → refunded", async () => {
  const { db, close } = await freshDb();
  try {
    const { mgr, product } = await setup(db);
    const d = await devotee(db);
    const { checkout } = await buy(db, d, [line(product, 2, { mode: "pickup" })]);
    const [o] = await db.select().from(prasadOrders).where(eq(prasadOrders.checkoutId, checkout.id));
    await assert.rejects(cancelOrderByStaff(db, await staff(db, "temple_staff"), o.id, "damaged box photo", meta()), ForbiddenError);
    await assert.rejects(cancelOrderByStaff(db, mgr, o.id, "x", meta()), (e) => e.field === "reason");
    const r = await cancelOrderByStaff(db, await staff(db, "accounts"), o.id, "damaged box (photo received)", meta());
    assert.equal(r.refundPaise, 50200);
    const [pool] = await db.select().from(capacityPools).where(eq(capacityPools.id, product.poolId));
    assert.equal(pool.booked, 0, "stock given back");
    const [rf] = await db.select().from(refunds).where(eq(refunds.lineId, o.lineId));
    assert.equal(rf.amountPaise, 50200);
    assert.equal((await db.select().from(jobs).where(eq(jobs.kind, "refund.issue"))).length, 1);
    await handleGatewayEvent(db, { eventId: "evt_rf1", type: "refund.processed", refund: { id: "rfnd_1", paymentId: "x", refundId: rf.id } }, T0);
    const [after] = await db.select().from(prasadOrders).where(eq(prasadOrders.id, o.id));
    assert.equal(after.status, "refunded");
    const sent = (await db.select().from(jobs).where(eq(jobs.kind, PRASAD_NOTIFY_JOB))).map((j) => j.payload.event).sort();
    assert.deepEqual(sent, ["cancelled", "placed", "refunded"]);
  } finally {
    await close();
  }
});

test("invoice access: own invoice only (no IDOR); the sales register needs ledger.export and is audited", async () => {
  const { db, close } = await freshDb();
  try {
    const { mgr, product } = await setup(db);
    const a = await devotee(db);
    const b = await devotee(db);
    const { checkout } = await buy(db, a, [line(product, 1, { mode: "pickup" })], { catalog: taxCat });
    const [inv] = await db.select().from(prasadInvoices).where(eq(prasadInvoices.checkoutId, checkout.id));
    assert.ok(await ownInvoice(db, a.id, inv.id));
    assert.equal(await ownInvoice(db, b.id, inv.id), null);
    assert.equal(await ownInvoice(db, a.id, "not-a-uuid"), null);
    await assert.rejects(invoicesCsv(db, mgr, "2026-27", meta()), ForbiddenError);
    const csv = await invoicesCsv(db, await staff(db, "accounts"), "2026-27", meta());
    assert.match(csv, /^invoice_no,date,kind/);
    assert.match(csv, /PR\/2026-27\/000001,2027-01-10,tax_invoice/);
    assert.ok((await db.select().from(auditLog)).some((x) => x.action === "prasad.invoices.export"));
  } finally {
    await close();
  }
});

test("messages: no address, gift recipient or gift message ever; dispatched carries courier + tracking", async () => {
  const { db, close } = await freshDb();
  try {
    const { mgr, product } = await setup(db);
    const d = await devotee(db);
    const { checkout } = await buy(db, d, [line(product, 1, { mode: "delivery", gift })]);
    const [o] = await db.select().from(prasadOrders).where(eq(prasadOrders.checkoutId, checkout.id));
    await markDispatched(db, mgr, o.id, { courier: "India Post", tracking: "EE123456789IN" }, meta());
    const sent = [];
    const channels = { email: { send: async (m) => sent.push(m) }, whatsapp: { send: async (m) => sent.push(m) } };
    const handlers = prasadJobs(db, key, channels, { url: "https://example.invalid", templeName: "Temple" });
    await handlers[PRASAD_NOTIFY_JOB]({ checkoutId: checkout.id, event: "placed" }, T0);
    await handlers[PRASAD_NOTIFY_JOB]({ orderId: o.id, event: "dispatched" }, T0);
    const all = JSON.stringify(sent);
    for (const secret of ["Gift Lane", "Test Maa", "9812345601", "226001", "Test Road", "जय श्री राम\""]) assert.ok(!all.includes(secret), `no ${secret}`);
    assert.match(all, /prasad\/bill\//, "placed carries the invoice link");
    assert.match(all, /EE123456789IN/);
    assert.deepEqual(sent.filter((m) => m.event).map((m) => m.event), ["prasad_placed", "prasad_dispatched"]);
    assert.ok(sent.filter((m) => m.event).every((m) => m.to === d.phone), "to the buyer, never the gift recipient");
    const m = prasadMessage("ready", [{ code: "PR-ABCDEFGH", titleHi: "लड्डू", titleEn: "Laddoo", qty: 1, courier: null, tracking: null, etaDays: null }], { account: "a", invoice: null }, "T");
    assert.ok(!/80G/.test(m.text), "prasad is not a donation");
  } finally {
    await close();
  }
});

test("permissions: the prasad table in authz", () => {
  assert.ok(can("prasad_manager", "prasad.manage") && can("prasad_manager", "prasad.orders") && can("prasad_manager", "prasad.cancel"));
  assert.ok(can("temple_staff", "prasad.pickup") && !can("temple_staff", "prasad.orders"));
  assert.ok(can("accounts", "prasad.cancel") && !can("accounts", "prasad.manage"));
  assert.ok(!can("pujari", "prasad.pickup") && !can("content_editor", "prasad.manage"));
});

// ───────────────────────────── PDF ─────────────────────────────

const fontDir = new URL("../assets/fonts/mukta/", import.meta.url);
const shapers = () => ({ regular: createShaper(readFileSync(new URL("Mukta-Regular.ttf", fontDir))), bold: createShaper(readFileSync(new URL("Mukta-Bold.ttf", fontDir))) });
const invoiceFixture = {
  invoiceNo: "PR/2026-27/000042",
  kind: "tax_invoice",
  createdAt: new Date("2026-12-20T06:30:00Z"),
  supplier: taxSupplier,
  buyer: { name: "क्षितिज द्विवेदी", address: "12, परीक्षण मार्ग, प्रयागराज, उत्तर प्रदेश, 211001" },
  placeOfSupply: "Uttar Pradesh",
  lines: [
    { titleHi: "बेसन लड्डू", titleEn: "Besan laddoo", hsn: "1704", qty: 2, unitPaise: 25100, amountPaise: 50200, ratePercent: 5, ...splitInclusive(50200, 5, true) },
    { titleHi: "प्रसाद डिलीवरी शुल्क", titleEn: "Prasad delivery charge", hsn: "9968", qty: 1, unitPaise: 6000, amountPaise: 6000, ratePercent: 18, ...splitInclusive(6000, 18, true) },
  ],
  totalPaise: 56200,
  taxPaise: 0,
};
invoiceFixture.taxPaise = invoiceFixture.lines.reduce((s, l) => s + l.cgstPaise + l.sgstPaise, 0);

test("invoice PDF: layout matches the golden file; no donation text; the PDF is deterministic", async () => {
  const f = shapers();
  const layout = layoutInvoice(invoiceFixture, f.regular.width);
  const golden = new URL("./golden/invoice-layout.json", import.meta.url);
  const round = (l) => ({ runs: l.runs.map((r) => ({ ...r, x: Math.round(r.x * 10) / 10, y: Math.round(r.y * 10) / 10 })), rules: l.rules.map((r) => ({ ...r, y: Math.round(r.y * 10) / 10 })) });
  if (!existsSync(golden) || process.env.UPDATE_GOLDEN === "1") writeFileSync(golden, `${JSON.stringify(round(layout), null, 2)}\n`);
  assert.deepEqual(round(layout), JSON.parse(readFileSync(golden, "utf8")), "layout changed: review it, then UPDATE_GOLDEN=1");
  const texts = layout.runs.map((r) => r.text).join("\n");
  assert.match(texts, /Tax Invoice/);
  assert.match(texts, /GSTIN: 09ABCDE1234F1Z5/);
  assert.match(texts, /CGST/);
  assert.ok(!/80G|दान रसीद|Donation/.test(texts), "prasad is a sale, never a donation receipt");
  const bosTexts = layoutInvoice({ ...invoiceFixture, kind: "bill_of_supply", supplier, placeOfSupply: null, taxPaise: 0, lines: invoiceFixture.lines.map((l) => ({ ...l, hsn: null, ratePercent: null, taxablePaise: l.amountPaise, cgstPaise: 0, sgstPaise: 0, igstPaise: 0 })) }, f.regular.width).runs.map((r) => r.text).join("\n");
  assert.match(bosTexts, /Bill of Supply/);
  assert.ok(!/CGST|IGST|GSTIN/.test(bosTexts), "no tax columns without a GSTIN");
  const a = await renderInvoicePdf(invoiceFixture, f);
  const b = await renderInvoicePdf(invoiceFixture, f);
  assert.deepEqual(Buffer.from(a), Buffer.from(b));
  assert.equal(Buffer.from(a).subarray(0, 5).toString(), "%PDF-");
});
