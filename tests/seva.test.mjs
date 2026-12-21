// Run: pnpm test. Phase E on a throwaway in-memory PGlite: staff-made sevas and packages, the
// server-side seva price and day rules, booking on payment, the state machine (and its DB
// trigger), cancel/refund and reschedule, the worksheet, proof upload checks, signed proof and
// entry links, booking messages through the outbox, retention, and role permissions.
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { test } from "node:test";
import { eq, sql } from "drizzle-orm";
import { can, ForbiddenError } from "../server/authz.ts";
import { ensureGatewayOrder, SoldOutError, startCheckout } from "../server/commerce/checkout.ts";
import { makeCatalog } from "../server/commerce/catalog.ts";
import { runDueJobs } from "../server/commerce/jobs.ts";
import { handleGatewayEvent } from "../server/commerce/payments.ts";
import { openDb } from "../server/db/client.ts";
import { runMigrations } from "../server/db/migrate.ts";
import { bookingEvents, bookings, capacityPools, checkoutLines, devotees, jobs, proofs, refunds, staffUsers } from "../server/db/schema.ts";
import { bookingMessage, notifyJobs } from "../server/notify/booking.ts";
import { aisensySender, resendSender } from "../server/notify/providers.ts";
import { cancelBookingByStaff, cancelOwnBooking, checkInBooking, listOwnBookings, lockWorksheet, markPerformed, rescheduleOwnBooking, slaBreaches, worksheet } from "../server/seva/bookings.ts";
import { addPackage, archivePackage, createSeva, listPublicSevas, sevaAvailability, sevaCatalogEntry, setSevaPublished, updateSeva } from "../server/seva/catalog.ts";
import { completeProofUpload, issueProofLink, magicMatches, proofJobs, purgeSevaData, resolveProofLink, startProofUpload } from "../server/seva/proofs.ts";
import { candidateDays, istDay, refundFor, startsAt } from "../server/seva/rules.ts";
import { entryToken, entryTokenValid, parseEntryToken } from "../server/seva/tokens.ts";
import { InputError } from "../server/services/operations.ts";

const key = randomBytes(32);
// Sunday 10 Jan 2027, 09:30 IST.
const T0 = new Date("2027-01-10T04:00:00Z");
const HOUR = 3600_000;
const DAY = 24 * HOUR;
const at = (ms) => new Date(T0.getTime() + ms);
const meta = (now = T0) => ({ ipMasked: "10.0.0.0", now });
const cmeta = (now = T0) => ({ ipMasked: "10.0.0.0", userAgent: "test", now, noticeVersion: "terms@1.2;privacy@1.3;refund@1.2" });
const catalog = makeCatalog([sevaCatalogEntry]);
const idem = () => randomBytes(12).toString("base64url");

async function freshDb() {
  const handle = await openDb("pglite:memory", { production: false });
  await runMigrations(handle);
  return handle;
}

const dbError = (re) => (e) => re.test(`${e?.message} ${e?.cause?.message}`);

async function staff(db, role, email = `${role}@example.org`) {
  const [u] = await db.insert(staffUsers).values({ email, name: role, role, passwordHash: "not-used" }).returning();
  return { id: u.id, email, role };
}

let phoneN = 0;
async function devotee(db) {
  const [d] = await db.insert(devotees).values({ phone: `+9198765${String(10000 + ++phoneN).slice(-5)}`, phoneVerifiedAt: T0 }).returning();
  return d;
}

/** Tue + Sat at 07:00 IST, booking closes 12 h before, cancel until 24 h before with 90 % back. */
const SEVA = {
  slug: "chola-arpan",
  titleHi: "चोला अर्पण",
  titleEn: "Chola Arpan",
  summaryHi: "हनुमान जी को चोला अर्पण",
  summaryEn: "Offering of chola to Hanuman ji",
  deityHi: "श्री हनुमान जी",
  deityEn: "Shri Hanuman ji",
  whatHi: "सिंदूर और चमेली तेल से चोला चढ़ाया जाता है।",
  whatEn: "Chola of sindoor and jasmine oil is offered.",
  byHi: "मंदिर के पुजारी",
  byEn: "The temple's pujari",
  whereHi: "गर्भगृह",
  whereEn: "Sanctum",
  startTime: "07:00",
  durationMinutes: "30",
  weekdays: ["2", "6"],
  dailyCapacity: "2",
  bookingCutoffHours: "12",
  proofType: "video",
  proofSlaHours: "24",
  cancelCutoffHours: "24",
  cancelRefundPercent: "90",
};

let orderN = 0;
function fakeGateway() {
  let n = 1000 * ++orderN;
  const refundsMade = [];
  return {
    refundsMade,
    async createOrder() {
      return { id: `order_${++n}` };
    },
    async refund(r) {
      refundsMade.push(r);
      return { id: `rfnd_${++n}` };
    },
    async findRefund() {
      return null;
    },
  };
}

/** A published seva with a normal and a premium package. */
async function setup(db) {
  const mgr = await staff(db, "seva_manager");
  const { row: seva } = await createSeva(db, mgr, SEVA, [], meta());
  const { row: basic } = await addPackage(db, mgr, seva.id, { titleHi: "सामान्य", titleEn: "Standard", inclusionsHi: "चोला", inclusionsEn: "Chola", price: "1100" }, meta());
  const { row: premium } = await addPackage(db, mgr, seva.id, { titleHi: "विशेष", titleEn: "Premium", inclusionsHi: "चोला, अलग वीडियो", inclusionsEn: "Chola, own video", price: "2100", proofPerBooking: "on", popular: "on" }, meta());
  await setSevaPublished(db, mgr, seva.id, true, meta());
  return { mgr, seva, basic, premium };
}

const sankalp = (date, extra = {}) => ({ date, name: "Ramesh Kumar", family: ["Sita Devi"], gotra: "Kashyap", wish: "परिवार की कुशलता", whatsapp: "98123 45699", ...extra });

/** Checkout + signed webhook: returns the booking row. */
async function book(db, d, pkg, date, gw = fakeGateway(), now = T0) {
  const c = await startCheckout(db, catalog, d.id, { lines: [{ kind: "seva", ref: pkg.id, qty: 1, details: sankalp(date) }], idempotencyKey: idem() }, cmeta(now));
  const { orderId, amountPaise } = await ensureGatewayOrder(db, gw, d.id, c.id, now);
  assert.equal(await handleGatewayEvent(db, { eventId: `evt_${idem()}`, type: "payment.captured", payment: { id: `pay_${idem()}`, orderId, amountPaise, currency: "INR", method: "upi" } }, now), "paid");
  const [b] = await db.select().from(bookings).where(eq(bookings.checkoutId, c.id));
  return b;
}

// ───────────────────────────── rules ─────────────────────────────

test("rules: 14-day window, allowed weekdays only, days past the booking cut-off are hidden", () => {
  const rule = { startMinute: 7 * 60, weekdayMask: (1 << 2) | (1 << 6), utsavSlug: null, bookingCutoffHours: 12 };
  assert.equal(istDay(T0), "2027-01-10");
  assert.deepEqual(candidateDays(rule, T0), ["2027-01-12", "2027-01-16", "2027-01-19", "2027-01-23"]);
  // Monday 11 Jan 19:30 IST: Tuesday's 07:00 seva closed at 19:00 the evening before.
  assert.deepEqual(candidateDays(rule, new Date("2027-01-11T14:00:00Z")).slice(0, 1), ["2027-01-16"]);
  assert.equal(startsAt("2027-01-12", 420).toISOString(), "2027-01-12T01:30:00.000Z");
  // Event-linked: only the festival's live dates, inside 90 days.
  assert.deepEqual(candidateDays({ ...rule, weekdayMask: 0, utsavSlug: "hanuman-jayanti" }, T0, ["2027-03-20", "2026-12-01", "2027-09-01"]), ["2027-03-20"]);
  assert.equal(refundFor(1100_00, 90), 990_00);
  assert.equal(refundFor(333, 33), 109, "rounded down, never more than paid");
  assert.throws(() => refundFor(100, 101));
});

// ───────────────────────────── staff catalogue ─────────────────────────────

test("sevas: only seva managers create them; publishing needs a package; every change audited", async () => {
  const { db, close } = await freshDb();
  const pujari = await staff(db, "pujari");
  const mgr = await staff(db, "seva_manager");
  await assert.rejects(createSeva(db, pujari, SEVA, [], meta()), ForbiddenError);
  await assert.rejects(createSeva(db, mgr, { ...SEVA, slug: "Bad Slug" }, [], meta()), (e) => e instanceof InputError && e.field === "slug");
  await assert.rejects(createSeva(db, mgr, { ...SEVA, weekdays: [] }, [], meta()), (e) => e instanceof InputError && e.field === "weekdays");
  await assert.rejects(createSeva(db, mgr, { ...SEVA, cancelRefundPercent: "120" }, [], meta()), (e) => e.field === "cancelRefundPercent");
  await assert.rejects(createSeva(db, mgr, { ...SEVA, utsavSlug: "made-up" }, ["hanuman-jayanti"], meta()), (e) => e.field === "utsavSlug");
  await assert.rejects(createSeva(db, mgr, { ...SEVA, titleHi: "चोला\u202E" }, [], meta()), (e) => e.field === "titleHi", "bidi override refused");

  const { row } = await createSeva(db, mgr, SEVA, [], meta());
  assert.equal(row.published, false, "new sevas start unpublished");
  await assert.rejects(createSeva(db, mgr, SEVA, [], meta()), (e) => e.field === "slug");
  await assert.rejects(setSevaPublished(db, mgr, row.id, true, meta()), (e) => e.field === "packages");
  await assert.rejects(addPackage(db, mgr, row.id, { titleHi: "a", titleEn: "a", inclusionsHi: "a", inclusionsEn: "a", price: "11.005" }, meta()), (e) => e.field === "price");
  const { row: p } = await addPackage(db, mgr, row.id, { titleHi: "सामान्य", titleEn: "Standard", inclusionsHi: "चोला", inclusionsEn: "Chola", price: "1,100.50" }, meta());
  assert.equal(p.pricePaise, 1100_50);
  await setSevaPublished(db, mgr, row.id, true, meta());
  assert.equal((await listPublicSevas(db)).length, 1);
  await archivePackage(db, mgr, p.id, meta());
  assert.equal((await listPublicSevas(db)).length, 0, "archiving the last package unpublishes the seva");
  const [{ n }] = await db.execute(sql`select count(*)::int as n from audit_log where entity in ('seva', 'seva_package')`).then((r) => r.rows ?? r);
  assert.equal(n, 4, "created, package added, published, package archived");
  await close();
});

// ───────────────────────────── pricing and tampering ─────────────────────────────

test("seva price: from the package only; wrong day, past cut-off, qty, bad sankalp all refused", async () => {
  const { db, close } = await freshDb();
  const { basic } = await setup(db);
  const price = (details, extra = {}) => sevaCatalogEntry.price(db, { kind: "seva", ref: basic.id, qty: 1, details, ...extra }, T0);
  const ok = await price(sankalp("2027-01-12"));
  assert.equal(ok.unitPaise, 1100_00);
  assert.equal(ok.poolKey.endsWith(":2027-01-12"), true);
  assert.equal(ok.details.cancelRefundPercent, 90, "the cancellation rule travels with the line");
  for (const [details, extra, field] of [
    [sankalp("2027-01-13"), {}, "details.date"], // Wednesday: not an allowed day
    [sankalp("2027-02-23"), {}, "details.date"], // beyond 14 days
    [sankalp("2027-01-12"), { qty: 2 }, "ref"],
    [sankalp("2027-01-12", { whatsapp: "12345" }), {}, "details.whatsapp"],
    [sankalp("2027-01-12", { family: ["a1", "b1", "c1", "d1", "e1", "f1"] }), {}, "details.family"],
    [sankalp("2027-01-12", { wish: "x".repeat(201) }), {}, "details.wish"],
    [sankalp("2027-01-12", { name: "<script>" }), {}, "details.name"],
    [sankalp("2027-01-12"), { ref: "00000000-0000-4000-8000-000000000000" }, "ref"],
  ]) {
    await assert.rejects(price(details, extra), (e) => e instanceof InputError && e.field.startsWith(field), JSON.stringify(extra) + field);
  }
  // Monday evening after 19:00 IST: Tuesday's seva no longer bookable.
  await assert.rejects(sevaCatalogEntry.price(db, { kind: "seva", ref: basic.id, qty: 1, details: sankalp("2027-01-12") }, new Date("2027-01-11T14:00:00Z")), (e) => e.field === "details.date");
  await close();
});

// ───────────────────────────── payment → booking ─────────────────────────────

test("payment creates the booking (confirmed), moves the sankalp off the line, queues the message; full days fill", async () => {
  const { db, close } = await freshDb();
  const { basic, seva } = await setup(db);
  const [d1, d2, d3] = [await devotee(db), await devotee(db), await devotee(db)];
  const b = await book(db, d1, basic, "2027-01-12");
  assert.equal(b.status, "confirmed");
  assert.match(b.code, /^BH-[A-HJ-NP-Z2-9]{8}$/);
  assert.equal(b.whatsapp, "+919812345699");
  assert.deepEqual(b.sankalp, { name: "Ramesh Kumar", family: ["Sita Devi"], gotra: "Kashyap", wish: "परिवार की कुशलता" });
  assert.equal(b.cancelRefundPercent, 90);
  const [line] = await db.select().from(checkoutLines).where(eq(checkoutLines.id, b.lineId));
  assert.equal(line.details.name, undefined, "one copy of the sankalp: on the booking");
  const ev = await db.select().from(bookingEvents).where(eq(bookingEvents.bookingId, b.id));
  assert.deepEqual(ev.map((e) => [e.fromStatus, e.toStatus, e.actorType]), [[null, "confirmed", "system"]]);
  const queued = await db.select().from(jobs).where(eq(jobs.kind, "notify.booking"));
  assert.equal(queued.length, 1);

  await book(db, d2, basic, "2027-01-12");
  const avail = await sevaAvailability(db, seva.id, T0);
  assert.deepEqual(avail.find((x) => x.date === "2027-01-12"), { date: "2027-01-12", left: 0 }, "shown as भर गया");
  await assert.rejects(startCheckout(db, catalog, d3.id, { lines: [{ kind: "seva", ref: basic.id, qty: 1, details: sankalp("2027-01-12") }], idempotencyKey: idem() }, cmeta()), SoldOutError);
  assert.equal((await listOwnBookings(db, d1.id)).length, 1);
  assert.equal((await listOwnBookings(db, d3.id)).length, 0);
  await close();
});

test("state machine: the DB refuses a skipped step; booking history is append-only", async () => {
  const { db, close } = await freshDb();
  const { basic } = await setup(db);
  const b = await book(db, await devotee(db), basic, "2027-01-12");
  await assert.rejects(db.update(bookings).set({ status: "proof_sent" }).where(eq(bookings.id, b.id)), dbError(/not allowed/));
  await assert.rejects(db.update(bookingEvents).set({ note: "x" }).where(eq(bookingEvents.bookingId, b.id)), dbError(/append-only/));
  await assert.rejects(db.delete(bookingEvents).where(eq(bookingEvents.bookingId, b.id)), dbError(/append-only/));
  await close();
});

// ───────────────────────────── cancel, refund, reschedule ─────────────────────────────

test("cancel: own booking before the cut-off refunds the seva's % via the job; office after; others can't", async () => {
  const { db, close } = await freshDb();
  const { basic, seva } = await setup(db);
  const [d, other] = [await devotee(db), await devotee(db)];
  const gw = fakeGateway();
  const b = await book(db, d, basic, "2027-01-16", gw);
  await assert.rejects(cancelOwnBooking(db, other.id, b.id, T0), (e) => e.field === "booking", "another devotee's booking is 'not found'");
  const r = await cancelOwnBooking(db, d.id, b.id, T0);
  assert.equal(r.refundPaise, 990_00);
  const [rf] = await db.select().from(refunds).where(eq(refunds.lineId, b.lineId));
  assert.equal(rf.amountPaise, 990_00);
  const [pool] = await db.select().from(capacityPools).where(eq(capacityPools.id, b.poolId));
  assert.equal(pool.booked, 0, "the place is free again");
  await assert.rejects(cancelOwnBooking(db, d.id, b.id, T0), InputError, "only once");

  // Refund job → gateway; refund webhook → booking refunded.
  const { refundJobs } = await import("../server/commerce/payments.ts");
  await runDueJobs(db, refundJobs(db, gw), at(1000));
  assert.equal(gw.refundsMade[0].amountPaise, 990_00);
  const [issued] = await db.select().from(refunds).where(eq(refunds.id, rf.id));
  await handleGatewayEvent(db, { eventId: "rf_ok", type: "refund.processed", refund: { id: issued.gatewayRefundId, paymentId: "x", refundId: rf.id } }, at(2000));
  const [after] = await db.select().from(bookings).where(eq(bookings.id, b.id));
  assert.equal(after.status, "refunded");

  // After the cut-off: the devotee is sent to the office; accounts can cancel with a chosen %.
  const late = await book(db, d, basic, "2027-01-12", gw);
  await assert.rejects(cancelOwnBooking(db, d.id, late.id, new Date("2027-01-11T02:00:00Z")), (e) => /cut-off/.test(e.message));
  const pujari = await staff(db, "pujari");
  const accounts = await staff(db, "accounts");
  await assert.rejects(cancelBookingByStaff(db, pujari, late.id, { refundPercent: "100", reason: "temple closed" }, meta()), ForbiddenError);
  await assert.rejects(cancelBookingByStaff(db, accounts, late.id, { refundPercent: "100", reason: "" }, meta()), (e) => e.field === "reason");
  const office = await cancelBookingByStaff(db, accounts, late.id, { refundPercent: "100", reason: "temple closed for grahan" }, meta());
  assert.equal(office.refundPaise, 1100_00);
  assert.equal(seva.cancelRefundPercent, 90);
  await close();
});

test("reschedule: once, to an open allowed day, before the cut-off; places move atomically", async () => {
  const { db, close } = await freshDb();
  const { basic } = await setup(db);
  const d = await devotee(db);
  const b = await book(db, d, basic, "2027-01-16");
  await assert.rejects(rescheduleOwnBooking(db, d.id, b.id, "2027-01-17", T0), (e) => e.field === "date", "Sunday isn't an allowed day");
  // Fill the 19th, then try to move there.
  await book(db, await devotee(db), basic, "2027-01-19");
  await book(db, await devotee(db), basic, "2027-01-19");
  await assert.rejects(rescheduleOwnBooking(db, d.id, b.id, "2027-01-19", T0), (e) => e.message === "full");
  const r = await rescheduleOwnBooking(db, d.id, b.id, "2027-01-23", T0);
  assert.equal(r.date, "2027-01-23");
  const [moved] = await db.select().from(bookings).where(eq(bookings.id, b.id));
  assert.equal(moved.startsAt.toISOString(), "2027-01-23T01:30:00.000Z");
  const pools = Object.fromEntries((await db.select().from(capacityPools)).map((p) => [p.key.slice(-10), p.booked]));
  assert.equal(pools["2027-01-16"], 0);
  assert.equal(pools["2027-01-23"], 1);
  await assert.rejects(rescheduleOwnBooking(db, d.id, moved.id, "2027-01-16", T0), (e) => /once/.test(e.message));
  await close();
});

// ───────────────────────────── worksheet, done, proof ─────────────────────────────

function fakeStorage(files = new Map()) {
  return {
    files,
    removed: [],
    async presignPut(key, type) {
      return `https://r2.example/${key}?X-Amz-Signature=abc&ct=${encodeURIComponent(type)}`;
    },
    async head(key) {
      const f = files.get(key);
      return f ? { size: f.bytes.length, contentType: f.type } : null;
    },
    async readStart(key, n) {
      return files.get(key)?.bytes.slice(0, n) ?? null;
    },
    async remove(key) {
      this.removed.push(key);
      files.delete(key);
    },
  };
}
const mp4 = () => new Uint8Array([0, 0, 0, 24, ...Buffer.from("ftypisom"), ...new Uint8Array(64)]);

test("worksheet → lock → done → batch proof (premium kept apart) → proof_sent and messages", async () => {
  const { db, close } = await freshDb();
  const { basic, premium, seva, mgr } = await setup(db);
  const pujari = await staff(db, "pujari");
  const accounts = await staff(db, "accounts");
  const a = await book(db, await devotee(db), basic, "2027-01-12");
  const p = await book(db, await devotee(db), premium, "2027-01-12");

  const ws = await worksheet(db, pujari, seva.id, "2027-01-12");
  assert.deepEqual(ws.rows.map((r) => r.sankalp.name), ["Ramesh Kumar", "Ramesh Kumar"]);
  await assert.rejects(markPerformed(db, accounts, seva.id, "2027-01-12", null, meta()), ForbiddenError);
  assert.equal((await lockWorksheet(db, pujari, seva.id, "2027-01-12", meta())).moved, 2);
  await assert.rejects(markPerformed(db, pujari, seva.id, "2027-01-12", null, meta()), (e) => /hasn't come/.test(e.message));
  const tuesday = new Date("2027-01-12T03:00:00Z");
  assert.equal((await markPerformed(db, pujari, seva.id, "2027-01-12", null, meta(tuesday))).moved, 2);

  const storage = fakeStorage();
  await assert.rejects(startProofUpload(db, pujari, storage, { sevaId: seva.id, date: "2027-01-12", contentType: "image/jpeg", sizeBytes: 1000 }, meta(tuesday)), (e) => /video/.test(e.message), "this seva's proof is a video");
  await assert.rejects(startProofUpload(db, pujari, storage, { sevaId: seva.id, date: "2027-01-12", contentType: "text/html", sizeBytes: 10 }, meta(tuesday)), (e) => e.field === "file");
  await assert.rejects(startProofUpload(db, pujari, storage, { sevaId: seva.id, date: "2027-01-12", contentType: "video/mp4", sizeBytes: 301 * 1024 * 1024 }, meta(tuesday)), (e) => e.field === "file");

  // A file that claims to be MP4 but isn't: refused and deleted.
  const bad = await startProofUpload(db, pujari, storage, { sevaId: seva.id, date: "2027-01-12", contentType: "video/mp4", sizeBytes: 100 }, meta(tuesday));
  const badKey = (await db.select().from(proofs).where(eq(proofs.id, bad.proofId)))[0].objectKey;
  storage.files.set(badKey, { type: "video/mp4", bytes: new TextEncoder().encode("<html><script>alert(1)</script></html>") });
  await assert.rejects(completeProofUpload(db, pujari, storage, bad.proofId, meta(tuesday)), (e) => e.field === "file");
  assert.deepEqual(storage.removed, [badKey]);

  const up = await startProofUpload(db, pujari, storage, { sevaId: seva.id, date: "2027-01-12", contentType: "video/mp4", sizeBytes: 88 }, meta(tuesday));
  assert.match(up.url, /^https:\/\/r2\.example\/proofs\/[A-Za-z0-9_-]{32}\.mp4\?/);
  const [row] = await db.select().from(proofs).where(eq(proofs.id, up.proofId));
  storage.files.set(row.objectKey, { type: "video/mp4", bytes: mp4() });
  assert.equal((await completeProofUpload(db, pujari, storage, up.proofId, meta(tuesday))).delivered, 1, "the premium booking waits for its own proof");
  const status = Object.fromEntries((await db.select().from(bookings)).map((b) => [b.id, b.status]));
  assert.equal(status[a.id], "proof_sent");
  assert.equal(status[p.id], "performed");
  await assert.rejects(completeProofUpload(db, pujari, storage, up.proofId, meta(tuesday)), InputError, "completes once");

  const own = await startProofUpload(db, pujari, storage, { sevaId: seva.id, date: "2027-01-12", bookingId: p.id, contentType: "video/mp4", sizeBytes: 88 }, meta(tuesday));
  storage.files.set((await db.select().from(proofs).where(eq(proofs.id, own.proofId)))[0].objectKey, { type: "video/mp4", bytes: mp4() });
  assert.equal((await completeProofUpload(db, pujari, storage, own.proofId, meta(tuesday))).delivered, 1);
  assert.equal((await db.select().from(jobs).where(eq(jobs.kind, "notify.booking"))).length, 4, "2 confirmed + 2 proof_ready");
  assert.equal(mgr.role, "seva_manager");
  await close();
});

test("proof links: 7 days, own booking only, tamper-proof, gone after 90 days; entry pass signed", async () => {
  const { db, close } = await freshDb();
  const { basic, seva } = await setup(db);
  const pujari = await staff(db, "pujari");
  const [d, other] = [await devotee(db), await devotee(db)];
  const b = await book(db, d, basic, "2027-01-12");
  const tuesday = new Date("2027-01-12T03:00:00Z");
  await markPerformed(db, pujari, seva.id, "2027-01-12", null, meta(tuesday));
  const storage = fakeStorage();
  const up = await startProofUpload(db, pujari, storage, { sevaId: seva.id, date: "2027-01-12", contentType: "video/mp4", sizeBytes: 88 }, meta(tuesday));
  storage.files.set((await db.select().from(proofs).where(eq(proofs.id, up.proofId)))[0].objectKey, { type: "video/mp4", bytes: mp4() });
  await completeProofUpload(db, pujari, storage, up.proofId, meta(tuesday));

  assert.equal(await issueProofLink(db, key, other.id, b.id, tuesday), null, "someone else's booking");
  const link = await issueProofLink(db, key, d.id, b.id, tuesday);
  assert.equal(link.expiresAt.getTime() - tuesday.getTime(), 7 * DAY);
  assert.ok(await resolveProofLink(db, key, link.token, tuesday));
  assert.equal(await resolveProofLink(db, key, link.token, new Date(tuesday.getTime() + 7 * DAY + 1000)), null, "expired");
  assert.equal(await resolveProofLink(db, key, link.token.slice(0, -1) + (link.token.endsWith("A") ? "B" : "A"), tuesday), null, "tampered");
  assert.equal(await resolveProofLink(db, randomBytes(32), link.token, tuesday), null, "another key");
  // Re-issued later: still capped at 90 days after the proof.
  const late = await issueProofLink(db, key, d.id, b.id, new Date(tuesday.getTime() + 88 * DAY));
  assert.equal(late.expiresAt.getTime(), tuesday.getTime() + 90 * DAY);
  assert.equal(await issueProofLink(db, key, d.id, b.id, new Date(tuesday.getTime() + 91 * DAY)), null);

  const pass = entryToken(key, b.id, b.code);
  assert.equal(entryTokenValid(key, b.id, parseEntryToken(pass)), true);
  assert.equal(entryTokenValid(key, b.id, parseEntryToken(`${b.code}.AAAAAAAAAAAAAAAA`)), false);
  assert.equal(parseEntryToken("BH-XXXX.abc"), null);
  await close();
});

test("check-in: only on the booking's day, once, by counter roles; it isn't a queue pass", async () => {
  const { db, close } = await freshDb();
  const { basic } = await setup(db);
  const b = await book(db, await devotee(db), basic, "2027-01-12");
  const desk = await staff(db, "temple_staff");
  const editor = await staff(db, "content_editor");
  await assert.rejects(checkInBooking(db, editor, b.code, meta()), ForbiddenError);
  await assert.rejects(checkInBooking(db, desk, b.code, meta()), (e) => /2027-01-12/.test(e.message));
  const day = new Date("2027-01-12T01:00:00Z");
  assert.equal((await checkInBooking(db, desk, b.code, meta(day))).already, false);
  assert.equal((await checkInBooking(db, desk, b.code, meta(day))).already, true);
  await close();
});

// ───────────────────────────── messages, retention, SLA ─────────────────────────────

test("messages: email first (idempotent), then WhatsApp; no keys = retry; no private sankalp in the text", async () => {
  const { db, close } = await freshDb();
  const { basic } = await setup(db);
  const d = await devotee(db);
  const c = await startCheckout(db, catalog, d.id, { lines: [{ kind: "seva", ref: basic.id, qty: 1, details: sankalp("2027-01-12") }], email: "devotee@example.org", idempotencyKey: idem() }, cmeta());
  const { orderId, amountPaise } = await ensureGatewayOrder(db, fakeGateway(), d.id, c.id, T0);
  await handleGatewayEvent(db, { eventId: "e1", type: "payment.captured", payment: { id: "pay_1", orderId, amountPaise, currency: "INR", method: "upi" } }, T0);

  const none = await runDueJobs(db, notifyJobs(db, key, { email: null, whatsapp: null }, { url: "https://example.invalid", templeName: "Temple" }), T0);
  assert.equal(none.failed, 1, "nothing sends without keys; the job retries");
  const sent = [];
  const channels = {
    email: { send: async (m) => void sent.push(["email", m]) },
    whatsapp: { send: async (m) => void sent.push(["whatsapp", m]) },
  };
  const r = await runDueJobs(db, notifyJobs(db, key, channels, { url: "https://example.invalid", templeName: "Temple" }), at(2 * HOUR));
  assert.deepEqual(r, { ran: 1, failed: 0 });
  assert.deepEqual(sent.map((s) => s[0]), ["email", "whatsapp"]);
  assert.equal(sent[0][1].to, "devotee@example.org");
  assert.equal(sent[1][1].to, "+919812345699");
  const text = sent[0][1].text;
  assert.match(text, /BH-/);
  assert.doesNotMatch(text, /Kashyap|कुशलता|Sita/, "gotra, wish and family names stay out of messages");
  assert.equal(bookingMessage("proof_ready", { code: "BH-AAAAAAAA", date: "2027-01-12", name: "R", sevaHi: "स", sevaEn: "S", packageHi: "प", packageEn: "P" }, { account: "a", proof: "https://x/seva/praman/t" }, "T").params[4], "https://x/seva/praman/t");
  await close();
});

test("providers: Resend sends an idempotency key; AiSensy skips events without a template; errors carry no body", async () => {
  const calls = [];
  const fake = (status) => async (url, init) => {
    calls.push({ url, init });
    return new Response("secret body with +919812345699", { status });
  };
  await resendSender({ apiKey: "re_test", from: "Temple <seva@example.org>" }, fake(200)).send({ to: "a@example.org", subject: "s", text: "t", idempotencyKey: "k1" });
  assert.equal(calls[0].init.headers["Idempotency-Key"], "k1");
  await assert.rejects(resendSender({ apiKey: "re_test", from: "x" }, fake(500)).send({ to: "a@example.org", subject: "s", text: "t", idempotencyKey: "k" }), (e) => e.message === "email provider 500");
  const wa = aisensySender({ apiKey: "k", campaigns: { confirmed: "seva_confirmed" } }, fake(200));
  await wa.send({ to: "+919812345699", event: "refunded", params: [], userName: "R" });
  assert.equal(calls.length, 2, "no template for 'refunded': not sent");
  await wa.send({ to: "+919812345699", event: "confirmed", params: ["a"], userName: "R" });
  assert.equal(JSON.parse(calls[2].init.body).destination, "919812345699");
});

test("retention: 90 days after the proof, sankalp + WhatsApp erased, booking closed, video deleted", async () => {
  const { db, close } = await freshDb();
  const { basic, seva } = await setup(db);
  const pujari = await staff(db, "pujari");
  const b = await book(db, await devotee(db), basic, "2027-01-12");
  const tuesday = new Date("2027-01-12T03:00:00Z");
  await markPerformed(db, pujari, seva.id, "2027-01-12", null, meta(tuesday));
  const storage = fakeStorage();
  const up = await startProofUpload(db, pujari, storage, { sevaId: seva.id, date: "2027-01-12", contentType: "video/mp4", sizeBytes: 88 }, meta(tuesday));
  const [p] = await db.select().from(proofs).where(eq(proofs.id, up.proofId));
  storage.files.set(p.objectKey, { type: "video/mp4", bytes: mp4() });
  await completeProofUpload(db, pujari, storage, up.proofId, meta(tuesday));

  assert.deepEqual(await purgeSevaData(db, new Date(tuesday.getTime() + 89 * DAY)), { proofsQueued: 0, bookingsClosed: 0, bookingsScrubbed: 0, linesScrubbed: 0 });
  const later = new Date(tuesday.getTime() + 91 * DAY);
  const r = await purgeSevaData(db, later);
  assert.equal(r.proofsQueued, 1);
  assert.equal(r.bookingsClosed, 1);
  assert.equal(r.bookingsScrubbed, 1);
  const [after] = await db.select().from(bookings).where(eq(bookings.id, b.id));
  assert.equal(after.status, "closed");
  assert.equal(after.sankalp, null);
  assert.equal(after.whatsapp, null);
  assert.equal(after.amountPaise, 1100_00, "the financial record stays");
  await runDueJobs(db, { ...proofJobs(db, storage), "notify.booking": async () => {} }, later);
  assert.deepEqual(storage.removed, [p.objectKey]);
  assert.equal((await db.select().from(proofs).where(eq(proofs.id, p.id)))[0].status, "purged");
  await close();
});

test("SLA: a booking past start + proof SLA without proof is a breach", async () => {
  const { db, close } = await freshDb();
  const { basic } = await setup(db);
  await book(db, await devotee(db), basic, "2027-01-12");
  assert.equal((await slaBreaches(db, new Date("2027-01-13T01:00:00Z"))).length, 0, "within 24 h of the start");
  assert.equal((await slaBreaches(db, new Date("2027-01-13T02:00:00Z"))).length, 1);
  await close();
});

test("permissions: who may do what with sevas and bookings", () => {
  assert.equal(can("seva_manager", "seva.manage"), true);
  assert.equal(can("pujari", "seva.manage"), false);
  assert.equal(can("pujari", "booking.perform"), true);
  assert.equal(can("pujari", "booking.cancel"), false);
  assert.equal(can("accounts", "booking.cancel"), true);
  assert.equal(can("accounts", "booking.perform"), false);
  assert.equal(can("temple_staff", "booking.checkin"), true);
  assert.equal(can("temple_staff", "booking.view"), false);
  assert.equal(can("content_editor", "booking.view"), false);
  assert.equal(magicMatches("image/jpeg", new Uint8Array([0xff, 0xd8, 0xff, 0xe0])), true);
  assert.equal(magicMatches("image/webp", new TextEncoder().encode("RIFF0000WEBPVP8 ")), true);
  assert.equal(magicMatches("image/png", new TextEncoder().encode("GIF89a")), false);
});

test("capacity edit: a lower daily limit applies to future days, never un-books anyone", async () => {
  const { db, close } = await freshDb();
  const { basic, seva, mgr } = await setup(db);
  await book(db, await devotee(db), basic, "2027-01-12");
  await book(db, await devotee(db), basic, "2027-01-12");
  await sevaCatalogEntry.price(db, { kind: "seva", ref: basic.id, qty: 1, details: sankalp("2027-01-16") }, T0); // creates the 16th's pool
  await updateSeva(db, mgr, seva.id, { ...SEVA, dailyCapacity: "1" }, [], meta());
  const pools = Object.fromEntries((await db.select().from(capacityPools)).map((p) => [p.key.slice(-10), p.capacity]));
  assert.equal(pools["2027-01-12"], 2, "two already booked: kept");
  assert.equal(pools["2027-01-16"], 1);
  await close();
});
