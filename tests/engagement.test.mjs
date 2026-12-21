/**
 * Phase I (batch 1): path sankalps on the account, Ram naam lekhan (own proof-of-work, replay,
 * totals), their place in export/erasure, and the visit planner. In-memory PGlite.
 */
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { test } from "node:test";
import { eq } from "drizzle-orm";
import { openDb } from "../server/db/client.ts";
import { runMigrations } from "../server/db/migrate.ts";
import { devotees, pathSankalps, ramNaamDevotees, ramNaamSpent } from "../server/db/schema.ts";
import { eraseAccount, exportData } from "../server/devotee/rights.ts";
import { countPath, dropSankalp, listSankalps, MAX_OPEN_SANKALPS, startSankalp } from "../server/path/sankalp.ts";
import { checkProof, countPage, issueChallenge, MIN_PAGE_MS, CHALLENGE_TTL_MS, myPages, POW_BITS, powDigest, powKey, purgeSpent, sitePages, zeroBits } from "../server/ramnaam/ramnaam.ts";
import { InputError } from "../server/services/operations.ts";
import { planVisit } from "../lib/yatra-plan.ts";

const T0 = new Date("2027-01-10T04:00:00Z");
const later = (ms, from = T0) => new Date(from.getTime() + ms);
const cmeta = (now = T0) => ({ ipMasked: "10.0.0.0", userAgent: "test", now, noticeVersion: "terms@1.5;privacy@1.7;refund@1.4" });
const SLUGS = ["hanuman-chalisa", "hanuman-aarti"];
const KEY = powKey(randomBytes(32));

async function freshDb() {
  const handle = await openDb("pglite:memory", { production: false });
  await runMigrations(handle);
  return handle;
}
let phoneN = 0;
async function devotee(db) {
  const [d] = await db.insert(devotees).values({ phone: `+9197657${String(10000 + ++phoneN).slice(-5)}`, phoneVerifiedAt: T0 }).returning();
  return d;
}
/** Solves a challenge the way the browser does (counter until enough leading zero bits). */
function solve(token) {
  const bits = Number(token.split(".")[2]);
  for (let i = 0; ; i++) if (zeroBits(powDigest(token, String(i))) >= bits) return String(i);
}
const inputErr = (field, re) => (e) => e instanceof InputError && e.field === field && (!re || re.test(e.message));

/* ---------- path sankalps ---------- */

test("sankalp: start validates path + goal, reuses an open one, and caps open sankalps", async () => {
  const { db, close } = await freshDb();
  try {
    const d = await devotee(db);
    await assert.rejects(startSankalp(db, d.id, { pathSlug: "not-a-path", goal: 11 }, SLUGS, T0), inputErr("path"));
    await assert.rejects(startSankalp(db, d.id, { pathSlug: "hanuman-chalisa", goal: 12 }, SLUGS, T0), inputErr("goal"));
    await assert.rejects(startSankalp(db, d.id, { pathSlug: "hanuman-chalisa", goal: "11; drop" }, SLUGS, T0), inputErr("goal"));
    const a = await startSankalp(db, d.id, { pathSlug: "hanuman-chalisa", goal: 11 }, SLUGS, T0);
    const b = await startSankalp(db, d.id, { pathSlug: "hanuman-chalisa", goal: 108 }, SLUGS, T0);
    assert.equal(b.id, a.id, "one open sankalp per path");
    assert.equal(b.goal, 11);
    // Cap: many known slugs, one devotee.
    const many = Array.from({ length: MAX_OPEN_SANKALPS + 1 }, (_, i) => `path-${i}`);
    for (let i = 0; i < MAX_OPEN_SANKALPS - 1; i++) await startSankalp(db, d.id, { pathSlug: many[i], goal: 7 }, many, T0);
    await assert.rejects(startSankalp(db, d.id, { pathSlug: many[MAX_OPEN_SANKALPS], goal: 7 }, many, T0), inputErr("goal", /at most/));
  } finally {
    await close();
  }
});

test("sankalp: +1 counts to the goal, closes itself, then refuses; only the owner can count or drop", async () => {
  const { db, close } = await freshDb();
  try {
    const d = await devotee(db);
    const other = await devotee(db);
    const s = await startSankalp(db, d.id, { pathSlug: "hanuman-aarti", goal: 7 }, SLUGS, T0);
    await assert.rejects(countPath(db, other.id, s.id, T0), inputErr("sankalp"), "another devotee can't count it");
    await assert.rejects(dropSankalp(db, other.id, s.id), inputErr("sankalp"), "another devotee can't drop it");
    await assert.rejects(countPath(db, d.id, "../etc", T0), inputErr("sankalp"));
    let last;
    for (let i = 0; i < 7; i++) last = await countPath(db, d.id, s.id, later(i * 1000));
    assert.equal(last.count, 7);
    assert.ok(last.completedAt, "closed at the goal");
    await assert.rejects(countPath(db, d.id, s.id, T0), inputErr("sankalp"), "no count past the goal");
    await assert.rejects(dropSankalp(db, d.id, s.id), inputErr("sankalp"), "a completed sankalp stays");
    const list = await listSankalps(db, d.id);
    assert.equal(list.open.length, 0);
    assert.equal(list.done.length, 1);
    // A new one for the same path can start after completion.
    const again = await startSankalp(db, d.id, { pathSlug: "hanuman-aarti", goal: 11 }, SLUGS, T0);
    assert.notEqual(again.id, s.id);
    await dropSankalp(db, d.id, again.id);
    assert.equal((await listSankalps(db, d.id)).open.length, 0);
  } finally {
    await close();
  }
});

test("sankalp: parallel +1 from two tabs never passes the goal (conditional UPDATE + DB check)", async () => {
  const { db, close } = await freshDb();
  try {
    const d = await devotee(db);
    const s = await startSankalp(db, d.id, { pathSlug: "hanuman-chalisa", goal: 7 }, SLUGS, T0);
    const results = await Promise.allSettled(Array.from({ length: 12 }, () => countPath(db, d.id, s.id, T0)));
    assert.equal(results.filter((r) => r.status === "fulfilled").length, 7);
    const [row] = await db.select().from(pathSankalps).where(eq(pathSankalps.id, s.id));
    assert.equal(row.count, 7);
    await assert.rejects(db.update(pathSankalps).set({ count: 8 }).where(eq(pathSankalps.id, s.id)), "DB check: count <= goal");
  } finally {
    await close();
  }
});

/* ---------- Ram naam ---------- */

test("ram naam: a solved, old-enough, untampered challenge passes checkProof", () => {
  const token = issueChallenge(KEY, T0);
  const sol = solve(token);
  assert.equal(typeof checkProof(KEY, token, sol, later(MIN_PAGE_MS)), "string");
  assert.ok(zeroBits(powDigest(token, sol)) >= POW_BITS);
});

test("ram naam: too fast, expired, tampered, wrong key, low bits and bad solutions are refused", () => {
  const token = issueChallenge(KEY, T0);
  const sol = solve(token);
  assert.throws(() => checkProof(KEY, token, sol, later(MIN_PAGE_MS - 1)), inputErr("page", /too fast/));
  assert.throws(() => checkProof(KEY, token, sol, later(CHALLENGE_TTL_MS + 1)), inputErr("page", /expired/));
  assert.throws(() => checkProof(powKey(randomBytes(32)), token, sol, later(MIN_PAGE_MS)), inputErr("page", /invalid/), "another key");
  // Backdating the issue time breaks the tag.
  const [n, , b, mac] = token.split(".");
  assert.throws(() => checkProof(KEY, `${n}.${T0.getTime() - MIN_PAGE_MS}.${b}.${mac}`, sol, T0), inputErr("page", /invalid/));
  // A server-signed challenge with too few bits (e.g. 1) is still refused.
  const easy = issueChallenge(KEY, T0, 1);
  assert.throws(() => checkProof(KEY, easy, solve(easy), later(MIN_PAGE_MS)), inputErr("page", /invalid/));
  for (const bad of [undefined, "", "-1", "1e3", "1234567890123", "abc"]) assert.throws(() => checkProof(KEY, token, bad, later(MIN_PAGE_MS)), inputErr("page"));
  for (const bad of [undefined, 42, "a.b.c", "x".repeat(200)]) assert.throws(() => checkProof(KEY, bad, sol, later(MIN_PAGE_MS)), inputErr("page"));
  // A wrong solution (not enough zero bits) is refused.
  let wrong = 0;
  while (zeroBits(powDigest(token, String(wrong))) >= POW_BITS) wrong++;
  assert.throws(() => checkProof(KEY, token, String(wrong), later(MIN_PAGE_MS)), inputErr("page", /invalid/));
});

test("ram naam: a page counts once (replay refused), adds to the site and the devotee's total", async () => {
  const { db, close } = await freshDb();
  try {
    const d = await devotee(db);
    const now = later(MIN_PAGE_MS);
    const t1 = issueChallenge(KEY, T0);
    const s1 = solve(t1);
    assert.deepEqual(await countPage(db, KEY, { token: t1, solution: s1 }, null, now), { sitePages: 1, myPages: null });
    await assert.rejects(countPage(db, KEY, { token: t1, solution: s1 }, null, now), inputErr("page", /already counted/));
    await assert.rejects(countPage(db, KEY, { token: t1, solution: s1 }, d.id, now), inputErr("page", /already counted/), "nor by signing in");
    const t2 = issueChallenge(KEY, T0);
    assert.deepEqual(await countPage(db, KEY, { token: t2, solution: solve(t2) }, d.id, now), { sitePages: 2, myPages: 1 });
    // Parallel replays of one fresh token: exactly one wins.
    const t3 = issueChallenge(KEY, T0);
    const s3 = solve(t3);
    const rs = await Promise.allSettled(Array.from({ length: 5 }, () => countPage(db, KEY, { token: t3, solution: s3 }, d.id, now)));
    assert.equal(rs.filter((r) => r.status === "fulfilled").length, 1);
    assert.equal(await sitePages(db), 3);
    assert.equal(await myPages(db, d.id), 2);
    // Retention: spent tags go after a day.
    assert.equal(await purgeSpent(db, later(86_400_000 - 1, now)), 0);
    assert.equal(await purgeSpent(db, later(86_400_001, now)), 3);
    assert.equal((await db.select().from(ramNaamSpent)).length, 0);
  } finally {
    await close();
  }
});

/* ---------- rights ---------- */

test("export includes sankalps and Ram naam; erasure removes them (site total stays, it has no names)", async () => {
  const { db, close } = await freshDb();
  try {
    const d = await devotee(db);
    const s = await startSankalp(db, d.id, { pathSlug: "hanuman-chalisa", goal: 11 }, SLUGS, T0);
    await countPath(db, d.id, s.id, T0);
    const t = issueChallenge(KEY, T0);
    await countPage(db, KEY, { token: t, solution: solve(t) }, d.id, later(MIN_PAGE_MS));
    const x = await exportData(db, d.id, T0);
    assert.equal(x.pathSankalps.length, 1);
    assert.equal(x.pathSankalps[0].count, 1);
    assert.deepEqual({ pages: x.ramNaam.pages, naam: x.ramNaam.naam }, { pages: 1, naam: 108 });
    await eraseAccount(db, d.id, "DELETE", cmeta());
    assert.equal((await db.select().from(pathSankalps).where(eq(pathSankalps.devoteeId, d.id))).length, 0);
    assert.equal((await db.select().from(ramNaamDevotees).where(eq(ramNaamDevotees.devoteeId, d.id))).length, 0);
    assert.equal(await sitePages(db), 1);
  } finally {
    await close();
  }
});

/* ---------- visit planner ---------- */

const config = {
  base: { darshan: [{ id: "daily", start: "05:00", end: "22:00" }], aarti: [{ id: "sandhya", time: "19:00" }, { id: "mangala", time: "05:30" }] },
  weekdays: [{ id: "tue-sat", weekdays: [2, 6], note: { hi: "विशेष", en: "Special" } }],
  dates: [
    { id: "eclipse", from: "2027-01-12", to: "2027-01-13", closed: true },
    { id: "mela", from: "2027-01-14", to: "2027-01-14", darshan: [{ id: "mela", start: "04:00", end: "23:00" }], note: { hi: "मेला", en: "Mela" } },
  ],
};
const places = ["triveni", "akshayavat", "fort"];

test("planner: one day orders snan, darshan, morning aarti, places, evening aarti; Sangam not listed twice", () => {
  const plan = planVisit(config, { date: "2027-01-10", days: 1, sangam: true, places });
  assert.equal(plan.days.length, 1);
  assert.deepEqual(
    plan.days[0].steps.map((s) => (s.kind === "place" || s.kind === "aarti" ? `${s.kind}:${s.id}` : s.kind)),
    ["snan", "darshan", "aarti:mangala", "place:akshayavat", "place:fort", "aarti:sandhya"],
  );
  assert.deepEqual(plan.days[0].steps[1], { kind: "darshan", start: "05:00", end: "22:00" });
  const noSnan = planVisit(config, { date: "2027-01-10", days: 1, sangam: false, places });
  assert.ok(noSnan.days[0].steps.some((s) => s.kind === "place" && s.id === "triveni"));
  assert.ok(!noSnan.days[0].steps.some((s) => s.kind === "snan"));
});

test("planner: two days split temple and places; date rules (mela hours, notes) apply", () => {
  const plan = planVisit(config, { date: "2027-01-14", days: 2, sangam: true, places });
  assert.deepEqual(plan.days.map((d) => d.date), ["2027-01-14", "2027-01-15"]);
  assert.ok(!plan.days[0].steps.some((s) => s.kind === "place"));
  assert.deepEqual(plan.days[0].steps[1], { kind: "darshan", start: "04:00", end: "23:00" }, "mela hours from the date rule");
  assert.deepEqual(plan.days[0].notes.map((n) => n.en), ["Mela"]);
  assert.ok(plan.days[1].steps.some((s) => s.kind === "place" && s.id === "fort"));
  assert.ok(!plan.days[1].steps.some((s) => s.kind === "snan"));
  assert.equal(plan.nextOpen, null);
});

test("planner: a closed day has no steps and points to the next open day", () => {
  const plan = planVisit(config, { date: "2027-01-12", days: 2, sangam: false, places });
  assert.ok(plan.days.every((d) => d.closed && d.steps.length === 0));
  assert.equal(plan.nextOpen, "2027-01-14");
  assert.throws(() => planVisit(config, { date: "12-01-2027", days: 1, sangam: false, places }));
});
