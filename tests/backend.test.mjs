// Run: pnpm test. Phase C backend on a throwaway in-memory PGlite (real Postgres in WASM):
// migrations, append-only audit log, staff sign-in + mandatory TOTP, sessions, throttles,
// permissions and the staff operations. Each test opens its own empty database.
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { test } from "node:test";
import { sql } from "drizzle-orm";
import { resolveDay } from "../lib/timings.ts";
import { recordAudit } from "../server/audit.ts";
import { can, ForbiddenError } from "../server/authz.ts";
import { loadKey, maskIp, open, seal } from "../server/auth/crypto.ts";
import { changePassword, confirmEnrollment, createStaff, signInWithPassword, startEnrollment, verifySecondFactor } from "../server/auth/login.ts";
import { readSession, SESSION_IDLE_MS } from "../server/auth/sessions.ts";
import { totpCodeAt } from "../server/auth/totp.ts";
import { describeDatabase, openDb, parseDatabaseUrl } from "../server/db/client.ts";
import { runMigrations } from "../server/db/migrate.ts";
import { auditLog, notices } from "../server/db/schema.ts";
import {
  addTimingOverride,
  addUtsavDate,
  currentCrowd,
  InputError,
  listActiveOverrides,
  overridesToDateRules,
  publishNotice,
  setCrowdLevel,
} from "../server/services/operations.ts";

const key = randomBytes(32);
const T0 = new Date("2027-01-10T04:00:00Z");
const meta = (now = T0) => ({ ipMasked: "10.0.0.0", userAgent: "test", now });
const PASSWORD = "correct horse battery";

async function freshDb() {
  const handle = await openDb("pglite:memory", { production: false });
  await runMigrations(handle);
  return handle;
}

/** Drizzle wraps the database error; the trigger's message is on `cause`. */
const appendOnly = (e) => /append-only/.test(`${e?.message} ${e?.cause?.message}`);

async function auditCount(db) {
  const [r] = await db.select({ n: sql`count(*)::int` }).from(auditLog);
  return r.n;
}

/** A staff member who has finished 2FA set-up; returns a full session token and the secret. */
async function enrolledStaff(db, role = "temple_staff", email = "staff@example.org") {
  const { id } = await createStaff(db, null, { email, name: "Test", role, password: PASSWORD }, meta());
  const first = await signInWithPassword(db, { email, password: PASSWORD }, meta());
  assert.equal(first.ok, true);
  const setup = await startEnrollment(db, first.token, key, "Test", T0);
  assert.equal(setup.ok, true);
  const done = await confirmEnrollment(db, { token: first.token, code: totpCodeAt(setup.secret, T0) }, key, meta());
  assert.equal(done.ok, true);
  return { id, email, role, token: done.token, secret: setup.secret, actor: { id, email, role } };
}

test("DATABASE_URL parsing and environment description", () => {
  assert.equal(parseDatabaseUrl(undefined), null);
  assert.deepEqual(parseDatabaseUrl("pglite:memory"), { kind: "pglite", target: "memory" });
  assert.equal(parseDatabaseUrl("postgres://u:p@db.example.com/x").kind, "postgres");
  assert.throws(() => parseDatabaseUrl("mysql://x"));
  assert.match(describeDatabase("postgres://u:p@db.example.com/x"), /REMOTE \(treat as production\)/);
  assert.doesNotMatch(describeDatabase("postgres://u:secret@db.example.com/x"), /secret/);
});

test("PGlite is refused in production unless explicitly allowed for a local verify", async () => {
  await assert.rejects(openDb("pglite:memory", { production: true }), /development only/);
});

test("migrations apply and audit_log rejects UPDATE, DELETE and TRUNCATE", async () => {
  const { db, close } = await freshDb();
  await recordAudit(db, { actor: null, action: "test", entity: "x" });
  await assert.rejects(db.execute(sql`update audit_log set action = 'changed'`), appendOnly);
  await assert.rejects(db.execute(sql`delete from audit_log`), appendOnly);
  await assert.rejects(db.execute(sql`truncate audit_log`), appendOnly);
  assert.equal(await auditCount(db), 1);
  await close();
});

test("crypto: sealed secrets round-trip, tampering fails, a missing key fails closed, IPs are masked", () => {
  const sealed = seal("JBSWY3DPEHPK3PXP", key);
  assert.equal(open(sealed, key), "JBSWY3DPEHPK3PXP");
  const parts = sealed.split(".");
  parts[3] = Buffer.from("tampered").toString("base64url");
  assert.throws(() => open(parts.join("."), key));
  assert.throws(() => loadKey(undefined), /AUTH_ENCRYPTION_KEY/);
  assert.throws(() => loadKey(Buffer.alloc(16).toString("base64")), /32 random bytes/);
  assert.equal(maskIp("203.0.113.77"), "203.0.113.0");
  assert.equal(maskIp("2001:db8:85a3:1:2:3:4:5"), "2001:db8:85a3::");
});

test("authz: deny by default, least privilege per role", () => {
  assert.equal(can("admin", "staff.manage"), true);
  assert.equal(can("temple_staff", "crowd.update"), true);
  assert.equal(can("temple_staff", "utsav.dates"), false);
  assert.equal(can("temple_staff", "staff.manage"), false);
  assert.equal(can("content_editor", "timings.override"), false);
  assert.equal(can("pujari", "notice.publish"), false);
  assert.equal(can("superuser", "notice.publish"), false);
  assert.equal(can("admin", "drop.tables"), false);
  assert.equal(can(undefined, undefined), false);
});

test("sign-in: wrong password and unknown email get the same answer; no session before 2FA", async () => {
  const { db, close } = await freshDb();
  await createStaff(db, null, { email: "Staff@Example.org", name: "Test", role: "temple_staff", password: PASSWORD }, meta());
  assert.deepEqual(await signInWithPassword(db, { email: "staff@example.org", password: "wrong password!!" }, meta()), { ok: false, reason: "invalid" });
  assert.deepEqual(await signInWithPassword(db, { email: "nobody@example.org", password: PASSWORD }, meta()), { ok: false, reason: "invalid" });
  const ok = await signInWithPassword(db, { email: " STAFF@example.org ", password: PASSWORD }, meta());
  assert.equal(ok.ok, true);
  assert.equal(ok.needsEnrollment, true);
  const session = await readSession(db, ok.token, T0);
  assert.equal(session.mfaPassed, false, "a password alone never gives a full session");
  await close();
});

test("createStaff validates input and refuses a short password", async () => {
  const { db, close } = await freshDb();
  await assert.rejects(createStaff(db, null, { email: "a@b.co", name: "X", role: "temple_staff", password: "short" }, meta()), /at least 12/);
  await assert.rejects(createStaff(db, null, { email: "a@b.co", name: "X", role: "root", password: PASSWORD }, meta()), /unknown role/);
  await assert.rejects(createStaff(db, null, { email: "not-an-email", name: "X", role: "admin", password: PASSWORD }, meta()), /email/);
  await close();
});

test("2FA: enrolment gives a full session; a code can't be replayed; wrong codes are throttled", async () => {
  const { db, close } = await freshDb();
  const s = await enrolledStaff(db);
  assert.equal((await readSession(db, s.token, T0)).mfaPassed, true);

  const later = new Date(T0.getTime() + 60_000);
  const pending = await signInWithPassword(db, { email: s.email, password: PASSWORD }, meta(later));
  assert.equal(pending.needsEnrollment, false);
  // The code from enrolment (an older step) is refused: no replay.
  assert.equal((await verifySecondFactor(db, { token: pending.token, code: totpCodeAt(s.secret, T0) }, key, meta(later))).ok, false);
  const good = await verifySecondFactor(db, { token: pending.token, code: totpCodeAt(s.secret, later) }, key, meta(later));
  assert.equal(good.ok, true);
  assert.equal(await readSession(db, pending.token, later), null, "the half-signed-in session is replaced (no fixation)");
  // Same code again on a new pending session: refused.
  const again = await signInWithPassword(db, { email: s.email, password: PASSWORD }, meta(later));
  assert.equal((await verifySecondFactor(db, { token: again.token, code: totpCodeAt(s.secret, later) }, key, meta(later))).ok, false);
  for (let i = 0; i < 4; i++) await verifySecondFactor(db, { token: again.token, code: "000000" }, key, meta(later));
  assert.equal((await verifySecondFactor(db, { token: again.token, code: "000000" }, key, meta(later))).reason, "throttled");
  await close();
});

test("2FA set-up: a wrong code is audited; finishing set-up is audited as enrolment and sign-in", async () => {
  const { db, close } = await freshDb();
  const email = "new@example.org";
  await createStaff(db, null, { email, name: "New", role: "temple_staff", password: PASSWORD }, meta());
  const first = await signInWithPassword(db, { email, password: PASSWORD }, meta());
  const setup = await startEnrollment(db, first.token, key, "Test", T0);
  assert.equal((await confirmEnrollment(db, { token: first.token, code: "000000" }, key, meta())).ok, false);
  assert.equal((await confirmEnrollment(db, { token: first.token, code: totpCodeAt(setup.secret, T0) }, key, meta())).ok, true);
  const actions = (await db.select({ a: auditLog.action }).from(auditLog)).map((r) => r.a);
  assert.deepEqual(actions, ["staff.created_by_cli", "auth.code_failed", "auth.2fa_enrolled", "auth.signed_in"]);
  await close();
});

test("2FA can't be skipped: a pending session can't re-enrol an enrolled account", async () => {
  const { db, close } = await freshDb();
  const s = await enrolledStaff(db);
  const pending = await signInWithPassword(db, { email: s.email, password: PASSWORD }, meta());
  assert.deepEqual(await startEnrollment(db, pending.token, key, "Test", T0), { ok: false, reason: "invalid" });
  await close();
});

test("sessions: idle timeout ends them; a password change ends every other session", async () => {
  const { db, close } = await freshDb();
  const s = await enrolledStaff(db);
  assert.equal(await readSession(db, s.token, new Date(T0.getTime() + SESSION_IDLE_MS + 1000)), null);

  const t1 = new Date(T0.getTime() + 60_000);
  const p1 = await signInWithPassword(db, { email: s.email, password: PASSWORD }, meta(t1));
  const a = await verifySecondFactor(db, { token: p1.token, code: totpCodeAt(s.secret, t1) }, key, meta(t1));
  const t2 = new Date(T0.getTime() + 120_000);
  const p2 = await signInWithPassword(db, { email: s.email, password: PASSWORD }, meta(t2));
  const b = await verifySecondFactor(db, { token: p2.token, code: totpCodeAt(s.secret, t2) }, key, meta(t2));
  const changed = await changePassword(db, s.actor, { current: PASSWORD, next: "an even longer passphrase" }, meta(t2));
  assert.equal(changed.ok, true);
  assert.equal(await readSession(db, a.token, t2), null);
  assert.equal(await readSession(db, b.token, t2), null);
  assert.ok(await readSession(db, changed.token, t2), "this device gets a fresh session");
  await close();
});

test("throttle and lockout: 10 tries per email per window; 10 wrong passwords lock the account", async () => {
  const { db, close } = await freshDb();
  await createStaff(db, null, { email: "staff@example.org", name: "T", role: "temple_staff", password: PASSWORD }, meta());
  for (let i = 0; i < 10; i++) await signInWithPassword(db, { email: "staff@example.org", password: "wrong password!!" }, meta());
  const blocked = await signInWithPassword(db, { email: "staff@example.org", password: PASSWORD }, meta());
  assert.equal(blocked.reason, "throttled");
  assert.ok(blocked.retryAfter > 0);
  // After the window the right password is still refused: the account is locked for 15 min.
  const t = new Date(T0.getTime() + 15 * 60_000 - 5_000);
  const tooSoon = new Date(T0.getTime() + 15 * 60_000 + 1_000);
  assert.equal((await signInWithPassword(db, { email: "staff@example.org", password: PASSWORD }, meta(t))).ok, false);
  assert.equal((await signInWithPassword(db, { email: "staff@example.org", password: PASSWORD }, meta(tooSoon))).ok, true);
  await close();
});

test("operations: a forbidden role and bad input change nothing and write no audit row", async () => {
  const { db, close } = await freshDb();
  const editor = await enrolledStaff(db, "content_editor", "editor@example.org");
  const before = await auditCount(db);
  await assert.rejects(setCrowdLevel(db, editor.actor, "high", meta()), ForbiddenError);
  await assert.rejects(publishNotice(db, editor.actor, { level: "info", textHi: "", textEn: "x", hours: 2 }, meta()), InputError);
  await assert.rejects(publishNotice(db, editor.actor, { level: "<script>", textHi: "x", textEn: "x", hours: 2 }, meta()), InputError);
  await assert.rejects(publishNotice(db, editor.actor, { level: "info", textHi: "x", textEn: "x", hours: 9999 }, meta()), InputError);
  assert.equal(await auditCount(db), before);
  assert.equal((await db.select().from(notices)).length, 0);
  await close();
});

test("operations: each change and its audit row land together", async () => {
  const { db, close } = await freshDb();
  const staff = await enrolledStaff(db);
  const before = await auditCount(db);
  const { row, tags } = await publishNotice(db, staff.actor, { level: "urgent", textHi: "आज दर्शन जल्दी बंद", textEn: "Darshan closes early today", hours: 6 }, meta());
  assert.deepEqual(tags, ["notices"]);
  assert.equal(row.endsAt.getTime() - row.startsAt.getTime(), 6 * 3600_000);
  await setCrowdLevel(db, staff.actor, "very_high", meta());
  assert.equal((await currentCrowd(db)).level, "very_high");
  assert.equal(await auditCount(db), before + 2);
  const [last] = await db.select().from(auditLog).orderBy(sql`id desc`).limit(1);
  assert.equal(last.actorEmail, staff.email);
  assert.deepEqual(last.after, { level: "very_high" });
  await close();
});

test("timing overrides: validated, never in the past, and the engine applies a closure", async () => {
  const { db, close } = await freshDb();
  const staff = await enrolledStaff(db);
  const ids = { darshan: ["daily"], aarti: ["mangala", "sandhya"] };
  await assert.rejects(addTimingOverride(db, staff.actor, { fromDate: "2027-01-01", toDate: "2027-01-02", closed: "on" }, ids, meta()), /past/);
  await assert.rejects(addTimingOverride(db, staff.actor, { fromDate: "2027-01-12", toDate: "2027-01-11", closed: "on" }, ids, meta()), InputError);
  await assert.rejects(addTimingOverride(db, staff.actor, { fromDate: "2027-01-12", toDate: "2027-01-12", darshan: [{ id: "evil", start: "05:00", end: "22:00" }] }, ids, meta()), InputError);
  await assert.rejects(addTimingOverride(db, staff.actor, { fromDate: "2027-01-12", toDate: "2027-01-12", darshan: [{ id: "daily", start: "25:00", end: "22:00" }] }, ids, meta()), InputError);
  await addTimingOverride(db, staff.actor, { fromDate: "2027-01-12", toDate: "2027-01-12", closed: "on", noteHi: "ग्रहण", noteEn: "Eclipse" }, ids, meta());
  await addTimingOverride(db, staff.actor, { fromDate: "2027-01-14", toDate: "2027-01-15", darshan: [{ id: "daily", start: "03:00", end: "23:30" }] }, ids, meta());
  const rules = overridesToDateRules(await listActiveOverrides(db, "2027-01-10"));
  const config = { base: { darshan: [{ id: "daily", start: "05:00", end: "22:00" }], aarti: [{ id: "mangala", time: "05:30" }] }, dates: rules };
  assert.equal(resolveDay(config, "2027-01-12").closed, true);
  assert.equal(resolveDay(config, "2027-01-14").darshan[0].start, "03:00");
  assert.equal(resolveDay(config, "2027-01-13").darshan[0].start, "05:00");
  await close();
});

test("festival dates: only known slugs, no duplicates", async () => {
  const { db, close } = await freshDb();
  const editor = await enrolledStaff(db, "content_editor", "editor@example.org");
  const slugs = ["hanuman-jayanti"];
  await assert.rejects(addUtsavDate(db, editor.actor, { slug: "../etc", date: "2027-04-20" }, slugs, meta()), InputError);
  await addUtsavDate(db, editor.actor, { slug: "hanuman-jayanti", date: "2027-04-20" }, slugs, meta());
  await assert.rejects(addUtsavDate(db, editor.actor, { slug: "hanuman-jayanti", date: "2027-04-20" }, slugs, meta()), /already/);
  await close();
});
