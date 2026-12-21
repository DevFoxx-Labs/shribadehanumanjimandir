/**
 * Phase I batch 3: Form 10BD filing + Form 10BE certificates (attached from the income-tax portal),
 * and the public donation figures (owner decision: income by fund only, no small groups).
 * In-memory PGlite.
 */
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { test } from "node:test";
import { eq } from "drizzle-orm";
import { can, ForbiddenError } from "../server/authz.ts";
import { ensureGatewayOrder, startCheckout } from "../server/commerce/checkout.ts";
import { makeCatalog } from "../server/commerce/catalog.ts";
import { runDueJobs } from "../server/commerce/jobs.ts";
import { handleGatewayEvent } from "../server/commerce/payments.ts";
import { cancelReceipt } from "../server/daan/donations.ts";
import { createPurpose, daanCatalogEntry, setPurposeActive } from "../server/daan/purposes.ts";
import { attachCertificate, checkPdf, latestFiling, ownTenbe, ownTenbePdf, recordFiling, TENBE_JOB, tenbeDonors } from "../server/daan/tenbe.ts";
import { MIN_GROUP, publicIncome, summariseIncome } from "../server/daan/transparency.ts";
import { openDb } from "../server/db/client.ts";
import { runMigrations } from "../server/db/migrate.ts";
import { auditLog, devotees, donations, jobs, staffUsers, tenbdFilings, tenbeCertificates } from "../server/db/schema.ts";
import { eraseAccount, exportData } from "../server/devotee/rights.ts";
import { tenbeJobs } from "../server/notify/tenbe.ts";
import { InputError } from "../server/services/operations.ts";

const key = randomBytes(32);
// Sunday 10 Jan 2027, 09:30 IST (financial year 2026-27).
const T0 = new Date("2027-01-10T04:00:00Z");
const later = (ms) => new Date(T0.getTime() + ms);
const meta = (now = T0) => ({ ipMasked: "10.0.0.0", now });
const cmeta = (now = T0) => ({ ipMasked: "10.0.0.0", userAgent: "test", now, noticeVersion: "terms@1.6;privacy@1.9;refund@1.4" });
const idem = () => randomBytes(12).toString("base64url");
const inputErr = (field, re) => (e) => e instanceof InputError && e.field === field && (!re || re.test(e.message));
const dbError = (re) => (e) => re.test(`${e?.message} ${e?.cause?.message}`);

const trust = { legalName: "Example Trust", registrationNo: "REG/1", pan: "AAATE0000E", address: "Example address", templeHi: "मंदिर", templeEn: "Mandir", urn80G: "AAATE0000EE20241", urn80GDate: "01-04-2024" };
const catalog = makeCatalog([daanCatalogEntry({ trust, key })]);
const address = { name: "Test Donor", line1: "12 Test Road", city: "Prayagraj", state: "Uttar Pradesh", pincode: "211001" };
const PDF = new TextEncoder().encode("%PDF-1.4\n1 0 obj <</Type /Catalog>> endobj\ntrailer <</Root 1 0 R>>\n%%EOF\n");
const PDF2 = new TextEncoder().encode("%PDF-1.4\n1 0 obj <</Type /Catalog /Revised true>> endobj\ntrailer <</Root 1 0 R>>\n%%EOF\n");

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
  const [d] = await db.insert(devotees).values({ phone: `+9197659${String(10000 + ++phoneN).slice(-5)}`, phoneVerifiedAt: T0, ...extra }).returning();
  return d;
}
let orderN = 0;
const gateway = () => {
  let n = 1000 * ++orderN;
  return { createOrder: async () => ({ id: `order_${++n}` }), refund: async () => ({ id: `rfnd_${++n}` }), findRefund: async () => null };
};
async function purpose(db, acc, titleEn) {
  const { row } = await createPurpose(db, acc, { titleHi: `कोष ${titleEn}`, titleEn, whereHi: "मंदिर में", whereEn: "At the temple", position: "1" }, meta());
  await setPurposeActive(db, acc, row.id, true, meta());
  return row;
}
/** One paid donation through checkout + the signed webhook. */
async function donate(db, d, p, { rupees = "1100", pan = null, now = T0 } = {}) {
  const details = { rupees, anonymous: false, name: "Ramesh Kumar", dedication: null, want80G: Boolean(pan), pan, declaration: true };
  const c = await startCheckout(db, catalog, d.id, { lines: [{ kind: "daan", ref: p.id, qty: 1, details }], email: "donor@example.org", address: pan ? address : null, idempotencyKey: idem() }, cmeta(now));
  const { orderId, amountPaise } = await ensureGatewayOrder(db, gateway(), d.id, c.id, now);
  await handleGatewayEvent(db, { eventId: `evt_${idem()}`, type: "payment.captured", payment: { id: `pay_${idem()}`, orderId, amountPaise, currency: "INR", method: "upi", international: false } }, now);
  const [row] = await db.select().from(donations).where(eq(donations.checkoutId, c.id));
  return row;
}

// ───────────────────────────── public figures ─────────────────────────────

test("figures (pure): small funds merge into 'other' or are left out entirely; every month cell holds ≥ 5 gifts", () => {
  const r = (purposeId, month, receipts, totalPaise) => ({ purposeId, purposeHi: purposeId, purposeEn: purposeId, month, receipts, totalPaise });
  assert.equal(MIN_GROUP, 5);
  assert.deepEqual(summariseIncome("2026-27", [r("A", "2026-04", 4, 400)]), { fy: "2026-27", enough: false });

  // B (2) and C (2) are small and together still < 5: both left out of every figure.
  const s = summariseIncome("2026-27", [r("A", "2026-04", 3, 300), r("A", "2026-05", 1, 100), r("A", "2026-06", 4, 400), r("B", "2026-04", 2, 9000), r("C", "2026-05", 2, 7000)]);
  assert.equal(s.enough, true);
  assert.equal(s.receipts, 8);
  assert.equal(s.totalPaise, 800, "no left-out money in the total, so nothing can be subtracted out");
  assert.equal(s.other, null);
  assert.equal(s.leftOutFunds, 2);
  assert.deepEqual(s.funds, [{ titleHi: "A", titleEn: "A", receipts: 8, totalPaise: 800 }]);
  // Apr (3) + May (1) merge to reach 5; Jun (4) is too few and folds into the range before.
  assert.deepEqual(s.months, [{ from: "2026-04", to: "2026-06", receipts: 8, totalPaise: 800 }]);
  assert.ok(s.months.every((m) => m.receipts >= MIN_GROUP));

  // Small funds together ≥ 5: shown as one "other" row and counted.
  const o = summariseIncome("2026-27", [r("A", "2026-04", 6, 600), r("B", "2026-04", 3, 30), r("C", "2026-05", 2, 20)]);
  assert.deepEqual(o.other, { funds: 2, receipts: 5, totalPaise: 50 });
  assert.equal(o.totalPaise, 650);
  assert.equal(o.leftOutFunds, 0);
  assert.deepEqual(o.months, [{ from: "2026-04", to: "2026-05", receipts: 11, totalPaise: 650 }], "May alone (2) folds into April");
});

test("figures (DB): standing receipts only, months in IST, no names in the result", async () => {
  const { db, close } = await freshDb();
  try {
    const acc = await staff(db, "accounts");
    const a = await purpose(db, acc, "Bhandara");
    const b = await purpose(db, acc, "Gau seva");
    const d = await devotee(db);
    const made = [];
    for (let i = 0; i < 6; i++) made.push(await donate(db, d, a, { rupees: "101", now: later(i * 1000) }));
    // 31 Jan 2027 23:00 IST = 17:30 UTC: still January in IST.
    made.push(await donate(db, d, a, { rupees: "101", now: new Date("2027-01-31T17:30:00Z") }));
    await donate(db, d, b, { rupees: "50000" });
    await cancelReceipt(db, acc, made[0].id, "entered twice by mistake", meta());

    const x = await publicIncome(db, "2026-27");
    assert.equal(x.enough, true);
    assert.equal(x.receipts, 6, "7 Bhandara gifts minus the cancelled one; the single Gau seva gift is left out");
    assert.equal(x.totalPaise, 6 * 10100);
    assert.equal(x.leftOutFunds, 1);
    assert.deepEqual(x.months, [{ from: "2027-01", to: "2027-01", receipts: 6, totalPaise: 6 * 10100 }]);
    assert.doesNotMatch(JSON.stringify(x), /Ramesh|5000000/, "no name and no single gift anywhere");
    assert.deepEqual(await publicIncome(db, "2025-26"), { fy: "2025-26", enough: false });
  } finally {
    await close();
  }
});

// ───────────────────────────── 10BD / 10BE ─────────────────────────────

test("10BD: accounts/admin only; ARN, date and year validated; a revision is a new row; rows can't be changed", async () => {
  const { db, close } = await freshDb();
  try {
    assert.ok(can("accounts", "tenbe.manage") && can("admin", "tenbe.manage"));
    assert.ok(!can("temple_staff", "tenbe.manage") && !can("seva_manager", "tenbe.manage") && !can("content_editor", "tenbe.manage"));
    const acc = await staff(db, "accounts");
    const other = await staff(db, "temple_staff");
    const p = await purpose(db, acc, "Bhandara");
    await donate(db, await devotee(db), p, { pan: "ABCDE1234F" });
    const ok = { fy: "2026-27", arn: "ARN-123456789", filedOn: "2027-01-05" };
    await assert.rejects(recordFiling(db, other, ok, meta()), ForbiddenError);
    await assert.rejects(recordFiling(db, acc, { ...ok, fy: "2026-28" }, meta()), inputErr("fy"));
    await assert.rejects(recordFiling(db, acc, { ...ok, fy: "2024-25" }, meta()), inputErr("fy", /no receipts/));
    await assert.rejects(recordFiling(db, acc, { ...ok, arn: "<script>" }, meta()), inputErr("arn"));
    await assert.rejects(recordFiling(db, acc, { ...ok, filedOn: "2027-01-11" }, meta()), inputErr("filedOn", /future/));
    await assert.rejects(recordFiling(db, acc, { ...ok, filedOn: "2027-02-30" }, meta()), inputErr("filedOn"));
    assert.equal((await recordFiling(db, acc, ok, meta())).revision, 0);
    assert.equal((await recordFiling(db, acc, { ...ok, arn: "ARN-987654321" }, meta())).revision, 1);
    assert.equal((await latestFiling(db, "2026-27")).arn, "ARN-987654321");
    await assert.rejects(db.update(tenbdFilings).set({ arn: "CHANGED1" }), dbError(/append-only|not allowed|never/i));
    await assert.rejects(db.delete(tenbdFilings), dbError(/append-only|not allowed|never/i));
    assert.equal((await db.select().from(auditLog).where(eq(auditLog.action, "tenbd.recorded"))).length, 2);
  } finally {
    await close();
  }
});

test("10BE: only after 10BD, only a clean PDF, only to the donor whose 80G PAN matches; owner-only download", async () => {
  const { db, close } = await freshDb();
  try {
    const acc = await staff(db, "accounts");
    const p = await purpose(db, acc, "Bhandara");
    const donor = await devotee(db, { email: "donor@example.invalid", name: "Ramesh" });
    const stranger = await devotee(db);
    await donate(db, donor, p, { pan: "ABCDE1234F" });
    await donate(db, donor, p, { pan: "PQRST6789K", rupees: "501" }); // gives for a family member too
    await donate(db, stranger, p, { pan: "LMNOP5555Z" });
    const input = { fy: "2026-27", devoteeId: donor.id, panLast4: "234f", pdf: PDF };

    await assert.rejects(attachCertificate(db, acc, input, meta()), inputErr("fy", /10BD/), "no 10BD yet");
    await recordFiling(db, acc, { fy: "2026-27", arn: "ARN-123456789", filedOn: "2027-01-05" }, meta());
    await assert.rejects(attachCertificate(db, await staff(db, "pujari"), input, meta()), ForbiddenError);
    await assert.rejects(attachCertificate(db, acc, { ...input, panLast4: "555Z" }, meta()), inputErr("panLast4"), "the stranger's PAN on this donor");
    await assert.rejects(attachCertificate(db, acc, { ...input, devoteeId: stranger.id }, meta()), inputErr("panLast4"), "this donor's PAN on the stranger");
    await assert.rejects(attachCertificate(db, acc, { ...input, devoteeId: "not-a-uuid" }, meta()), inputErr("devoteeId"));
    await assert.rejects(attachCertificate(db, acc, { ...input, pdf: new TextEncoder().encode("<html>hi</html>") }, meta()), inputErr("file", /not a PDF/));
    await assert.rejects(attachCertificate(db, acc, { ...input, pdf: new TextEncoder().encode("%PDF-1.4\n<</S /JavaScript /JS (app.alert(1))>>\n%%EOF") }, meta()), inputErr("file", /scripts/));
    assert.throws(() => checkPdf(new Uint8Array(1024 * 1024 + 1)), inputErr("file", /1 MB/));

    const donors = await tenbeDonors(db, acc, "2026-27");
    assert.equal(donors.length, 3, "one row per devotee + PAN");
    assert.ok(donors.every((x) => /^XXXXXX[0-9]{3}[A-Z]$/.test(x.pan)), "masked PAN only");

    const first = await attachCertificate(db, acc, input, meta());
    assert.equal(first.replaced, false);
    await assert.rejects(attachCertificate(db, acc, input, meta(later(1000))), inputErr("file", /already/), "the same file twice");
    const second = await attachCertificate(db, acc, { ...input, pdf: PDF2 }, meta(later(2000)));
    assert.equal(second.replaced, true);

    const mine = await ownTenbe(db, donor.id);
    assert.equal(mine.length, 2);
    assert.equal(mine.find((m) => m.pan === "XXXXXX234F").certificateId, second.id, "the newest one");
    assert.equal(mine.find((m) => m.pan === "XXXXXX789K").certificateId, null, "the family member's is still pending");
    assert.deepEqual(Buffer.from((await ownTenbePdf(db, donor.id, second.id)).pdf), Buffer.from(PDF2));
    assert.equal(await ownTenbePdf(db, donor.id, first.id), null, "a replaced one is not served");
    assert.equal(await ownTenbePdf(db, stranger.id, second.id), null, "IDOR: someone else's id");
    assert.equal(await ownTenbePdf(db, donor.id, "../etc"), null);
    assert.ok((await tenbeDonors(db, acc, "2026-27")).find((x) => x.pan === "XXXXXX234F").certificateAt);

    await assert.rejects(db.update(tenbeCertificates).set({ panLast4: "555Z" }), dbError(/append-only|not allowed|never/i));
    const audit = (await db.select().from(auditLog).where(eq(auditLog.action, "tenbe.attached"))).map((a) => JSON.stringify(a.after));
    assert.equal(audit.length, 2);
    assert.ok(audit.every((a) => !a.includes("ABCDE")), "no full PAN in the audit log");
  } finally {
    await close();
  }
});

test("10BE message: email + WhatsApp with the year and the account link, never the PAN or the file", async () => {
  const { db, close } = await freshDb();
  try {
    const acc = await staff(db, "accounts");
    const p = await purpose(db, acc, "Bhandara");
    const donor = await devotee(db, { name: "Ramesh" });
    await donate(db, donor, p, { pan: "ABCDE1234F" });
    await recordFiling(db, acc, { fy: "2026-27", arn: "ARN-123456789", filedOn: "2027-01-05" }, meta());
    await attachCertificate(db, acc, { fy: "2026-27", devoteeId: donor.id, panLast4: "234F", pdf: PDF }, meta());
    assert.equal((await db.select().from(jobs).where(eq(jobs.kind, TENBE_JOB))).length, 1);
    const sent = [];
    const channels = { email: { send: async (m) => sent.push({ ch: "email", ...m }) }, whatsapp: { send: async (m) => sent.push({ ch: "wa", ...m }) } };
    const site = { url: "https://example.invalid", templeName: "Mandir" };
    const handlers = tenbeJobs(db, channels, site);
    const run = await runDueJobs(db, { ...handlers, "notify.receipt": async () => {} }, later(60_000));
    assert.equal(run.failed, 0);
    const email = sent.find((s) => s.ch === "email");
    const wa = sent.find((s) => s.ch === "wa");
    assert.equal(email.to, "donor@example.org", "no account email: the checkout email of that year's 80G gift");
    assert.match(email.text, /2026-27/);
    assert.match(email.text, /https:\/\/example\.invalid\/khata\/daan/);
    assert.doesNotMatch(JSON.stringify(sent), /ABCDE|1234F|234F|%PDF/, "no PAN and no file in any message");
    assert.equal(wa.to, donor.phone);
    assert.equal(wa.event, "tenbe_ready");
    const none = tenbeJobs(db, { email: null, whatsapp: null }, site);
    const [c] = await db.select().from(tenbeCertificates);
    await assert.rejects(none[TENBE_JOB]({ certificateId: c.id }, T0), /not configured/);
  } finally {
    await close();
  }
});

test("10BE and rights: export lists the certificate with a masked PAN; erasure deletes the copies, keeps receipts", async () => {
  const { db, close } = await freshDb();
  try {
    const acc = await staff(db, "accounts");
    const p = await purpose(db, acc, "Bhandara");
    const donor = await devotee(db);
    await donate(db, donor, p, { pan: "ABCDE1234F" });
    await recordFiling(db, acc, { fy: "2026-27", arn: "ARN-123456789", filedOn: "2027-01-05" }, meta());
    await attachCertificate(db, acc, { fy: "2026-27", devoteeId: donor.id, panLast4: "234F", pdf: PDF }, meta());
    const x = await exportData(db, donor.id, T0);
    assert.equal(x.form10BE.length, 1);
    assert.equal(x.form10BE[0].pan, "XXXXXX234F");
    assert.doesNotMatch(JSON.stringify(x.form10BE), /%PDF/, "metadata only, not the file");
    await eraseAccount(db, donor.id, "DELETE", cmeta(later(1000)));
    assert.equal((await db.select().from(tenbeCertificates)).length, 0);
    assert.equal((await db.select().from(donations)).length, 1, "the receipt stays (Income-tax Act)");
    assert.equal((await db.select().from(tenbdFilings)).length, 1, "the trust's filing record stays");
  } finally {
    await close();
  }
});
