/**
 * Races on a real Postgres with parallel connections (known-gaps #24). PGlite runs everything on
 * one connection, so the in-memory tests can't prove the locks; this file can.
 *
 * Runs only when TEST_DATABASE_URL is set (CI starts a Postgres service; see .github/workflows/ci.yml).
 * database-safety: it refuses any host but localhost/127.0.0.1, creates its own throwaway database
 * (rd_race_<random>) and drops only that database at the end. It never touches an existing one.
 */
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { after, before, test } from "node:test";
import { eq } from "drizzle-orm";
import postgres from "postgres";
import { makeCatalog } from "../server/commerce/catalog.ts";
import { ensurePool } from "../server/commerce/capacity.ts";
import { ensureGatewayOrder, SoldOutError, startCheckout } from "../server/commerce/checkout.ts";
import { handleGatewayEvent } from "../server/commerce/payments.ts";
import { createPurpose, daanCatalogEntry, setPurposeActive } from "../server/daan/purposes.ts";
import { openDb } from "../server/db/client.ts";
import { runMigrations } from "../server/db/migrate.ts";
import { capacityPools, checkouts, devotees, donations, eventRegistrations, events, staffUsers } from "../server/db/schema.ts";
import { createEvent, register, setEventOpen } from "../server/events/events.ts";
import { InputError } from "../server/services/operations.ts";

const URL_ = process.env.TEST_DATABASE_URL?.trim() ?? "";
const skip = URL_ ? false : "TEST_DATABASE_URL not set (runs in CI against a Postgres service)";

const T0 = new Date("2027-01-10T04:00:00Z");
const meta = (now = T0) => ({ ipMasked: "10.0.0.0", now });
const cmeta = (now = T0) => ({ ipMasked: "10.0.0.0", userAgent: "test", now, noticeVersion: "terms@1.6;privacy@1.9;refund@1.4" });
const idem = () => randomBytes(12).toString("base64url");

let admin; // postgres-js client on the maintenance database
let dbName;
let handle;

before(async () => {
  if (skip) return;
  const url = new URL(URL_);
  if (!["localhost", "127.0.0.1"].includes(url.hostname)) throw new Error(`refusing a non-local host for race tests: ${url.hostname}`);
  dbName = `rd_race_${randomBytes(6).toString("hex")}`;
  admin = postgres(URL_, { max: 1, onnotice: () => {} });
  await admin.unsafe(`create database ${dbName}`);
  url.pathname = `/${dbName}`;
  handle = await openDb(url.toString(), { production: false });
  await runMigrations(handle);
});

after(async () => {
  if (skip) return;
  await handle?.close();
  if (dbName) await admin.unsafe(`drop database if exists ${dbName} with (force)`);
  await admin?.end({ timeout: 5 });
});

let phoneN = 0;
async function people(db, n) {
  const rows = [];
  for (let i = 0; i < n; i++) rows.push({ phone: `+9197660${String(10000 + ++phoneN).slice(-5)}`, phoneVerifiedAt: T0 });
  return db.insert(devotees).values(rows).returning();
}
let orderN = 0;
const gateway = () => ({ createOrder: async () => ({ id: `order_${++orderN}_${idem()}` }), refund: async () => ({ id: `rfnd_${idem()}` }), findRefund: async () => null });

test("capacity: 100 parallel checkouts for 10 places on real Postgres → exactly 10 holds", { skip }, async () => {
  const { db } = handle;
  const pool = "race:seva:chola";
  const catalog = makeCatalog([
    {
      kind: "prasad",
      async price(_db, line) {
        if (line.ref !== "chola") throw new InputError("ref", "unavailable");
        return { kind: "prasad", ref: line.ref, titleHi: "चोला", titleEn: "Chola", unitPaise: 1100_00, qty: line.qty, poolKey: pool, needsAddress: false, details: null };
      },
    },
  ]);
  const poolId = await ensurePool(db, pool, 10);
  const who = await people(db, 100);
  const results = await Promise.allSettled(who.map((d) => startCheckout(db, catalog, d.id, { lines: [{ kind: "prasad", ref: "chola", qty: 1 }], idempotencyKey: idem() }, cmeta())));
  const failed = results.filter((r) => r.status === "rejected");
  assert.equal(results.length - failed.length, 10);
  assert.ok(failed.every((r) => r.reason instanceof SoldOutError), `only sold-out failures: ${failed.find((r) => !(r.reason instanceof SoldOutError))?.reason}`);
  const [p] = await db.select().from(capacityPools).where(eq(capacityPools.id, poolId));
  assert.deepEqual([p.held, p.booked], [10, 0]);
  assert.equal((await db.select().from(checkouts)).length, 10);
});

test("receipts: 40 donations paid in parallel → serials 1…40, no gap, no repeat", { skip }, async () => {
  const { db } = handle;
  const key = randomBytes(32);
  const trust = { legalName: "Example Trust", registrationNo: "REG/1", pan: "AAATE0000E", address: "Example address", templeHi: "मंदिर", templeEn: "Mandir", urn80G: null, urn80GDate: null };
  const catalog = makeCatalog([daanCatalogEntry({ trust, key })]);
  const [u] = await db.insert(staffUsers).values({ email: "acc@example.org", name: "acc", role: "accounts", passwordHash: "not-used" }).returning();
  const actor = { id: u.id, email: u.email, role: "accounts" };
  const { row: purpose } = await createPurpose(db, actor, { titleHi: "भंडारा", titleEn: "Bhandara", whereHi: "भोजन", whereEn: "Meals", position: "1" }, meta());
  await setPurposeActive(db, actor, purpose.id, true, meta());
  const who = await people(db, 40);
  const details = { rupees: "101", anonymous: false, name: "Race Donor", dedication: null, want80G: false, pan: null, declaration: true };
  const orders = [];
  for (const d of who) {
    const c = await startCheckout(db, catalog, d.id, { lines: [{ kind: "daan", ref: purpose.id, qty: 1, details }], email: null, address: null, idempotencyKey: idem() }, cmeta());
    orders.push(await ensureGatewayOrder(db, gateway(), d.id, c.id, T0));
  }
  const paid = await Promise.allSettled(
    orders.map((o) => handleGatewayEvent(db, { eventId: `evt_${idem()}`, type: "payment.captured", payment: { id: `pay_${idem()}`, orderId: o.orderId, amountPaise: o.amountPaise, currency: "INR", method: "upi", international: false } }, T0)),
  );
  assert.deepEqual(paid.filter((r) => r.status === "rejected").map((r) => String(r.reason)), []);
  const serials = (await db.select({ s: donations.serial }).from(donations)).map((r) => r.s).sort((a, b) => a - b);
  assert.deepEqual(serials, Array.from({ length: 40 }, (_, i) => i + 1));
});

test("events: 30 parallel sign-ups for 5 places + 5 waitlist → 5 confirmed, 5 waiting, 20 told it is full", { skip }, async () => {
  const { db } = handle;
  const [u] = await db.insert(staffUsers).values({ email: "events@example.org", name: "ev", role: "admin", passwordHash: "not-used" }).returning();
  const actor = { id: u.id, email: u.email, role: "admin" };
  const form = { slug: "race-bhandara", kind: "volunteer", titleHi: "भंडारा", titleEn: "Bhandara", descriptionHi: "सेवा", descriptionEn: "Seva", placeHi: "", placeEn: "", utsavSlug: "", startsAt: "2027-01-20T06:00", endsAt: "", closesAt: "2027-01-19T20:00", capacity: "5", waitlistMax: "5" };
  const { id } = await createEvent(db, actor, form, [], meta());
  await setEventOpen(db, actor, id, true, meta());
  const who = await people(db, 30);
  const results = await Promise.allSettled(who.map((d) => register(db, d.id, "race-bhandara", { name: "Race" }, T0)));
  const ok = results.filter((r) => r.status === "fulfilled").map((r) => r.value.status);
  assert.equal(ok.filter((s) => s === "confirmed").length, 5);
  assert.equal(ok.filter((s) => s === "waitlisted").length, 5);
  const failed = results.filter((r) => r.status === "rejected");
  assert.equal(failed.length, 20);
  assert.ok(failed.every((r) => r.reason instanceof InputError && /full/.test(r.reason.message)), `only "full": ${failed.find((r) => !/full/.test(String(r.reason?.message)))?.reason}`);
  const [e] = await db.select().from(events).where(eq(events.id, id));
  assert.deepEqual([e.confirmed, e.waitlisted], [5, 5]);
  assert.equal((await db.select().from(eventRegistrations)).length, 10);
});
