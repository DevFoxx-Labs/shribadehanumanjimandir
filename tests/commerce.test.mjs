// Run: pnpm test. Phase D on a throwaway in-memory PGlite: money in paise, phone OTP + consent
// ledger, server-side pricing, capacity holds, idempotency, the webhook as the source of truth,
// partial refunds, the outbox and retention. A fake gateway and a fixture catalogue stand in for
// Razorpay and the Phase E/F/G catalogues.
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { test } from "node:test";
import { eq, sql } from "drizzle-orm";
import { formatPaise, lineAmount, parseRupees } from "../lib/money.ts";
import { InputError } from "../server/services/operations.ts";
import { openDb } from "../server/db/client.ts";
import { runMigrations } from "../server/db/migrate.ts";
import { capacityPools, checkoutLines, checkouts, consentRecords, devotees, jobs, otpChallenges, payments, refunds } from "../server/db/schema.ts";
import { consentHistory, hasConsent, setOptionalConsent } from "../server/devotee/consent.ts";
import { requestOtp, verifyOtp } from "../server/devotee/otp.ts";
import { normalisePhone } from "../server/devotee/phone.ts";
import { readDevoteeSession } from "../server/devotee/sessions.ts";
import { ensurePool } from "../server/commerce/capacity.ts";
import { makeCatalog } from "../server/commerce/catalog.ts";
import { ensureGatewayOrder, getOwnCheckout, quoteBasket, SoldOutError, startCheckout } from "../server/commerce/checkout.ts";
import { runDueJobs } from "../server/commerce/jobs.ts";
import { expireCheckouts, handleGatewayEvent as handleWithModules, purgeExpired, refundJobs } from "../server/commerce/payments.ts";

// These tests cover the generic payment flow with fixture lines, so no module fulfils them
// (the seva and daan fulfilers have their own tests in seva/daan.test.mjs).
const handleGatewayEvent = (db, event, now) => handleWithModules(db, event, now, { fulfilers: {}, finalisers: [] });

const key = randomBytes(32);
const T0 = new Date("2027-01-10T04:00:00Z");
const at = (ms) => new Date(T0.getTime() + ms);
const meta = (now = T0) => ({ ipMasked: "10.0.0.0", userAgent: "test", now, noticeVersion: "terms@1.1;privacy@1.2" });
const PHONE = "+919812345610";

async function freshDb() {
  const handle = await openDb("pglite:memory", { production: false });
  await runMigrations(handle);
  return handle;
}

/** Captures the codes "sent" by SMS. */
function fakeSender() {
  const sent = [];
  return { sent, send: async (phone, code) => void sent.push({ phone, code }) };
}

/** In-memory stand-in for Razorpay. `timeoutAfterRefund` simulates a refund that succeeded but whose reply was lost. */
function fakeGateway({ timeoutAfterRefund = false } = {}) {
  let n = 0;
  const orders = [];
  const refundsMade = [];
  return {
    name: "razorpay",
    orders,
    refundsMade,
    async createOrder(o) {
      const id = `order_${++n}`;
      orders.push({ id, ...o });
      return { id };
    },
    async refund(r) {
      const id = `rfnd_${++n}`;
      refundsMade.push({ id, ...r });
      if (timeoutAfterRefund && refundsMade.length === 1) throw new Error("timeout");
      return { id };
    },
    async findRefund({ refundId }) {
      const r = refundsMade.find((x) => x.notes.refund_id === refundId);
      return r ? { id: r.id } : null;
    },
  };
}

/** Fixture catalogue: a slot-limited seva and a free-amount daan (bounds checked on the server). */
const SEVA = { chola: { hi: "चोला", en: "Chola", paise: 1100_00, pool: "seva:chola:sat" } };
const catalog = makeCatalog([
  {
    kind: "prasad",
    async price(_db, line) {
      const item = SEVA[line.ref];
      if (!item) throw new InputError("ref", "unavailable");
      return { kind: "prasad", ref: line.ref, titleHi: item.hi, titleEn: item.en, unitPaise: item.paise, qty: line.qty, poolKey: item.pool, needsAddress: false, details: null };
    },
  },
  {
    kind: "daan",
    async price(_db, line) {
      const amount = parseRupees(line.details?.rupees);
      if (amount === null || amount < 1_00 || amount > 1_00_000_00) throw new InputError("rupees", "invalid");
      return { kind: "daan", ref: line.ref, titleHi: "दान", titleEn: "Donation", unitPaise: amount, qty: line.qty, poolKey: null, needsAddress: line.details?.receipt80g === true, details: { rupees: amount / 100 } };
    },
  },
]);

async function signedIn(db, phone = PHONE) {
  const sender = fakeSender();
  const r = await requestOtp(db, { phone }, sender, key, meta());
  assert.equal(r.ok, true);
  const v = await verifyOtp(db, { phone, code: sender.sent.at(-1).code }, key, meta());
  assert.equal(v.ok, true);
  return v.devotee;
}

const idem = () => randomBytes(12).toString("base64url");
const captured = (eventId, orderId, amountPaise, id = `pay_${eventId}`) => ({ eventId, type: "payment.captured", payment: { id, orderId, amountPaise, currency: "INR", method: "upi" } });

// ───────────────────────────── money and phone ─────────────────────────────

test("money: paise only, parsed without floats, formatted the Indian way", () => {
  assert.equal(parseRupees("501"), 501_00);
  assert.equal(parseRupees("1,001.5"), 1001_50);
  assert.equal(parseRupees("0.10"), 10);
  for (const bad of ["", "-5", "1e3", "1.234", "abc", "12.", " ", "Infinity"]) assert.equal(parseRupees(bad), null, bad);
  assert.equal(formatPaise(1_23_456_00), "₹1,23,456");
  assert.equal(formatPaise(250_50), "₹250.50");
  assert.throws(() => lineAmount(10.5, 1));
  assert.throws(() => lineAmount(100, 0));
});

test("phone: Indian mobiles only, normalised to +91", () => {
  assert.equal(normalisePhone("98123 45610"), PHONE);
  assert.equal(normalisePhone("+91-9812345610"), PHONE);
  assert.equal(normalisePhone("09812345610"), PHONE);
  for (const bad of ["5812345610", "+1 415 555 0100", "98123", "", null]) assert.equal(normalisePhone(bad), null);
});

// ───────────────────────────── OTP and consent ─────────────────────────────

test("OTP: hashed, single use, 5 tries, expires; first sign-in creates the account with a ledger row", async () => {
  const { db, close } = await freshDb();
  const sender = fakeSender();
  assert.equal((await requestOtp(db, { phone: "12345" }, sender, key, meta())).reason, "invalid_phone");
  const r = await requestOtp(db, { phone: "9812345610" }, sender, key, meta());
  assert.equal(r.ok, true);
  const code = sender.sent[0].code;
  assert.match(code, /^\d{6}$/);
  const [row] = await db.select().from(otpChallenges);
  assert.notEqual(row.codeHash, code, "only a hash is stored");
  assert.doesNotMatch(row.codeHash, new RegExp(code));

  assert.equal((await verifyOtp(db, { phone: PHONE, code: "000000" === code ? "111111" : "000000" }, key, meta())).ok, false);
  const ok = await verifyOtp(db, { phone: PHONE, code }, key, meta());
  assert.equal(ok.ok, true);
  assert.equal(ok.created, true);
  assert.equal((await readDevoteeSession(db, ok.token, T0)).devotee.phone, PHONE);
  assert.equal((await verifyOtp(db, { phone: PHONE, code }, key, meta())).ok, false, "single use");

  const ledger = await db.select().from(consentRecords);
  assert.equal(ledger.length, 1);
  assert.deepEqual([ledger[0].purpose, ledger[0].status, ledger[0].method, ledger[0].noticeVersion], ["account", "granted", "signup_notice", "terms@1.1;privacy@1.2"]);

  // A second sign-in doesn't create a second account or ledger row.
  const later = at(60_000);
  await requestOtp(db, { phone: PHONE }, sender, key, meta(later));
  const again = await verifyOtp(db, { phone: PHONE, code: sender.sent.at(-1).code }, key, meta(later));
  assert.equal(again.created, false);
  assert.equal((await db.select().from(devotees)).length, 1);
  assert.equal((await db.select().from(consentRecords)).length, 1);
  await close();
});

test("OTP: 5 wrong tries burn the code; expired codes fail; resend gap and per-phone limits", async () => {
  const { db, close } = await freshDb();
  const sender = fakeSender();
  await requestOtp(db, { phone: PHONE }, sender, key, meta());
  const code = sender.sent[0].code;
  const wrong = code === "123456" ? "654321" : "123456";
  for (let i = 0; i < 5; i++) assert.equal((await verifyOtp(db, { phone: PHONE, code: wrong }, key, meta())).ok, false);
  assert.equal((await verifyOtp(db, { phone: PHONE, code }, key, meta())).ok, false, "the right code is refused after 5 wrong tries");

  assert.equal((await requestOtp(db, { phone: PHONE }, sender, key, meta(at(10_000)))).reason, "throttled", "resend gap 30 s");
  await requestOtp(db, { phone: PHONE }, sender, key, meta(at(40_000)));
  assert.equal((await verifyOtp(db, { phone: PHONE, code: sender.sent.at(-1).code }, key, meta(at(40_000 + 5 * 60_000 + 1)))).ok, false, "expired after 5 minutes");

  await requestOtp(db, { phone: PHONE }, sender, key, meta(at(80_000)));
  assert.equal((await requestOtp(db, { phone: PHONE }, sender, key, meta(at(120_000)))).reason, "throttled", "3 codes per 15 minutes per phone");
  await close();
});

test("OTP: a failed SMS send leaves no usable code", async () => {
  const { db, close } = await freshDb();
  const broken = { send: async () => Promise.reject(new Error("provider down")) };
  assert.equal((await requestOtp(db, { phone: PHONE }, broken, key, meta())).reason, "send_failed");
  const [row] = await db.select().from(otpChallenges);
  assert.ok(row.consumedAt);
  await close();
});

test("consent: optional purposes are off by default; switching writes history; the ledger is append-only", async () => {
  const { db, close } = await freshDb();
  const d = await signedIn(db);
  assert.equal(await hasConsent(db, d.id, "whatsapp_updates"), false, "off by default");
  assert.equal(await setOptionalConsent(db, d.id, "whatsapp_updates", true, meta()), true);
  assert.equal(await setOptionalConsent(db, d.id, "whatsapp_updates", true, meta()), false, "no row when nothing changes");
  assert.equal(await setOptionalConsent(db, d.id, "whatsapp_updates", false, meta(at(1000))), true);
  assert.equal(await hasConsent(db, d.id, "whatsapp_updates"), false, "withdrawal takes effect at once");
  const history = await consentHistory(db, d.id);
  assert.deepEqual(history.map((h) => `${h.purpose}:${h.status}`), ["whatsapp_updates:withdrawn", "whatsapp_updates:granted", "account:granted"]);
  await assert.rejects(setOptionalConsent(db, d.id, "account", false, meta()));
  const appendOnly = (e) => /append-only/.test(`${e?.message} ${e?.cause?.message}`);
  await assert.rejects(db.update(consentRecords).set({ status: "denied" }), appendOnly);
  await assert.rejects(db.delete(consentRecords), appendOnly);
  await close();
});

// ───────────────────────────── checkout ─────────────────────────────

test("checkout: the server prices every line; a tampered price is ignored; switched-off kinds are refused", async () => {
  const { db, close } = await freshDb();
  await ensurePool(db, SEVA.chola.pool, 10);
  const d = await signedIn(db);
  const lines = [
    { kind: "prasad", ref: "chola", qty: 2, unitPaise: 1, amountPaise: 1, price: 1 },
    { kind: "daan", ref: "bhandara", qty: 1, details: { rupees: "501" } },
  ];
  const quote = await quoteBasket(db, catalog, { lines }, T0);
  assert.equal(quote.totalPaise, 2 * 1100_00 + 501_00);
  const c = await startCheckout(db, catalog, d.id, { lines, idempotencyKey: idem() }, meta());
  assert.equal(c.totalPaise, 2 * 1100_00 + 501_00, "client price fields are ignored");

  await assert.rejects(startCheckout(db, catalog, d.id, { lines: [{ kind: "prasad", ref: "laddoo", qty: 1 }], idempotencyKey: idem() }, meta()), InputError);
  await assert.rejects(startCheckout(db, catalog, d.id, { lines: [{ kind: "daan", ref: "x", qty: 1, details: { rupees: "-1" } }], idempotencyKey: idem() }, meta()), InputError);
  await assert.rejects(startCheckout(db, catalog, d.id, { lines: [{ kind: "prasad", ref: "chola", qty: 1.5 }], idempotencyKey: idem() }, meta()), InputError);
  // An 80G daan needs an address (minimisation: otherwise none is stored).
  await assert.rejects(startCheckout(db, catalog, d.id, { lines: [{ kind: "daan", ref: "x", qty: 1, details: { rupees: "100", receipt80g: true } }], idempotencyKey: idem() }, meta()), /address|required/);
  const withAddress = await startCheckout(db, catalog, d.id, { lines: [{ kind: "daan", ref: "x", qty: 1, details: { rupees: "100", receipt80g: true } }], address: { name: "A Devotee", line1: "1 Temple Road", city: "Prayagraj", state: "UP", pincode: "211001" }, idempotencyKey: idem() }, meta());
  assert.equal(withAddress.address.pincode, "211001");

  // The checkout notice is in the ledger; the unticked WhatsApp box wrote nothing.
  const purposes = (await consentHistory(db, d.id)).map((h) => h.purpose);
  assert.ok(purposes.includes("checkout"));
  assert.equal(purposes.includes("whatsapp_updates"), false);
  await close();
});

test("checkout: a double click (same idempotency key) gives one checkout, one hold and one gateway order", async () => {
  const { db, close } = await freshDb();
  const poolId = await ensurePool(db, SEVA.chola.pool, 10);
  const d = await signedIn(db);
  const gw = fakeGateway();
  const input = { lines: [{ kind: "prasad", ref: "chola", qty: 1 }], idempotencyKey: idem() };
  const [a, b] = await Promise.all([startCheckout(db, catalog, d.id, input, meta()), startCheckout(db, catalog, d.id, input, meta())]);
  assert.equal(a.id, b.id);
  const [pool] = await db.select().from(capacityPools).where(eq(capacityPools.id, poolId));
  assert.equal(pool.held, 1);
  const o1 = await ensureGatewayOrder(db, gw, d.id, a.id, T0);
  const o2 = await ensureGatewayOrder(db, gw, d.id, a.id, T0);
  assert.equal(o1.orderId, o2.orderId);
  assert.equal(gw.orders.length, 1);
  assert.equal(gw.orders[0].amountPaise, 1100_00);
  // Another devotee can't see or pay this checkout.
  const other = await signedIn(db, "+919812345611");
  assert.equal(await getOwnCheckout(db, other.id, a.id), null);
  await assert.rejects(ensureGatewayOrder(db, gw, other.id, a.id, T0), InputError);
  await close();
});

test("capacity race: 100 parallel checkouts for 10 places → exactly 10 holds, the rest sold out", async () => {
  const { db, close } = await freshDb();
  const poolId = await ensurePool(db, SEVA.chola.pool, 10);
  const people = [];
  // Inserted directly: 100 OTP sign-ins from one IP would (rightly) hit the SMS throttle.
  for (let i = 0; i < 100; i++) {
    const [d] = await db.insert(devotees).values({ phone: `+9198123${String(45000 + i).padStart(5, "0")}`, phoneVerifiedAt: T0 }).returning();
    people.push(d);
  }
  const results = await Promise.allSettled(people.map((d) => startCheckout(db, catalog, d.id, { lines: [{ kind: "prasad", ref: "chola", qty: 1 }], idempotencyKey: idem() }, meta())));
  assert.equal(results.filter((r) => r.status === "fulfilled").length, 10);
  assert.ok(results.filter((r) => r.status === "rejected").every((r) => r.reason instanceof SoldOutError));
  const [pool] = await db.select().from(capacityPools).where(eq(capacityPools.id, poolId));
  assert.deepEqual([pool.held, pool.booked], [10, 0]);
  assert.equal((await db.select().from(checkouts)).length, 10, "sold-out attempts leave nothing behind");
  await close();
});

// ───────────────────────────── webhook = source of truth ─────────────────────────────

test("webhook: a mixed basket is paid once; replays and the same payment under another event are no-ops", async () => {
  const { db, close } = await freshDb();
  const poolId = await ensurePool(db, SEVA.chola.pool, 10);
  const d = await signedIn(db);
  const gw = fakeGateway();
  const c = await startCheckout(db, catalog, d.id, { lines: [{ kind: "prasad", ref: "chola", qty: 2 }, { kind: "daan", ref: "bhandara", qty: 1, details: { rupees: "501" } }], idempotencyKey: idem() }, meta());
  const { orderId, amountPaise } = await ensureGatewayOrder(db, gw, d.id, c.id, T0);

  assert.equal(await handleGatewayEvent(db, captured("evt_1", orderId, amountPaise, "pay_A"), at(1000)), "paid");
  assert.equal(await handleGatewayEvent(db, captured("evt_1", orderId, amountPaise, "pay_A"), at(2000)), "duplicate");
  assert.equal(await handleGatewayEvent(db, captured("evt_2", orderId, amountPaise, "pay_A"), at(3000)), "already_recorded");

  const own = await getOwnCheckout(db, d.id, c.id);
  assert.equal(own.checkout.status, "paid");
  assert.deepEqual(own.lines.map((l) => [l.kind, l.status, l.amountPaise]), [["prasad", "confirmed", 2200_00], ["daan", "confirmed", 501_00]]);
  assert.equal((await db.select().from(payments)).length, 1);
  const [pool] = await db.select().from(capacityPools).where(eq(capacityPools.id, poolId));
  assert.deepEqual([pool.held, pool.booked], [0, 2]);
  assert.equal((await db.select().from(refunds)).length, 0);
  const appendOnly = (e) => /append-only/.test(`${e?.message} ${e?.cause?.message}`);
  await assert.rejects(db.update(payments).set({ amountPaise: 1 }), appendOnly);
  await close();
});

test("webhook: wrong amount, a second payment and an unknown order are refunded in full", async () => {
  const { db, close } = await freshDb();
  await ensurePool(db, SEVA.chola.pool, 10);
  const d = await signedIn(db);
  const gw = fakeGateway();
  const c = await startCheckout(db, catalog, d.id, { lines: [{ kind: "prasad", ref: "chola", qty: 1 }], idempotencyKey: idem() }, meta());
  const { orderId } = await ensureGatewayOrder(db, gw, d.id, c.id, T0);

  assert.equal(await handleGatewayEvent(db, captured("e1", orderId, 1_00, "pay_low"), T0), "refunded_whole");
  assert.equal((await getOwnCheckout(db, d.id, c.id)).checkout.status, "open", "a wrong amount never marks it paid");
  assert.equal(await handleGatewayEvent(db, captured("e2", orderId, 1100_00, "pay_ok"), T0), "paid");
  assert.equal(await handleGatewayEvent(db, captured("e3", orderId, 1100_00, "pay_twice"), T0), "refunded_whole");
  assert.equal(await handleGatewayEvent(db, captured("e4", "order_unknown", 500_00, "pay_stray"), T0), "refunded_whole");

  const rs = await db.select().from(refunds);
  assert.deepEqual(rs.map((r) => r.reason).sort(), ["amount_mismatch", "duplicate_payment", "unmatched_order"]);
  assert.equal((await db.select().from(jobs)).length, 3);
  await runDueJobs(db, refundJobs(db, gw), at(1000));
  assert.equal(gw.refundsMade.length, 3);
  assert.deepEqual(gw.refundsMade.map((r) => r.amountPaise).sort((a, b) => a - b), [1_00, 500_00, 1100_00]);
  await close();
});

test("D6: paid after the hold expired and the slot sold out → only that line is refunded, automatically", async () => {
  const { db, close } = await freshDb();
  const poolId = await ensurePool(db, SEVA.chola.pool, 1);
  const late = await signedIn(db);
  const gw = fakeGateway();
  const c = await startCheckout(db, catalog, late.id, { lines: [{ kind: "prasad", ref: "chola", qty: 1 }, { kind: "daan", ref: "bhandara", qty: 1, details: { rupees: "251" } }], idempotencyKey: idem() }, meta());
  const { orderId, amountPaise } = await ensureGatewayOrder(db, gw, late.id, c.id, T0);

  // 16 minutes pass: the hold is released and someone else takes the only place.
  assert.equal(await expireCheckouts(db, at(16 * 60_000)), 1);
  const other = await signedIn(db, "+919812345699");
  await startCheckout(db, catalog, other.id, { lines: [{ kind: "prasad", ref: "chola", qty: 1 }], idempotencyKey: idem() }, meta(at(16 * 60_000)));

  // The late payment still arrives.
  assert.equal(await handleGatewayEvent(db, captured("late", orderId, amountPaise), at(17 * 60_000)), "paid");
  const own = await getOwnCheckout(db, late.id, c.id);
  assert.deepEqual(own.lines.map((l) => [l.kind, l.status]), [["prasad", "refund_pending"], ["daan", "confirmed"]]);
  const [pool] = await db.select().from(capacityPools).where(eq(capacityPools.id, poolId));
  assert.deepEqual([pool.held, pool.booked], [1, 0], "the other devotee's hold is untouched; never over capacity");

  // The refund job: the first reply is lost after the gateway refunded → the retry finds it, no second refund.
  const flaky = fakeGateway({ timeoutAfterRefund: true });
  const first = await runDueJobs(db, refundJobs(db, flaky), at(18 * 60_000));
  assert.deepEqual(first, { ran: 1, failed: 1 });
  const second = await runDueJobs(db, refundJobs(db, flaky), at(18 * 60_000 + 61 * 60_000));
  assert.deepEqual(second, { ran: 1, failed: 0 });
  assert.equal(flaky.refundsMade.length, 1, "refunded exactly once");
  assert.equal(flaky.refundsMade[0].amountPaise, 1100_00);

  const [r] = await db.select().from(refunds);
  assert.equal(await handleGatewayEvent(db, { eventId: "rf1", type: "refund.processed", refund: { id: r.gatewayRefundId, paymentId: "pay_late", refundId: r.id } }, at(19 * 60_000)), "refund_updated");
  assert.equal((await getOwnCheckout(db, late.id, c.id)).lines[0].status, "refunded");
  await close();
});

test("outbox: failures retry with backoff; unknown kinds fail; enqueue is deduplicated", async () => {
  const { db, close } = await freshDb();
  const { enqueue } = await import("../server/commerce/jobs.ts");
  await enqueue(db, "x.test", { n: 1 }, { dedupeKey: "k1" });
  await enqueue(db, "x.test", { n: 1 }, { dedupeKey: "k1" });
  await enqueue(db, "x.unknown", {});
  assert.equal((await db.select().from(jobs)).length, 2);
  let calls = 0;
  const handlers = { "x.test": async () => { if (++calls === 1) throw new Error("transient"); } };
  const now = new Date();
  assert.deepEqual(await runDueJobs(db, handlers, now), { ran: 2, failed: 2 });
  assert.deepEqual(await runDueJobs(db, handlers, now), { ran: 0, failed: 0 }, "not due again until the backoff passes");
  assert.deepEqual(await runDueJobs(db, handlers, new Date(now.getTime() + 2 * 60_000)), { ran: 2, failed: 1 });
  const [done] = await db.select().from(jobs).where(eq(jobs.kind, "x.test"));
  assert.ok(done.doneAt);
  await close();
});

test("retention: expired holds are released; old codes, dead sessions and abandoned checkouts are purged; paid ones stay", async () => {
  const { db, close } = await freshDb();
  const poolId = await ensurePool(db, SEVA.chola.pool, 5);
  const d = await signedIn(db);
  const gw = fakeGateway();
  const abandoned = await startCheckout(db, catalog, d.id, { lines: [{ kind: "prasad", ref: "chola", qty: 2 }], idempotencyKey: idem() }, meta());
  const paid = await startCheckout(db, catalog, d.id, { lines: [{ kind: "prasad", ref: "chola", qty: 1 }], idempotencyKey: idem() }, meta());
  const { orderId, amountPaise } = await ensureGatewayOrder(db, gw, d.id, paid.id, T0);
  await handleGatewayEvent(db, captured("p", orderId, amountPaise), at(60_000));

  await expireCheckouts(db, at(20 * 60_000));
  const [pool] = await db.select().from(capacityPools).where(eq(capacityPools.id, poolId));
  assert.deepEqual([pool.held, pool.booked], [0, 1]);

  const counts = await purgeExpired(db, at(31 * 24 * 60 * 60_000));
  assert.equal(counts.checkouts, 1);
  assert.ok(counts.otp >= 1);
  assert.ok(counts.sessions >= 1, "sessions past their 30-day maximum");
  const left = await db.select({ id: checkouts.id }).from(checkouts);
  assert.deepEqual(left.map((r) => r.id), [paid.id]);
  assert.equal((await db.select().from(checkoutLines).where(eq(checkoutLines.checkoutId, abandoned.id))).length, 0);
  assert.equal((await db.execute(sql`select count(*)::int as n from payments`)).rows?.[0]?.n ?? 1, 1);
  await close();
});
