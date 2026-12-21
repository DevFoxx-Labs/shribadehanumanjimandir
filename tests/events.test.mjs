/**
 * Phase I batch 2: event registration + waitlist (PRD UTSAV-13). Auto-promotion from the waitlist
 * (owner decision 2026-12-22), seat races, staff rules, erasure, retention. In-memory PGlite.
 */
import assert from "node:assert/strict";
import { test } from "node:test";
import { and, eq } from "drizzle-orm";
import { can } from "../server/authz.ts";
import { runDueJobs } from "../server/commerce/jobs.ts";
import { openDb } from "../server/db/client.ts";
import { runMigrations } from "../server/db/migrate.ts";
import { auditLog, devotees, eventRegistrations, events, jobs, staffUsers } from "../server/db/schema.ts";
import { eraseAccount, exportData } from "../server/devotee/rights.ts";
import {
  cancelEvent,
  cancelRegistration,
  createEvent,
  EVENT_JOB,
  eventForStaff,
  istLocal,
  listOpenEvents,
  myRegistrations,
  openEventBySlug,
  purgeRegistrations,
  register,
  setEventOpen,
  updateEvent,
} from "../server/events/events.ts";
import { eventJobs } from "../server/notify/events.ts";
import { ForbiddenError } from "../server/authz.ts";
import { InputError } from "../server/services/operations.ts";

// Sunday 10 Jan 2027, 09:30 IST.
const T0 = new Date("2027-01-10T04:00:00Z");
const later = (ms) => new Date(T0.getTime() + ms);
const meta = (now = T0) => ({ ipMasked: "10.0.0.0", now });
const cmeta = (now = T0) => ({ ipMasked: "10.0.0.0", userAgent: "test", now, noticeVersion: "terms@1.6;privacy@1.8;refund@1.4" });
const UTSAV = ["hanuman-jayanti", "bada-mangal"];
const inputErr = (field, re) => (e) => e instanceof InputError && e.field === field && (!re || re.test(e.message));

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
  const [d] = await db.insert(devotees).values({ phone: `+9197658${String(10000 + ++phoneN).slice(-5)}`, phoneVerifiedAt: T0, ...extra }).returning();
  return d;
}
const form = (over = {}) => ({
  slug: "bhandara-sevak",
  kind: "volunteer",
  titleHi: "भंडारा सेवक",
  titleEn: "Bhandara volunteers",
  descriptionHi: "भंडारे में सेवा।",
  descriptionEn: "Serve at the bhandara.",
  placeHi: "",
  placeEn: "",
  utsavSlug: "hanuman-jayanti",
  startsAt: "2027-01-20T06:00",
  endsAt: "2027-01-20T14:00",
  closesAt: "2027-01-19T20:00",
  capacity: "2",
  waitlistMax: "2",
  ...over,
});
async function openEvent(db, admin, over = {}) {
  const { id } = await createEvent(db, admin, form(over), UTSAV, meta());
  await setEventOpen(db, admin, id, true, meta());
  return id;
}
const counters = async (db, id) => (await db.select({ c: events.confirmed, w: events.waitlisted }).from(events).where(eq(events.id, id)))[0];
const statuses = async (db, id) => (await db.select({ d: eventRegistrations.devoteeId, s: eventRegistrations.status }).from(eventRegistrations).where(eq(eventRegistrations.eventId, id)));
const queued = async (db, message) => (await db.select().from(jobs).where(eq(jobs.kind, EVENT_JOB))).filter((j) => !message || j.payload.message === message);

test("staff: only events.manage roles; every fact validated; IST times; draft until opened", async () => {
  const { db, close } = await freshDb();
  try {
    const admin = await staff(db, "admin");
    const editor = await staff(db, "content_editor");
    assert.ok(can("temple_staff", "events.manage") && can("seva_manager", "events.manage") && !can("content_editor", "events.manage") && !can("accounts", "events.manage"));
    await assert.rejects(createEvent(db, editor, form(), UTSAV, meta()), ForbiddenError);
    await assert.rejects(createEvent(db, admin, form({ slug: "No Caps!" }), UTSAV, meta()), inputErr("slug"));
    await assert.rejects(createEvent(db, admin, form({ kind: "vip" }), UTSAV, meta()), inputErr("kind"));
    await assert.rejects(createEvent(db, admin, form({ utsavSlug: "made-up" }), UTSAV, meta()), inputErr("utsavSlug"));
    await assert.rejects(createEvent(db, admin, form({ startsAt: "2027-01-01T06:00", closesAt: "2026-12-31T06:00", endsAt: "" }), UTSAV, meta()), inputErr("startsAt", /future/));
    await assert.rejects(createEvent(db, admin, form({ closesAt: "2027-01-21T06:00" }), UTSAV, meta()), inputErr("closesAt"));
    await assert.rejects(createEvent(db, admin, form({ startsAt: "2027-02-30T06:00" }), UTSAV, meta()), inputErr("startsAt", /invalid/));
    await assert.rejects(createEvent(db, admin, form({ capacity: "0" }), UTSAV, meta()), inputErr("capacity"));
    await assert.rejects(createEvent(db, admin, form({ capacity: "2.5" }), UTSAV, meta()), inputErr("capacity"));
    await assert.rejects(createEvent(db, admin, form({ titleHi: "" }), UTSAV, meta()), inputErr("titleHi"));
    await assert.rejects(createEvent(db, admin, form({ descriptionEn: "x".repeat(1501) }), UTSAV, meta()), inputErr("descriptionEn"));
    assert.equal(istLocal("2027-01-20T06:00", "x", true).toISOString(), "2027-01-20T00:30:00.000Z");
    const { id } = await createEvent(db, admin, form(), UTSAV, meta());
    await assert.rejects(createEvent(db, admin, form(), UTSAV, meta()), inputErr("slug", /already/));
    assert.equal((await listOpenEvents(db, T0)).length, 0, "a draft is not public");
    assert.equal(await openEventBySlug(db, "bhandara-sevak", T0), null);
    const d = await devotee(db);
    await assert.rejects(register(db, d.id, "bhandara-sevak", { name: "Ram" }, T0), inputErr("event"), "no sign-up on a draft");
    await setEventOpen(db, admin, id, true, meta());
    assert.equal((await listOpenEvents(db, T0)).length, 1);
    assert.ok((await db.select().from(auditLog)).some((a) => a.action === "event.publish"));
  } finally {
    await close();
  }
});

test("sign-up: seats first, then the waitlist, then full; one active sign-up per devotee; closes on time", async () => {
  const { db, close } = await freshDb();
  try {
    const admin = await staff(db, "admin");
    const id = await openEvent(db, admin);
    const [a, b, c, d, e] = [await devotee(db), await devotee(db), await devotee(db), await devotee(db), await devotee(db)];
    await assert.rejects(register(db, a.id, "bhandara-sevak", { name: "" }, T0), inputErr("name"));
    await assert.rejects(register(db, a.id, "bhandara-sevak", { name: "<script>" }, T0), inputErr("name"));
    assert.equal((await register(db, a.id, "bhandara-sevak", { name: "Ram Kumar" }, T0)).status, "confirmed");
    const again = await register(db, a.id, "bhandara-sevak", { name: "Ram Kumar" }, T0);
    assert.ok(again.already && again.status === "confirmed", "a second press returns the same sign-up");
    assert.equal((await register(db, b.id, "bhandara-sevak", { name: "सीता" }, later(1000))).status, "confirmed");
    assert.equal((await register(db, c.id, "bhandara-sevak", { name: "Lakshman" }, later(2000))).status, "waitlisted");
    assert.equal((await register(db, d.id, "bhandara-sevak", { name: "Bharat" }, later(3000))).status, "waitlisted");
    await assert.rejects(register(db, e.id, "bhandara-sevak", { name: "Shatrughna" }, later(4000)), inputErr("event", /full/));
    assert.deepEqual(await counters(db, id), { c: 2, w: 2 });
    const live = await openEventBySlug(db, "bhandara-sevak", T0);
    assert.deepEqual({ s: live.seatsLeft, w: live.waitlistLeft, o: live.signUpOpen }, { s: 0, w: 0, o: true });
    // Waitlist position.
    const mineD = await myRegistrations(db, d.id, T0);
    assert.equal(mineD[0].position, 2);
    // Closing time.
    await assert.rejects(register(db, e.id, "bhandara-sevak", { name: "Shatrughna" }, new Date("2027-01-19T14:30:00Z")), inputErr("event", /closed/));
    // Messages queued in the same transaction.
    assert.equal((await queued(db, "confirmed")).length, 2);
    assert.equal((await queued(db, "waitlisted")).length, 2);
  } finally {
    await close();
  }
});

test("cancel: the next person waiting is confirmed at once (oldest first) and told; only the owner can cancel", async () => {
  const { db, close } = await freshDb();
  try {
    const admin = await staff(db, "admin");
    const id = await openEvent(db, admin);
    const [a, b, c, d] = [await devotee(db), await devotee(db), await devotee(db), await devotee(db)];
    const ra = await register(db, a.id, "bhandara-sevak", { name: "A" }, T0);
    await register(db, b.id, "bhandara-sevak", { name: "B" }, later(1000));
    const rc = await register(db, c.id, "bhandara-sevak", { name: "C" }, later(2000));
    const rd = await register(db, d.id, "bhandara-sevak", { name: "D" }, later(3000));
    await assert.rejects(cancelRegistration(db, b.id, ra.id, T0), inputErr("registration"), "someone else's sign-up");
    await assert.rejects(cancelRegistration(db, a.id, "not-a-uuid", T0), inputErr("registration"));
    assert.deepEqual(await cancelRegistration(db, a.id, ra.id, later(5000)), { promoted: 1 });
    const s = Object.fromEntries((await statuses(db, id)).map((r) => [r.d, r.s]));
    assert.deepEqual([s[a.id], s[c.id], s[d.id]], ["cancelled", "confirmed", "waitlisted"]);
    assert.deepEqual(await counters(db, id), { c: 2, w: 1 });
    assert.deepEqual((await queued(db, "promoted")).map((j) => j.payload.registrationId), [rc.id]);
    assert.equal((await myRegistrations(db, d.id, T0))[0].position, 1);
    await assert.rejects(cancelRegistration(db, a.id, ra.id, later(6000)), inputErr("registration"), "twice");
    // Cancelling from the waitlist promotes nobody.
    assert.deepEqual(await cancelRegistration(db, d.id, rd.id, later(7000)), { promoted: 0 });
    assert.deepEqual(await counters(db, id), { c: 2, w: 0 });
    // After the start nothing can be cancelled.
    await assert.rejects(cancelRegistration(db, c.id, rc.id, new Date("2027-01-20T01:00:00Z")), inputErr("registration", /started/));
    // A devotee can sign up again after cancelling.
    assert.equal((await register(db, a.id, "bhandara-sevak", { name: "A" }, later(8000))).status, "waitlisted");
  } finally {
    await close();
  }
});

test("race: 30 devotees at once never overbook (capacity 5, waitlist 5)", async () => {
  const { db, close } = await freshDb();
  try {
    const admin = await staff(db, "admin");
    const id = await openEvent(db, admin, { capacity: "5", waitlistMax: "5" });
    const people = [];
    for (let i = 0; i < 30; i++) people.push(await devotee(db));
    const rs = await Promise.allSettled(people.map((p, i) => register(db, p.id, "bhandara-sevak", { name: `Bhakt ${String.fromCharCode(65 + (i % 26))}` }, later(i))));
    const ok = rs.filter((r) => r.status === "fulfilled").map((r) => r.value.status);
    assert.equal(ok.filter((s) => s === "confirmed").length, 5);
    assert.equal(ok.filter((s) => s === "waitlisted").length, 5);
    assert.equal(rs.filter((r) => r.status === "rejected").length, 20);
    assert.deepEqual(await counters(db, id), { c: 5, w: 5 });
    // The same devotee pressing twice at once still gets one sign-up.
    const twin = await openEvent(db, admin, { slug: "akhand-path", kind: "participant" });
    const p = await devotee(db);
    await Promise.allSettled([register(db, p.id, "akhand-path", { name: "P" }, T0), register(db, p.id, "akhand-path", { name: "P" }, T0)]);
    assert.equal((await db.select().from(eventRegistrations).where(and(eq(eventRegistrations.eventId, twin), eq(eventRegistrations.devoteeId, p.id)))).length, 1);
    // The DB itself refuses an overbooked counter.
    await assert.rejects(db.update(events).set({ confirmed: 6 }).where(eq(events.id, id)));
  } finally {
    await close();
  }
});

test("staff edits: capacity up promotes; not below confirmed; times locked once people signed up; cancel tells everyone", async () => {
  const { db, close } = await freshDb();
  try {
    const admin = await staff(db, "temple_staff");
    const id = await openEvent(db, admin);
    const ds = [];
    for (let i = 0; i < 4; i++) ds.push(await devotee(db));
    for (const [i, d] of ds.entries()) await register(db, d.id, "bhandara-sevak", { name: `N${"abcd"[i]}` }, later(i * 1000));
    await assert.rejects(updateEvent(db, admin, id, form({ capacity: "1" }), UTSAV, meta()), inputErr("capacity"));
    await assert.rejects(updateEvent(db, admin, id, form({ waitlistMax: "1" }), UTSAV, meta()), inputErr("waitlistMax"));
    await assert.rejects(updateEvent(db, admin, id, form({ startsAt: "2027-01-21T06:00", endsAt: "" }), UTSAV, meta()), inputErr("startsAt", /cancel the event/));
    await assert.rejects(updateEvent(db, admin, id, form({ slug: "new-slug" }), UTSAV, meta()), inputErr("startsAt"));
    await assert.rejects(setEventOpen(db, admin, id, false, meta()), inputErr("id"), "can't hide an event people signed up for");
    const r = await updateEvent(db, admin, id, form({ capacity: "3", titleEn: "Bhandara sevaks" }), UTSAV, meta());
    assert.equal(r.promoted, 1);
    assert.deepEqual(await counters(db, id), { c: 3, w: 1 });
    const staffView = await eventForStaff(db, admin, id);
    assert.equal(staffView.registrations.length, 4);
    assert.ok(staffView.registrations.every((x) => /xxxxx/.test(x.phone)), "phones masked for staff");
    await assert.rejects(cancelEvent(db, admin, id, "", meta()), inputErr("reason"));
    const c = await cancelEvent(db, admin, id, "बारिश · Heavy rain", meta());
    assert.equal(c.cancelled, 4);
    assert.equal((await queued(db, "event_cancelled")).length, 4);
    assert.deepEqual(await counters(db, id), { c: 0, w: 0 });
    assert.equal((await listOpenEvents(db, T0)).length, 0);
    await assert.rejects(register(db, ds[0].id, "bhandara-sevak", { name: "X" }, T0), inputErr("event"));
    await assert.rejects(cancelEvent(db, admin, id, "again", meta()), inputErr("id"));
  } finally {
    await close();
  }
});

test("messages: name, title and time only; erased devotees get nothing; no channel = retry", async () => {
  const { db, close } = await freshDb();
  try {
    const admin = await staff(db, "admin");
    await openEvent(db, admin);
    const d = await devotee(db, { email: "bhakt@example.invalid" });
    await register(db, d.id, "bhandara-sevak", { name: "Ram Kumar" }, T0);
    const sent = [];
    const channels = {
      email: { send: async (m) => sent.push({ ch: "email", ...m }) },
      whatsapp: { send: async (m) => sent.push({ ch: "wa", ...m }) },
    };
    const handlers = eventJobs(db, channels, { url: "https://example.invalid", templeName: "Mandir" });
    const run = await runDueJobs(db, handlers, later(60_000));
    assert.ok(run.ran >= 1 && run.failed === 0);
    const email = sent.find((s) => s.ch === "email");
    const wa = sent.find((s) => s.ch === "wa");
    assert.equal(email.to, "bhakt@example.invalid");
    assert.match(email.text, /Ram Kumar/);
    assert.match(email.text, /भंडारा सेवक/);
    assert.match(email.text, /https:\/\/example\.invalid\/khata\/karyakram/);
    assert.equal(wa.to, d.phone);
    assert.equal(wa.event, "event_confirmed");
    const none = eventJobs(db, { email: null, whatsapp: null }, { url: "https://example.invalid", templeName: "Mandir" });
    await assert.rejects(none[EVENT_JOB]({ registrationId: (await db.select().from(eventRegistrations))[0].id, message: "confirmed" }, T0), /not configured/);
    await assert.rejects(none[EVENT_JOB]({ registrationId: "x", message: "hacked" }, T0), /unknown/);
  } finally {
    await close();
  }
});

test("erasure frees the seat for the next person, deletes sign-ups; export lists them; retention 90 days", async () => {
  const { db, close } = await freshDb();
  try {
    const admin = await staff(db, "admin");
    const id = await openEvent(db, admin, { capacity: "1", waitlistMax: "1" });
    const a = await devotee(db);
    const b = await devotee(db);
    await register(db, a.id, "bhandara-sevak", { name: "A" }, T0);
    await register(db, b.id, "bhandara-sevak", { name: "B" }, later(1000));
    const x = await exportData(db, a.id, T0);
    assert.equal(x.eventSignUps.length, 1);
    assert.equal(x.eventSignUps[0].status, "confirmed");
    await eraseAccount(db, a.id, "DELETE", cmeta(later(2000)));
    assert.equal((await db.select().from(eventRegistrations).where(eq(eventRegistrations.devoteeId, a.id))).length, 0);
    assert.equal((await myRegistrations(db, b.id, T0))[0].status, "confirmed", "the waiting devotee got the seat");
    assert.deepEqual(await counters(db, id), { c: 1, w: 0 });
    // Retention: the event ends 20 Jan 2027 14:00 IST; sign-ups go 90 days later.
    assert.equal(await purgeRegistrations(db, new Date("2027-04-15T00:00:00Z")), 0);
    assert.equal(await purgeRegistrations(db, new Date("2027-04-21T00:00:00Z")), 1);
    assert.equal((await db.select().from(events)).length, 1, "the event row (no names) stays");
  } finally {
    await close();
  }
});
