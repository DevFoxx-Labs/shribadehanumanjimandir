/**
 * Phase H: DPDP rights (export, correction, erasure), aarti reminders (timing, quiet hours,
 * consent per channel, push SSRF guard) and the live stream source. In-memory PGlite.
 */
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { test } from "node:test";
import { and, eq } from "drizzle-orm";
import { can } from "../server/authz.ts";
import { makeCatalog } from "../server/commerce/catalog.ts";
import { ensureGatewayOrder, startCheckout } from "../server/commerce/checkout.ts";
import { handleGatewayEvent } from "../server/commerce/payments.ts";
import { openDb } from "../server/db/client.ts";
import { runMigrations } from "../server/db/migrate.ts";
import { auditLog, consentRecords, devoteeSessions, devotees, jobs, liveSettings, prasadInvoices, prasadOrders, pushSubscriptions, staffUsers } from "../server/db/schema.ts";
import { hasConsent, setOptionalConsent } from "../server/devotee/consent.ts";
import { eraseAccount, ErasureBlocked, exportData, updateProfile } from "../server/devotee/rights.ts";
import { createDevoteeSession, readDevoteeSession } from "../server/devotee/sessions.ts";
import { embedUrl, getLive, parseYoutubeId, saveLive } from "../server/live/settings.ts";
import { createProduct, prasadCatalogEntry, replacePincodes, saveSettings, setProductPublished, setStock } from "../server/prasad/catalog.ts";
import { markDelivered, markDispatched, markPacked } from "../server/prasad/orders.ts";
import { dueAartis, inQuietHours, purgePushSubscriptions, reminderJobs, REMINDER_JOB, savePushSubscription, scheduleAartiReminders, setReminderAartis, validPushSubscription } from "../server/reminders/reminders.ts";
import { InputError } from "../server/services/operations.ts";
import { enqueue, purgeDoneJobs, runDueJobs } from "../server/commerce/jobs.ts";
import { hit, purgeThrottle } from "../server/auth/throttle.ts";
import { authThrottle } from "../server/db/schema.ts";

// Sunday 10 Jan 2027, 09:30 IST.
const T0 = new Date("2027-01-10T04:00:00Z");
const ist = (date, hhmm) => new Date(`${date}T${hhmm}:00+05:30`);
const meta = (now = T0) => ({ ipMasked: "10.0.0.0", now });
const cmeta = (now = T0) => ({ ipMasked: "10.0.0.0", userAgent: "test", now, noticeVersion: "terms@1.4;privacy@1.6;refund@1.4" });
const idem = () => randomBytes(12).toString("base64url");
const dbError = (re) => (e) => re.test(`${e?.message} ${e?.cause?.message}`);

async function freshDb() {
  const handle = await openDb("pglite:memory", { production: false });
  await runMigrations(handle);
  return handle;
}
async function staff(db, role) {
  const [u] = await db.insert(staffUsers).values({ email: `${role}@example.org`, name: role, role, passwordHash: "not-used" }).returning();
  return { id: u.id, email: u.email, role };
}
let phoneN = 0;
async function devotee(db, extra = {}) {
  const [d] = await db.insert(devotees).values({ phone: `+9197656${String(10000 + ++phoneN).slice(-5)}`, phoneVerifiedAt: T0, ...extra }).returning();
  return d;
}

const config = {
  base: { darshan: [{ id: "daily", start: "05:00", end: "22:00" }], aarti: [{ id: "mangala", time: "05:30" }, { id: "sandhya", time: "19:00" }, { id: "shayan", time: "22:00" }] },
  weekdays: [],
  dates: [{ id: "eclipse", from: "2027-01-12", to: "2027-01-12", closed: true }],
};

// A valid-looking subscription (shapes only; never sent anywhere in tests).
const p256dh = `B${"A".repeat(86)}`;
const auth = "A".repeat(22);
const sub = (endpoint) => ({ endpoint, keys: { p256dh, auth } });

// ───────────────────────────── reminders: rules ─────────────────────────────

test("quiet hours 21:30–06:00 wrap midnight", () => {
  for (const t of ["21:30", "23:59", "00:00", "05:59"]) assert.equal(inQuietHours(t), true, t);
  for (const t of ["06:00", "12:00", "21:29"]) assert.equal(inQuietHours(t), false, t);
});

test("due aartis: 15 minutes before, a 10-minute window, closures cancel, quiet hours except Mangala", () => {
  const d = "2027-01-10";
  assert.deepEqual(dueAartis(config, ist(d, "18:44")), [], "too early");
  assert.deepEqual(dueAartis(config, ist(d, "18:45")).map((a) => [a.id, a.sendAt]), [["sandhya", "18:45"]]);
  assert.deepEqual(dueAartis(config, ist(d, "18:54")).map((a) => a.id), ["sandhya"]);
  assert.deepEqual(dueAartis(config, ist(d, "18:55")), [], "window closed");
  assert.deepEqual(dueAartis(config, ist(d, "05:15")).map((a) => a.id), ["mangala"], "Mangala is sent in quiet hours (explicit choice)");
  assert.deepEqual(dueAartis(config, ist(d, "21:45")), [], "a 22:00 aarti falls in quiet hours");
  assert.deepEqual(dueAartis(config, ist("2027-01-12", "18:50")), [], "closed day: no reminders");
});

test("push endpoints: only known push services over https (SSRF guard)", () => {
  assert.ok(validPushSubscription(sub("https://fcm.googleapis.com/fcm/send/abc")));
  assert.ok(validPushSubscription(sub("https://updates.push.services.mozilla.com/wpush/v2/abc")));
  assert.ok(validPushSubscription(sub("https://web.push.apple.com/QK1abc")));
  assert.ok(validPushSubscription(sub("https://wns2-pn1p.notify.windows.com/w/?token=abc")));
  for (const bad of [
    "http://fcm.googleapis.com/fcm/send/abc",
    "https://fcm.googleapis.com:8443/x",
    "https://user:pw@fcm.googleapis.com/x",
    "https://evil.example/fcm.googleapis.com",
    "https://fcm.googleapis.com.evil.example/x",
    "https://169.254.169.254/latest/meta-data",
    "https://localhost/x",
    `https://fcm.googleapis.com/${"a".repeat(1000)}`,
  ]) {
    assert.equal(validPushSubscription(sub(bad)), null, bad);
  }
  assert.equal(validPushSubscription({ endpoint: "https://fcm.googleapis.com/x", keys: { p256dh: "short", auth } }), null);
  assert.equal(validPushSubscription({ endpoint: "https://fcm.googleapis.com/x", keys: { p256dh, auth: "bad+chars/====xxxxxxxx" } }), null);
  assert.equal(validPushSubscription(null), null);
});

// ───────────────────────────── reminders: DB ─────────────────────────────

test("reminders: choose aartis, schedule once per day, send only on consented channels, drop gone subscriptions", async () => {
  const { db, close } = await freshDb();
  try {
    const known = config.base.aarti.map((a) => a.id);
    const a = await devotee(db, { email: "a@example.org" });
    const b = await devotee(db, { email: "b@example.org" });
    await assert.rejects(setReminderAartis(db, a.id, ["mangala", "nope"], known, T0), InputError, "unknown aarti refused");
    assert.deepEqual(await setReminderAartis(db, a.id, ["sandhya", "sandhya"], known, T0), ["sandhya"]);
    await setReminderAartis(db, b.id, ["mangala"], known, T0);

    const at = ist("2027-01-10", "18:46");
    assert.equal(await scheduleAartiReminders(db, config, at), 1, "only the sandhya subscriber");
    await scheduleAartiReminders(db, config, ist("2027-01-10", "18:47"));
    const queued = await db.select().from(jobs).where(eq(jobs.kind, REMINDER_JOB));
    assert.equal(queued.length, 1, "deduplicated per devotee, aarti and day");

    const sent = { email: [], push: [] };
    let pushResult = "ok";
    const channels = {
      email: { send: async (m) => void sent.email.push(m) },
      push: { send: async (s, payload) => (sent.push.push({ s, payload }), pushResult) },
    };
    const site = { url: "https://example.invalid", templeName: "Test Mandir", labels: { sandhya: { hi: "संध्या आरती", en: "Sandhya Aarti" } }, link: "https://example.invalid/darshan" };
    const run = reminderJobs(db, channels, site)[REMINDER_JOB];
    const payload = queued[0].payload;

    await run(payload, at);
    assert.equal(sent.email.length + sent.push.length, 0, "no consent on any channel: nothing sent (optional = off by default)");

    await setOptionalConsent(db, a.id, "aarti_email", true, cmeta());
    await savePushSubscription(db, a.id, sub("https://fcm.googleapis.com/fcm/send/a1"), T0);
    await run(payload, at);
    assert.equal(sent.email.length, 1, "email consented → email");
    assert.equal(sent.push.length, 0, "push not consented → no push even with a subscription");
    assert.match(sent.email[0].text, /7:00 PM/);
    assert.ok(!/\+91|a@example/.test(sent.email[0].text), "no personal data in the message");
    assert.equal(sent.email[0].idempotencyKey, `aarti-${a.id}-2027-01-10-sandhya`, "a retry can't send the email twice");

    await setOptionalConsent(db, a.id, "aarti_push", true, cmeta());
    await setOptionalConsent(db, a.id, "aarti_email", false, cmeta());
    pushResult = "gone";
    await run(payload, at);
    assert.equal(sent.email.length, 1, "withdrawn email consent stops the next email");
    assert.equal(sent.push.length, 1);
    assert.deepEqual(JSON.parse(sent.push[0].payload).tag, "aarti-2027-01-10-sandhya");
    assert.equal((await db.select().from(pushSubscriptions)).length, 0, "404/410 from the push service removes the subscription");

    await setOptionalConsent(db, a.id, "aarti_email", true, cmeta());
    await run(payload, ist("2027-01-10", "19:00"));
    assert.equal(sent.email.length, 1, "late (the aarti has begun): dropped, not sent");
    await setReminderAartis(db, a.id, [], known, T0);
    await run(payload, at);
    assert.equal(sent.push.length + sent.email.length, 2, "un-chosen since queuing: nothing sent");
  } finally {
    await close();
  }
});

test("push subscriptions: at most 5 per devotee, an endpoint moves to the new owner, stale ones purged", async () => {
  const { db, close } = await freshDb();
  try {
    const a = await devotee(db);
    const b = await devotee(db);
    for (let i = 0; i < 7; i++) await savePushSubscription(db, a.id, sub(`https://fcm.googleapis.com/fcm/send/${i}`), new Date(T0.getTime() + i * 1000));
    assert.equal((await db.select().from(pushSubscriptions).where(eq(pushSubscriptions.devoteeId, a.id))).length, 5);
    await savePushSubscription(db, b.id, sub("https://fcm.googleapis.com/fcm/send/6"), T0);
    const [moved] = await db.select().from(pushSubscriptions).where(eq(pushSubscriptions.endpoint, "https://fcm.googleapis.com/fcm/send/6"));
    assert.equal(moved.devoteeId, b.id);
    await assert.rejects(savePushSubscription(db, a.id, sub("https://evil.example/x"), T0), InputError);
    await assert.rejects(db.insert(pushSubscriptions).values({ devoteeId: a.id, endpoint: "http://x", p256dh, auth }), dbError(/push_subscriptions_https/), "DB refuses non-https");
    assert.equal(await purgePushSubscriptions(db, new Date(T0.getTime() + 181 * 86_400_000)), 5, "unused for 180 days");
  } finally {
    await close();
  }
});

// ───────────────────────────── live ─────────────────────────────

test("live: only a YouTube ID is stored, from an ID or a YouTube link; the embed URL is ours", async () => {
  assert.deepEqual(parseYoutubeId("dQw4w9WgXcQ"), { kind: "video", id: "dQw4w9WgXcQ" });
  assert.deepEqual(parseYoutubeId("https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=1"), { kind: "video", id: "dQw4w9WgXcQ" });
  assert.deepEqual(parseYoutubeId("https://youtu.be/dQw4w9WgXcQ"), { kind: "video", id: "dQw4w9WgXcQ" });
  assert.deepEqual(parseYoutubeId("https://www.youtube.com/live/dQw4w9WgXcQ"), { kind: "video", id: "dQw4w9WgXcQ" });
  assert.deepEqual(parseYoutubeId("https://www.youtube.com/channel/UCabcdefghijklmnopqrstuv"), { kind: "channel", id: "UCabcdefghijklmnopqrstuv" });
  assert.equal(parseYoutubeId(""), null, "empty = no stream");
  for (const bad of ["https://evil.example/watch?v=dQw4w9WgXcQ", "http://youtube.com/watch?v=dQw4w9WgXcQ", "javascript:alert(1)", "dQw4w9WgXc", "https://www.youtube.com/@temple", "<script>"]) {
    assert.throws(() => parseYoutubeId(bad), InputError, bad);
  }
  assert.equal(embedUrl({ kind: "video", id: "dQw4w9WgXcQ" }), "https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?autoplay=1&rel=0&modestbranding=1");
  assert.match(embedUrl({ kind: "channel", id: "UCabcdefghijklmnopqrstuv" }), /^https:\/\/www\.youtube-nocookie\.com\/embed\/live_stream\?channel=UCabcdefghijklmnopqrstuv&/);

  const { db, close } = await freshDb();
  try {
    const temple = await staff(db, "temple_staff");
    const pujari = await staff(db, "pujari");
    await assert.rejects(saveLive(db, pujari, { youtube: "dQw4w9WgXcQ" }, meta()), /not allowed|Forbidden/i);
    assert.deepEqual((await getLive(db)).source, null);
    await saveLive(db, temple, { youtube: "https://youtu.be/dQw4w9WgXcQ", noteHi: "प्रतिदिन आरती के समय", noteEn: "" }, meta());
    const live = await getLive(db);
    assert.deepEqual(live.source, { kind: "video", id: "dQw4w9WgXcQ" });
    assert.deepEqual(live.note, { hi: "प्रतिदिन आरती के समय", en: "प्रतिदिन आरती के समय" });
    assert.equal((await db.select().from(auditLog).where(eq(auditLog.action, "live.update"))).length, 1);
    await assert.rejects(db.update(liveSettings).set({ youtubeId: "https://evil.example" }), dbError(/live_settings_id/), "DB refuses anything but an ID");
    assert.ok(can("temple_staff", "live.manage") && !can("content_editor", "live.manage"));
  } finally {
    await close();
  }
});

// ───────────────────────────── DPDP rights ─────────────────────────────

const supplier = { kind: "bill_of_supply", legalName: "Example Trust", address: "Example address, Prayagraj", gstin: null, state: "Uttar Pradesh", fssai: "12345678901234", templeHi: "मंदिर", templeEn: "Mandir" };
const catalog = makeCatalog([prasadCatalogEntry({ supplier })]);
const home = { name: "Test Bhakt", line1: "12 Test Road", city: "Prayagraj", state: "Uttar Pradesh", pincode: "211001" };

async function prasadSetup(db) {
  const mgr = await staff(db, "prasad_manager");
  await saveSettings(db, mgr, { deliveryOn: "on", deliveryFee: "0", pickupOn: "", feeHsn: "", feeGstRatePercent: "" }, { taxInvoice: false }, meta());
  await replacePincodes(db, mgr, "211001,2\n", "", meta());
  const { row } = await createProduct(db, mgr, { slug: "laddoo", titleHi: "लड्डू", titleEn: "Laddoo", summaryHi: "जाँच", summaryEn: "Test", isFood: "on", weightGrams: "250", ingredientsHi: "बेसन", ingredientsEn: "Gram flour", shelfLifeDays: "10", price: "101", maxPerOrder: "5", delivery: "on" }, meta());
  await setStock(db, mgr, row.id, "10", meta());
  await setProductPublished(db, mgr, row.id, true, { taxInvoice: false }, meta());
  return { mgr, product: row };
}

async function buyPrasad(db, d, product) {
  const c = await startCheckout(db, catalog, d.id, { lines: [{ kind: "prasad", ref: product.id, qty: 1, details: { mode: "delivery" } }], email: "bhakt@example.org", address: home, idempotencyKey: idem() }, cmeta());
  const gateway = { createOrder: async () => ({ id: `order_${idem()}` }), refund: async () => ({ id: `rfnd_${idem()}` }), findRefund: async () => null };
  const { orderId, amountPaise } = await ensureGatewayOrder(db, gateway, d.id, c.id, T0);
  await handleGatewayEvent(db, { eventId: `evt_${idem()}`, type: "payment.captured", payment: { id: `pay_${idem()}`, orderId, amountPaise, currency: "INR", method: "upi", international: false } }, T0);
  return c;
}

test("correction: name and email validated; the audit records what changed, never the values", async () => {
  const { db, close } = await freshDb();
  try {
    const d = await devotee(db);
    await assert.rejects(updateProfile(db, d.id, { name: "<b>x</b>" }, meta()), InputError);
    await assert.rejects(updateProfile(db, d.id, { email: "not-an-email" }, meta()), InputError);
    assert.deepEqual(await updateProfile(db, d.id, { name: "  Test   Bhakt ", email: "Bhakt@Example.org" }, meta()), { name: "Test Bhakt", email: "bhakt@example.org" });
    const [a] = await db.select().from(auditLog).where(eq(auditLog.action, "devotee.profile.update"));
    assert.deepEqual(a.after, { name: true, email: true });
    assert.ok(!JSON.stringify(a).includes("bhakt@example.org"));
  } finally {
    await close();
  }
});

test("export: everything held about the devotee, PAN never in full, push endpoints reduced to the service", async () => {
  const { db, close } = await freshDb();
  try {
    const { product } = await prasadSetup(db);
    const d = await devotee(db, { email: "bhakt@example.org", name: "Test Bhakt" });
    await buyPrasad(db, d, product);
    await savePushSubscription(db, d.id, sub("https://fcm.googleapis.com/fcm/send/secret-token"), T0);
    await setReminderAartis(db, d.id, ["sandhya"], ["sandhya"], T0);
    const x = await exportData(db, d.id, T0);
    assert.equal(x.account.phone, d.phone);
    assert.equal(x.prasadOrders.length, 1);
    assert.equal(x.prasadBills.length, 1);
    assert.ok(x.consents.some((c) => c.purpose === "checkout"));
    assert.deepEqual(x.aartiReminders.aartis, ["sandhya"]);
    assert.deepEqual(x.pushDevices.map((p) => p.service), ["fcm.googleapis.com"]);
    assert.ok(!JSON.stringify(x).includes("secret-token"), "the push endpoint path is a bearer secret: not exported");
  } finally {
    await close();
  }
});

test("erasure: blocked while a parcel is on its way; then removes personal data, keeps the bill, ends sessions, logs the withdrawal", async () => {
  const { db, close } = await freshDb();
  try {
    const { mgr, product } = await prasadSetup(db);
    const d = await devotee(db, { email: "bhakt@example.org", name: "Test Bhakt" });
    await buyPrasad(db, d, product);
    const token = await createDevoteeSession(db, d.id, { ipMasked: null, userAgent: null }, T0);
    await setReminderAartis(db, d.id, ["sandhya"], ["sandhya"], T0);
    await setOptionalConsent(db, d.id, "aarti_push", true, cmeta());

    await assert.rejects(eraseAccount(db, d.id, "yes", cmeta()), InputError, "needs the typed word");
    await assert.rejects(eraseAccount(db, d.id, "DELETE", cmeta()), (e) => e instanceof ErasureBlocked && e.open.orders === 1);

    const [o] = await db.select().from(prasadOrders).where(eq(prasadOrders.devoteeId, d.id));
    await markPacked(db, mgr, o.id, meta());
    await markDispatched(db, mgr, o.id, { courier: "Test Courier", tracking: "TRK12345" }, meta());
    await markDelivered(db, mgr, o.id, meta());

    await eraseAccount(db, d.id, "DELETE", cmeta());
    const [after] = await db.select().from(devotees).where(eq(devotees.id, d.id));
    assert.equal(after.phone, null);
    assert.equal(after.email, null);
    assert.equal(after.name, null);
    assert.ok(after.deletedAt);
    assert.equal((await db.select().from(devoteeSessions).where(eq(devoteeSessions.devoteeId, d.id))).length, 0);
    assert.equal(await readDevoteeSession(db, token, T0), null, "the old cookie is dead");
    const [order] = await db.select().from(prasadOrders).where(eq(prasadOrders.id, o.id));
    assert.deepEqual(order.shipTo, { erased: true });
    assert.equal(order.status, "delivered", "the order itself (amount, status) stays for the accounts");
    const [bill] = await db.select().from(prasadInvoices).where(eq(prasadInvoices.devoteeId, d.id));
    assert.ok(bill, "the GST bill is kept as issued (statutory)");
    const rows = await db.select().from(consentRecords).where(and(eq(consentRecords.devoteeId, d.id), eq(consentRecords.purpose, "account")));
    assert.equal(rows.at(-1).status, "withdrawn", "closing the account withdraws the required consent, in the ledger");
    assert.equal(await hasConsent(db, d.id, "aarti_push"), true, "ledger rows are never rewritten…");
    assert.equal((await db.select().from(pushSubscriptions)).length, 0, "…but nothing can be sent: subscriptions and choices are gone");
    await assert.rejects(exportData(db, d.id, T0), InputError, "nothing to export for an erased account");
    await assert.rejects(eraseAccount(db, d.id, "DELETE", cmeta()), InputError, "erasing twice is refused");
    // The same number can sign up again as a new, unrelated account.
    const again = await db.insert(devotees).values({ phone: d.phone, phoneVerifiedAt: T0 }).returning();
    assert.notEqual(again[0].id, d.id);
    await assert.rejects(db.update(devotees).set({ phone: null }).where(eq(devotees.id, again[0].id)), dbError(/devotees_erased/), "a null phone only with deleted_at");
    const [audit] = await db.select().from(auditLog).where(eq(auditLog.action, "devotee.erase"));
    assert.ok(audit && !JSON.stringify(audit).includes(d.phone));
  } finally {
    await close();
  }
});

test("job runner passes: only/except keep reminders from delaying other jobs", async () => {
  const { db, close } = await freshDb();
  try {
    for (let i = 0; i < 3; i++) await enqueue(db, REMINDER_JOB, { i }, { dedupeKey: `r${i}` });
    await enqueue(db, "notify.receipt", { x: 1 }, { dedupeKey: "rc" });
    const ran = [];
    const handlers = { [REMINDER_JOB]: async (p) => void ran.push(`r${p.i}`), "notify.receipt": async () => void ran.push("receipt") };
    assert.deepEqual(await runDueJobs(db, handlers, T0, 10, { except: [REMINDER_JOB] }), { ran: 1, failed: 0 });
    assert.deepEqual(ran, ["receipt"]);
    assert.deepEqual(await runDueJobs(db, handlers, T0, 2, { only: [REMINDER_JOB] }), { ran: 2, failed: 0 });
    assert.deepEqual(await runDueJobs(db, handlers, T0, 10), { ran: 1, failed: 0 }, "no filter: everything left");
  } finally {
    await close();
  }
});

test("retention: finished message jobs go after 30 days, money jobs and pending ones stay; old throttle windows go", async () => {
  const { db, close } = await freshDb();
  try {
    const old = new Date(T0.getTime() - 31 * 86_400_000);
    const [a, b, c, d] = await db
      .insert(jobs)
      .values([
        { kind: REMINDER_JOB, payload: {}, doneAt: old },
        { kind: "notify.booking", payload: {}, doneAt: new Date(T0.getTime() - 86_400_000) },
        { kind: "refund.issue", payload: {}, doneAt: old },
        { kind: "notify.receipt", payload: {}, doneAt: null, runAt: old },
      ])
      .returning({ id: jobs.id });
    assert.equal(await purgeDoneJobs(db, T0), 1);
    const left = (await db.select({ id: jobs.id }).from(jobs)).map((r) => r.id).sort();
    assert.deepEqual(left, [b.id, c.id, d.id].sort());
    assert.ok(!left.includes(a.id));

    await hit(db, "khata:profile:old", 5, 900, new Date(T0.getTime() - 3 * 86_400_000));
    await hit(db, "khata:profile:new", 5, 900, T0);
    assert.equal(await purgeThrottle(db, T0), 1);
    assert.deepEqual((await db.select({ key: authThrottle.key }).from(authThrottle)).map((r) => r.key), ["khata:profile:new"]);
  } finally {
    await close();
  }
});
