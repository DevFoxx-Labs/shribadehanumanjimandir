// Run: pnpm test. Phase F on a throwaway in-memory PGlite: staff-made donation purposes, the
// server-side donation checks, receipts written in the payment transaction with gap-free serials
// per financial year (DoD: 1,000 donations → 1,000 consecutive serials), the foreign-source
// guard, append-only receipts and reversing entries, the ledger and exports, signed receipt
// links, the receipt PDF layout (golden file), receipt messages and settlement reconciliation.
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { test } from "node:test";
import { eq, sql } from "drizzle-orm";
import { open } from "../server/auth/crypto.ts";
import { can, ForbiddenError } from "../server/authz.ts";
import { ensureGatewayOrder, quoteBasket, startCheckout } from "../server/commerce/checkout.ts";
import { makeCatalog } from "../server/commerce/catalog.ts";
import { runDueJobs } from "../server/commerce/jobs.ts";
import { handleGatewayEvent } from "../server/commerce/payments.ts";
import { checkReceiptToken, csvCell, cancelReceipt, exportCsv, fundTotals, getReceipt, ledger, listOwnDonations, nextSerial, ownDonation, receiptToken } from "../server/daan/donations.ts";
import { archivePurpose, createPurpose, daanCatalogEntry, listActivePurposes, setPurposeActive } from "../server/daan/purposes.ts";
import { reconSummary, recordSettlementLines, settlementJobs } from "../server/daan/recon.ts";
import { layoutReceipt, renderReceiptPdf } from "../server/daan/receipt-pdf.ts";
import { amountInWords, fyOf, receiptNo, rupeesInWords } from "../server/daan/rules.ts";
import { createShaper } from "../server/daan/shaper.ts";
import { openDb } from "../server/db/client.ts";
import { runMigrations } from "../server/db/migrate.ts";
import { auditLog, checkoutLines, devotees, donations, jobs, payments, receiptCancellations, receiptSeries, refunds, staffUsers } from "../server/db/schema.ts";
import { receiptJobs, receiptMessage } from "../server/notify/receipt.ts";
import { sevaCatalogEntry } from "../server/seva/catalog.ts";
import { InputError } from "../server/services/operations.ts";

const key = randomBytes(32);
// Sunday 10 Jan 2027, 09:30 IST (financial year 2026-27).
const T0 = new Date("2027-01-10T04:00:00Z");
const meta = (now = T0) => ({ ipMasked: "10.0.0.0", now });
const cmeta = (now = T0) => ({ ipMasked: "10.0.0.0", userAgent: "test", now, noticeVersion: "terms@1.3;privacy@1.4;refund@1.3" });
const idem = () => randomBytes(12).toString("base64url");
const dbError = (re) => (e) => re.test(`${e?.message} ${e?.cause?.message}`);

const trust = { legalName: "Example Trust", registrationNo: "REG/1", pan: "AAATE0000E", address: "Example address", templeHi: "श्री बड़े हनुमान जी मंदिर", templeEn: "Shri Bade Hanuman Ji Mandir", urn80G: "AAATE0000EE20241", urn80GDate: "01-04-2024" };
const catalog80G = makeCatalog([sevaCatalogEntry, daanCatalogEntry({ trust, key })]);
const catalogNo80G = makeCatalog([daanCatalogEntry({ trust: { ...trust, urn80G: null, urn80GDate: null }, key })]);
const address = { name: "Test Donor", line1: "12 Test Road", city: "Prayagraj", state: "Uttar Pradesh", pincode: "211001" };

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
  const [d] = await db.insert(devotees).values({ phone: `+9197654${String(10000 + ++phoneN).slice(-5)}`, phoneVerifiedAt: T0 }).returning();
  return d;
}

let orderN = 0;
function fakeGateway() {
  let n = 1000 * ++orderN;
  return {
    async createOrder() {
      return { id: `order_${++n}` };
    },
    async refund() {
      return { id: `rfnd_${++n}` };
    },
    async findRefund() {
      return null;
    },
  };
}

async function setup(db) {
  const acc = await staff(db, "accounts");
  const { row: purpose } = await createPurpose(db, acc, { titleHi: "भंडारा", titleEn: "Bhandara", whereHi: "भक्तों के भोजन में", whereEn: "Meals for devotees", position: "1" }, meta());
  await setPurposeActive(db, acc, purpose.id, true, meta());
  return { acc, purpose };
}

const details = (extra = {}) => ({ rupees: "1100", anonymous: false, name: "Ramesh Kumar", dedication: null, want80G: false, pan: null, declaration: true, ...extra });

/** Checkout + signed webhook for one donation line. Returns { checkout, result }. */
async function donate(db, d, purpose, opts = {}) {
  const { extra = {}, now = T0, catalog = catalog80G, withAddress = false } = opts;
  const international = "international" in opts ? opts.international : false;
  const c = await startCheckout(db, catalog, d.id, { lines: [{ kind: "daan", ref: purpose.id, qty: 1, details: details(extra) }], email: "donor@example.org", address: withAddress ? address : null, idempotencyKey: idem() }, cmeta(now));
  const { orderId, amountPaise } = await ensureGatewayOrder(db, fakeGateway(), d.id, c.id, now);
  const result = await handleGatewayEvent(db, { eventId: `evt_${idem()}`, type: "payment.captured", payment: { id: `pay_${idem()}`, orderId, amountPaise, currency: "INR", method: "upi", international } }, now);
  return { checkout: c, result };
}

// ───────────────────────────── rules ─────────────────────────────

test("rules: Indian financial year in IST, receipt number, amount in words, CSV injection", () => {
  assert.equal(fyOf(new Date("2027-03-31T18:29:59Z")), "2026-27", "31 Mar 23:59:59 IST");
  assert.equal(fyOf(new Date("2027-03-31T18:30:00Z")), "2027-28", "1 Apr 00:00 IST");
  assert.equal(fyOf(new Date("2099-12-31T00:00:00Z")), "2099-00");
  assert.equal(receiptNo("2027-28", 123), "DN/2027-28/000123");
  assert.equal(rupeesInWords(125001), "One Lakh Twenty Five Thousand One");
  assert.equal(rupeesInWords(1_00_00_000), "One Crore");
  assert.equal(amountInWords(110050), "Rupees One Thousand One Hundred and Fifty Paise Only");
  assert.equal(csvCell("=HYPERLINK(\"x\")"), "\"'=HYPERLINK(\"\"x\"\")\"");
  assert.equal(csvCell("+91"), "'+91");
  assert.equal(csvCell("a,b"), '"a,b"');
  assert.equal(csvCell(null), "");
});

// ───────────────────────────── purposes ─────────────────────────────

test("purposes: accounts staff create them switched off; others are refused; every change audited", async () => {
  const { db, close } = await freshDb();
  try {
    const acc = await staff(db, "accounts");
    const other = await staff(db, "temple_staff");
    const input = { titleHi: "गौ-सेवा", titleEn: "Gau seva", whereHi: "गौशाला", whereEn: "The cowshed", position: "2" };
    await assert.rejects(createPurpose(db, other, input, meta()), ForbiddenError);
    const { row } = await createPurpose(db, acc, input, meta());
    assert.equal(row.active, false, "starts switched off");
    assert.deepEqual(await listActivePurposes(db), []);
    await assert.rejects(createPurpose(db, acc, { ...input, titleHi: "\u202Eउल्टा" }, meta()), InputError, "bidi override refused");
    await assert.rejects(createPurpose(db, acc, { ...input, whereEn: "" }, meta()), InputError);
    await setPurposeActive(db, acc, row.id, true, meta());
    assert.equal((await listActivePurposes(db)).length, 1);
    await archivePurpose(db, acc, row.id, meta());
    assert.deepEqual(await listActivePurposes(db), [], "archived = gone from the form");
    const actions = (await db.select().from(auditLog)).map((a) => a.action).sort();
    assert.deepEqual(actions, ["daan.purpose.activated", "daan.purpose.archived", "daan.purpose.created"]);
  } finally {
    await close();
  }
});

// ───────────────────────────── pricing ─────────────────────────────

test("pricing: the donor's amount within limits, one unit, a live purpose, the declaration, 80G only from the trust", async () => {
  const { db, close } = await freshDb();
  try {
    const { purpose } = await setup(db);
    const q = (det, catalog = catalog80G, qty = 1, ref = purpose.id) => quoteBasket(db, catalog, { lines: [{ kind: "daan", ref, qty, details: det }] }, T0);
    const ok = await q(details());
    assert.equal(ok.totalPaise, 110000);
    assert.equal(ok.needsAddress, false);
    assert.equal((await q(details({ rupees: "1,100.50" }))).totalPaise, 110050);
    for (const bad of ["0", "0.99", "500001", "abc", "-5", "1e3"]) await assert.rejects(q(details({ rupees: bad })), InputError, `amount ${bad}`);
    await assert.rejects(q(details(), catalog80G, 2), InputError, "qty must be 1");
    await assert.rejects(q(details(), catalog80G, 1, "00000000-0000-0000-0000-000000000000"), InputError, "unknown purpose");
    await assert.rejects(q({ ...details(), declaration: false }), InputError, "declaration is required");
    await assert.rejects(q({ ...details(), unitPaise: 1 }), InputError, "unknown fields are refused (no client price)");
    await assert.rejects(q(details({ name: "<script>" })), InputError);
    await assert.rejects(q(details({ name: "" })), InputError, "a name unless anonymous");
    assert.equal((await q(details({ anonymous: true, name: null }))).totalPaise, 110000);
    // 80G
    await assert.rejects(q(details({ want80G: true, pan: "ABCDE1234F" }), catalogNo80G), InputError, "no 80G unless the trust has it");
    await assert.rejects(q(details({ want80G: true, pan: "ABCDE12345" })), InputError, "bad PAN");
    await assert.rejects(q(details({ want80G: true, pan: "ABCDE1234F", anonymous: true, name: null })), InputError, "anonymous can't be 80G");
    assert.equal((await q(details({ want80G: true, pan: "abcde1234f" }))).needsAddress, true, "80G needs an address");
    // A switched-off purpose can't be paid.
    const acc = await staff(db, "accounts", "acc2@example.org");
    await setPurposeActive(db, acc, purpose.id, false, meta());
    await assert.rejects(q(details()), InputError);
  } finally {
    await close();
  }
});

test("checkout: the PAN is sealed in the stored line, never plain; 80G needs the address", async () => {
  const { db, close } = await freshDb();
  try {
    const { purpose } = await setup(db);
    const d = await devotee(db);
    await assert.rejects(startCheckout(db, catalog80G, d.id, { lines: [{ kind: "daan", ref: purpose.id, qty: 1, details: details({ want80G: true, pan: "ABCDE1234F" }) }], idempotencyKey: idem() }, cmeta()), InputError);
    const c = await startCheckout(db, catalog80G, d.id, { lines: [{ kind: "daan", ref: purpose.id, qty: 1, details: details({ want80G: true, pan: "ABCDE1234F" }) }], address, idempotencyKey: idem() }, cmeta());
    const [line] = await db.select().from(checkoutLines).where(eq(checkoutLines.checkoutId, c.id));
    const raw = JSON.stringify(line.details);
    assert.ok(!raw.includes("ABCDE1234F"), "no plain PAN in the line");
    assert.equal(open(line.details.panSealed, key), "ABCDE1234F");
    assert.equal(line.details.panLast4, "234F");
  } finally {
    await close();
  }
});

// ───────────────────────────── payment → receipt ─────────────────────────────

test("payment → receipt: serial, receipt no., trust snapshot, details moved off the line, receipt message queued", async () => {
  const { db, close } = await freshDb();
  try {
    const { purpose } = await setup(db);
    const d = await devotee(db);
    const { checkout, result } = await donate(db, d, purpose, { extra: { want80G: true, pan: "ABCDE1234F", dedication: "Late Smt. Krishna Devi" }, withAddress: true });
    assert.equal(result, "paid");
    const [r] = await db.select().from(donations).where(eq(donations.checkoutId, checkout.id));
    assert.equal(r.receiptNo, "DN/2026-27/000001");
    assert.equal(r.amountPaise, 110000);
    assert.equal(r.is80G, true);
    assert.equal(r.panLast4, "234F");
    assert.deepEqual(r.address, address);
    assert.equal(r.trust.urn80G, trust.urn80G);
    assert.equal(r.dedication, "Late Smt. Krishna Devi");
    const [line] = await db.select().from(checkoutLines).where(eq(checkoutLines.checkoutId, checkout.id));
    assert.deepEqual(Object.keys(line.details).sort(), ["donationId", "purposeId"], "the donor's details left the line");
    const queued = await db.select().from(jobs).where(eq(jobs.kind, "notify.receipt"));
    assert.equal(queued.length, 1);
    // A second donation: next serial. Non-80G: no PAN, no address, no URN on it.
    const second = await donate(db, d, purpose, { extra: { anonymous: true, name: null } });
    const [r2] = await db.select().from(donations).where(eq(donations.checkoutId, second.checkout.id));
    assert.equal(r2.serial, 2);
    assert.equal(r2.donorName, null);
    assert.equal(r2.is80G, false);
    assert.equal(r2.trust.urn80G, null);
    assert.equal(r2.panSealed, null);
  } finally {
    await close();
  }
});

test("foreign source (DAAN-13): an international or unmarked payment gets no receipt and is refunded", async () => {
  const { db, close } = await freshDb();
  try {
    const { purpose } = await setup(db);
    const d = await devotee(db);
    for (const international of [true, null, undefined]) {
      const { checkout, result } = await donate(db, d, purpose, { international });
      assert.equal(result, "paid");
      assert.equal((await db.select().from(donations).where(eq(donations.checkoutId, checkout.id))).length, 0, `no receipt for international=${international}`);
      const [line] = await db.select().from(checkoutLines).where(eq(checkoutLines.checkoutId, checkout.id));
      assert.equal(line.status, "refund_pending");
      const [rf] = await db.select().from(refunds).where(eq(refunds.lineId, line.id));
      assert.equal(rf.reason, "foreign_source_no_fcra");
      assert.equal(rf.amountPaise, 110000);
    }
    assert.equal((await db.select().from(receiptSeries)).length, 0, "no serial was used");
  } finally {
    await close();
  }
});

test("puja and other lines never get a receipt or 80G text", async () => {
  const { db, close } = await freshDb();
  try {
    await setup(db);
    const text = readFileSync(new URL("../content/commerce/seva-text.ts", import.meta.url), "utf8").replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
    assert.ok(!/80G/.test(text), "no 80G in the seva copy");
    const flow = readFileSync(new URL("../components/seva/booking-flow.tsx", import.meta.url), "utf8");
    assert.match(flow, /has80G: false/, "the seva summary forces 80G off");
    assert.equal((await db.select().from(donations)).length, 0);
  } finally {
    await close();
  }
});

// ───────────────────────────── serials (DoD) ─────────────────────────────

test("DoD: 1,000 donations give 1,000 consecutive serials, no gaps, no duplicates; a rollback gives the number back", async () => {
  const { db, close } = await freshDb();
  try {
    const { purpose } = await setup(db);
    const donors = await Promise.all(Array.from({ length: 10 }, () => devotee(db)));
    const results = await Promise.all(Array.from({ length: 1000 }, (_, i) => donate(db, donors[i % 10], purpose, { extra: { rupees: String(101 + (i % 7)) } })));
    assert.ok(results.every((r) => r.result === "paid"));
    const serials = (await db.select({ s: donations.serial }).from(donations)).map((r) => r.s).sort((a, b) => a - b);
    assert.equal(serials.length, 1000);
    assert.equal(new Set(serials).size, 1000, "no duplicates");
    serials.forEach((s, i) => assert.equal(s, i + 1, "no gaps"));
    // A transaction that took a serial and then failed leaves no hole.
    await assert.rejects(
      db.transaction(async (tx) => {
        assert.equal(await nextSerial(tx, "2026-27"), 1001);
        throw new Error("boom");
      }),
      /boom/,
    );
    const next = await donate(db, donors[0], purpose);
    const [r] = await db.select().from(donations).where(eq(donations.checkoutId, next.checkout.id));
    assert.equal(r.serial, 1001);
  } finally {
    await close();
  }
});

test("serials restart at 1 in a new financial year (IST midnight, 1 April)", async () => {
  const { db, close } = await freshDb();
  try {
    const { purpose } = await setup(db);
    const d = await devotee(db);
    const late = await donate(db, d, purpose, { now: new Date("2027-03-31T18:29:00Z") });
    const early = await donate(db, d, purpose, { now: new Date("2027-03-31T18:31:00Z") });
    const [a] = await db.select().from(donations).where(eq(donations.checkoutId, late.checkout.id));
    const [b] = await db.select().from(donations).where(eq(donations.checkoutId, early.checkout.id));
    assert.equal(a.receiptNo, "DN/2026-27/000001");
    assert.equal(b.receiptNo, "DN/2027-28/000001");
  } finally {
    await close();
  }
});

// ───────────────────────────── guards ─────────────────────────────

test("DB guards: receipts and reversals are append-only; the counter only moves up by one", async () => {
  const { db, close } = await freshDb();
  try {
    const { purpose, acc } = await setup(db);
    const d = await devotee(db);
    const { checkout } = await donate(db, d, purpose);
    const [r] = await db.select().from(donations).where(eq(donations.checkoutId, checkout.id));
    await assert.rejects(db.execute(sql`update donations set amount_paise = 1 where id = ${r.id}`), dbError(/append-only/i));
    await assert.rejects(db.execute(sql`delete from donations where id = ${r.id}`), dbError(/append-only/i));
    await assert.rejects(db.execute(sql`update receipt_series set last = last + 2`), dbError(/move up by one/));
    await assert.rejects(db.execute(sql`update receipt_series set last = last - 1`), dbError(/move up by one/));
    await assert.rejects(db.execute(sql`delete from receipt_series`), dbError(/never deleted/));
    await cancelReceipt(db, acc, r.id, "Wrong purpose chosen", meta());
    await assert.rejects(db.execute(sql`delete from receipt_cancellations`), dbError(/append-only/i));
    await assert.rejects(db.execute(sql`insert into donations (fy, serial, receipt_no, devotee_id, checkout_id, line_id, payment_id, purpose_id, purpose_hi, purpose_en, amount_paise, donor_name, anonymous, trust, gateway_payment_id, declared_indian) select fy, 99, 'X', devotee_id, checkout_id, gen_random_uuid(), payment_id, purpose_id, 'a', 'b', 100, 'n', false, trust, 'p', false from donations limit 1`), dbError(/donations_declared|foreign key|violates/));
  } finally {
    await close();
  }
});

// ───────────────────────────── cancellation, refunds ─────────────────────────────

test("receipt cancellation: accounts with a reason, once, audited; totals drop; refunds reverse automatically", async () => {
  const { db, close } = await freshDb();
  try {
    const { purpose, acc } = await setup(db);
    const pujari = await staff(db, "pujari");
    const d = await devotee(db);
    const a = await donate(db, d, purpose);
    const b = await donate(db, d, purpose, { extra: { rupees: "501" } });
    const [ra] = await db.select().from(donations).where(eq(donations.checkoutId, a.checkout.id));
    const [rb] = await db.select().from(donations).where(eq(donations.checkoutId, b.checkout.id));
    await assert.rejects(cancelReceipt(db, pujari, ra.id, "Wrong purpose chosen", meta()), ForbiddenError);
    await assert.rejects(cancelReceipt(db, acc, ra.id, "no", meta()), InputError, "a real reason");
    const res = await cancelReceipt(db, acc, ra.id, "Wrong purpose chosen", meta());
    assert.equal(res.receiptNo, "DN/2026-27/000001");
    await assert.rejects(cancelReceipt(db, acc, ra.id, "Again please", meta()), InputError, "already cancelled");
    const [total] = await fundTotals(db, acc, "2026-27");
    assert.equal(total.totalPaise, 50100);
    assert.equal(total.cancelled, 1);
    assert.equal((await db.select().from(auditLog).where(eq(auditLog.action, "receipt.cancelled"))).length, 1);
    // A processed gateway refund of the other line reverses its receipt (idempotent).
    const [line] = await db.select().from(checkoutLines).where(eq(checkoutLines.id, rb.lineId));
    const [pay] = await db.select().from(payments).where(eq(payments.checkoutId, line.checkoutId));
    await db.update(checkoutLines).set({ status: "refund_pending" }).where(eq(checkoutLines.id, line.id));
    const [rf] = await db.insert(refunds).values({ paymentId: pay.id, lineId: line.id, amountPaise: line.amountPaise, reason: "office", gatewayRefundId: "rfnd_test1" }).returning();
    for (const id of ["e1", "e2"]) await handleGatewayEvent(db, { eventId: id, type: "refund.processed", refund: { id: "rfnd_test1", paymentId: "x", refundId: rf.id } }, T0);
    const rev = await db.select().from(receiptCancellations).where(eq(receiptCancellations.donationId, rb.id));
    assert.equal(rev.length, 1);
    assert.equal(rev[0].kind, "refund");
    assert.equal((await fundTotals(db, acc, "2026-27"))[0].totalPaise, 0);
  } finally {
    await close();
  }
});

// ───────────────────────────── ledger, exports, links ─────────────────────────────

test("ledger and exports: masked PAN on screen, full PAN only in the audited 10BD export, by permission", async () => {
  const { db, close } = await freshDb();
  try {
    const { purpose, acc } = await setup(db);
    const pujari = await staff(db, "pujari");
    const d = await devotee(db);
    await donate(db, d, purpose, { extra: { want80G: true, pan: "ABCDE1234F", name: "-Ramesh Kumar" }, withAddress: true });
    await donate(db, d, purpose, { extra: { anonymous: true, name: null } });
    await assert.rejects(ledger(db, pujari, { fy: "2026-27" }), ForbiddenError);
    const rows = await ledger(db, acc, { fy: "2026-27" });
    assert.equal(rows.length, 2);
    assert.ok(rows.every((r) => r.panSealed === null));
    assert.equal(rows.find((r) => r.is80G).pan, "XXXXXX234F");
    await assert.rejects(exportCsv(db, pujari, "10bd", "2026-27", key, meta()), ForbiddenError);
    const tenbd = await exportCsv(db, acc, "10bd", "2026-27", key, meta());
    assert.match(tenbd, /ABCDE1234F/, "full PAN in the 10BD data");
    assert.equal(tenbd.trim().split("\r\n").length, 2, "only the 80G receipt");
    assert.match(tenbd, /,'-Ramesh Kumar,/, "a leading - is neutralised (CSV injection)");
    const all = await exportCsv(db, acc, "ledger", "2026-27", key, meta());
    assert.ok(!all.includes("ABCDE1234F"), "the ledger CSV has no full PAN");
    assert.equal((await db.select().from(auditLog).where(sql`${auditLog.action} like 'ledger.export.%'`)).length, 2);
  } finally {
    await close();
  }
});

test("receipt links: signed, expiring, tamper-proof; the account shows only the donor's own receipts", async () => {
  const { db, close } = await freshDb();
  try {
    const { purpose } = await setup(db);
    const d = await devotee(db);
    const other = await devotee(db);
    const { checkout } = await donate(db, d, purpose);
    const [r] = await db.select().from(donations).where(eq(donations.checkoutId, checkout.id));
    const token = receiptToken(key, r.id, new Date(T0.getTime() + 1000));
    assert.equal(checkReceiptToken(key, token, T0), r.id);
    assert.equal(checkReceiptToken(key, token, new Date(T0.getTime() + 2000)), null, "expired");
    assert.equal(checkReceiptToken(randomBytes(32), token, T0), null, "other key");
    assert.equal(checkReceiptToken(key, token.replace(/.$/, (c) => (c === "A" ? "B" : "A")), T0), null, "tampered");
    assert.equal(checkReceiptToken(key, `${r.id}.9999999999.x`, T0), null);
    assert.equal((await ownDonation(db, other.id, r.id)), null, "IDOR: someone else's receipt");
    assert.equal((await ownDonation(db, d.id, r.id))?.id, r.id);
    assert.equal((await listOwnDonations(db, other.id)).length, 0);
  } finally {
    await close();
  }
});

// ───────────────────────────── PDF ─────────────────────────────

const fontDir = new URL("../assets/fonts/mukta/", import.meta.url);
const shapers = () => ({ regular: createShaper(readFileSync(new URL("Mukta-Regular.ttf", fontDir))), bold: createShaper(readFileSync(new URL("Mukta-Bold.ttf", fontDir))) });
const fixture = {
  receiptNo: "DN/2026-27/000123",
  createdAt: new Date("2026-12-20T06:30:00Z"),
  purposeHi: "भंडारा",
  purposeEn: "Bhandara",
  amountPaise: 110050,
  donorName: "क्षितिज द्विवेदी",
  anonymous: false,
  dedication: "स्व. श्रीमती कृष्णा देवी",
  is80G: true,
  panLast4: "234F",
  address: { name: "क्षितिज द्विवेदी", line1: "12, परीक्षण मार्ग", city: "प्रयागराज", state: "उत्तर प्रदेश", pincode: "211001" },
  trust,
  method: "upi",
  gatewayPaymentId: "pay_TEST000000001",
  cancelledAt: null,
  cancelReason: null,
};

test("receipt PDF: layout matches the golden file; 80G text only on 80G receipts; the PDF is deterministic", async () => {
  const f = shapers();
  const layout = layoutReceipt(fixture, f.regular.width);
  const golden = new URL("./golden/receipt-layout.json", import.meta.url);
  const round = (l) => ({ runs: l.runs.map((r) => ({ ...r, x: Math.round(r.x * 10) / 10, y: Math.round(r.y * 10) / 10 })), rules: l.rules.map((r) => ({ ...r, y: Math.round(r.y * 10) / 10 })) });
  if (!existsSync(golden) || process.env.UPDATE_GOLDEN === "1") writeFileSync(golden, `${JSON.stringify(round(layout), null, 2)}\n`);
  assert.deepEqual(round(layout), JSON.parse(readFileSync(golden, "utf8")), "layout changed: review it, then UPDATE_GOLDEN=1");
  const texts = layout.runs.map((r) => r.text).join("\n");
  assert.match(texts, /80G/);
  assert.match(texts, /XXXXXX234F/);
  assert.ok(!texts.includes("ABCDE"), "never the full PAN");
  const plain = layoutReceipt({ ...fixture, is80G: false, panLast4: null, address: null, trust: { ...trust, urn80G: null, urn80GDate: null } }, f.regular.width).runs.map((r) => r.text).join("\n");
  assert.ok(!/80G/.test(plain), "no 80G text on a normal receipt");
  const cancelled = layoutReceipt({ ...fixture, cancelledAt: new Date("2026-12-21T06:30:00Z"), cancelReason: "wrong purpose" }, f.regular.width).runs.map((r) => r.text).join("\n");
  assert.match(cancelled, /CANCELLED/);
  const a = await renderReceiptPdf(fixture, f);
  const b = await renderReceiptPdf(fixture, f);
  assert.equal(Buffer.from(a.slice(0, 5)).toString(), "%PDF-");
  assert.ok(Buffer.from(a).equals(Buffer.from(b)), "same receipt → same bytes");
});

// ───────────────────────────── messages ─────────────────────────────

test("receipt messages: link, number and amount only; email then WhatsApp; nothing without channels", async () => {
  const { db, close } = await freshDb();
  try {
    const { purpose } = await setup(db);
    const d = await devotee(db);
    await donate(db, d, purpose, { extra: { want80G: true, pan: "ABCDE1234F", dedication: "Smt. Kamla Devi" }, withAddress: true });
    const msg = receiptMessage({ receiptNo: "DN/2026-27/000001", amountPaise: 110000, purposeHi: "भंडारा", purposeEn: "Bhandara", name: "Ramesh" }, "https://example.invalid/daan/rasid/t", "https://example.invalid/khata/daan", "Temple");
    assert.ok(!/ABCDE|234F|Kamla|Test Road/.test(msg.text + msg.params.join(" ")), "no PAN, address or dedication");
    assert.equal(await runDueJobs(db, receiptJobs(db, key, { email: null, whatsapp: null }, { url: "https://example.invalid", templeName: "T" }), T0).then((r) => r.failed), 1, "no channels → fails, retries later");
    const sent = [];
    const channels = { email: { send: async (m) => sent.push(["email", m]) }, whatsapp: { send: async (m) => sent.push(["wa", m]) } };
    const r = await runDueJobs(db, receiptJobs(db, key, channels, { url: "https://example.invalid", templeName: "T" }), new Date(T0.getTime() + 3600_000));
    assert.equal(r.ran, 1);
    assert.deepEqual(sent.map((s) => s[0]), ["email", "wa"]);
    assert.equal(sent[1][1].event, "receipt");
    assert.equal(sent[1][1].to, d.phone, "to the verified phone");
    const link = /\/daan\/rasid\/(\S+)/.exec(sent[0][1].text)[1];
    assert.ok(checkReceiptToken(key, link, T0), "the link opens the receipt");
    assert.equal((await getReceipt(db, checkReceiptToken(key, link, T0)))?.receiptNo, "DN/2026-27/000001");
  } finally {
    await close();
  }
});

// ───────────────────────────── reconciliation ─────────────────────────────

test("reconciliation: settlement lines stored once; unsettled, unknown and mismatched payments surface", async () => {
  const { db, close } = await freshDb();
  try {
    const { purpose, acc } = await setup(db);
    const d = await devotee(db);
    await donate(db, d, purpose);
    await donate(db, d, purpose, { extra: { rupees: "501" } });
    const pays = await db.select().from(payments);
    const line = (p, amount) => ({ type: "payment", entityId: p, paymentId: p, orderId: null, settlementId: "setl_1", utr: "UTR1", amountPaise: amount, feePaise: 200, taxPaise: 36, settledAt: T0 });
    const source = { report: async (_day, page) => (page.skip === 0 ? [line(pays[0].gatewayPaymentId, pays[0].amountPaise), line("pay_unknown123", 5000), line(pays[1].gatewayPaymentId, 1)] : []) };
    await runDueJobs(db, {}, T0);
    const { enqueue } = await import("../server/commerce/jobs.ts");
    await enqueue(db, "settlement.fetch", { day: "2027-01-12" }, { dedupeKey: "settle:2027-01-12" });
    assert.equal((await runDueJobs(db, settlementJobs(db, source), T0)).ran, 1);
    assert.equal(await recordSettlementLines(db, "2027-01-12", [line(pays[0].gatewayPaymentId, pays[0].amountPaise)]), 0, "re-fetch is a no-op");
    await assert.rejects(reconSummary(db, await staff(db, "pujari"), T0), ForbiddenError);
    const later = new Date(T0.getTime() + 10 * 86400e3);
    const s = await reconSummary(db, acc, later);
    assert.deepEqual(s.unknown.map((u) => u.entityId), ["pay_unknown123"]);
    assert.deepEqual(s.mismatched.map((m) => m.entityId), [pays[1].gatewayPaymentId]);
    assert.equal(s.unsettled.length, 0, "both payments have a settlement line");
    assert.equal(s.totals.lines, 3);
  } finally {
    await close();
  }
});

test("permissions: donations powers belong to accounts and admin only", () => {
  for (const action of ["daan.manage", "ledger.view", "ledger.export", "receipt.cancel"]) {
    assert.equal(can("accounts", action), true, action);
    assert.equal(can("admin", action), true, action);
    for (const role of ["content_editor", "temple_staff", "seva_manager", "prasad_manager", "pujari"]) assert.equal(can(role, action), false, `${role} ${action}`);
  }
});
