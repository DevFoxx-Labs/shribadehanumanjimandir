// Run: npm test. AUTH_ENCRYPTION_KEY rotation (known-gaps #63): the current key seals, previous
// keys only open; a staff TOTP secret sealed with an old key is re-sealed on the next sign-in.
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { test } from "node:test";
import { eq } from "drizzle-orm";
import { loadKey, open, openWithKeyring, seal } from "../server/auth/crypto.ts";
import { confirmEnrollment, createStaff, signInWithPassword, startEnrollment, verifySecondFactor } from "../server/auth/login.ts";
import { totpCodeAt } from "../server/auth/totp.ts";
import { openDb } from "../server/db/client.ts";
import { runMigrations } from "../server/db/migrate.ts";
import { staffUsers } from "../server/db/schema.ts";

const b64 = () => randomBytes(32).toString("base64");
const T0 = new Date("2027-01-10T04:00:00Z");
const meta = (now = T0) => ({ ipMasked: "10.0.0.0", userAgent: "test", now });
const PASSWORD = "correct horse battery";

test("keyring: the current key seals; a previous key still opens; an unknown key does not", () => {
  const oldB64 = b64();
  const newB64 = b64();
  const oldKey = loadKey(oldB64);
  const sealedOld = seal("ABCDE1234F", oldKey);

  const rotated = loadKey(newB64, ` ${b64()} , ${oldB64} `);
  assert.deepEqual(openWithKeyring(sealedOld, rotated), { plain: "ABCDE1234F", stale: true });
  assert.equal(open(sealedOld, rotated), "ABCDE1234F");
  const sealedNew = seal("x", rotated);
  assert.deepEqual(openWithKeyring(sealedNew, rotated), { plain: "x", stale: false });
  assert.throws(() => open(sealedNew, oldKey), "the old key can't open what the new one sealed");

  const withoutPrevious = loadKey(newB64);
  assert.throws(() => open(sealedOld, withoutPrevious), "once the old key is removed, its secrets can't be opened");
});

test("keyring fails closed on a malformed key, current or previous", () => {
  assert.throws(() => loadKey(undefined));
  assert.throws(() => loadKey(""));
  assert.throws(() => loadKey(randomBytes(16).toString("base64")));
  assert.throws(() => loadKey(b64(), "not-a-key"), /AUTH_ENCRYPTION_KEY_PREVIOUS/);
  assert.throws(() => loadKey(b64(), `${b64()},${randomBytes(31).toString("base64")}`), /AUTH_ENCRYPTION_KEY_PREVIOUS/);
  assert.doesNotThrow(() => loadKey(b64(), " , "));
});

test("a TOTP secret sealed with the old key still signs in and is re-sealed with the new key", async () => {
  const handle = await openDb("pglite:memory", { production: false });
  await runMigrations(handle);
  const { db } = handle;
  try {
    const oldB64 = b64();
    const oldKey = loadKey(oldB64);
    const email = "staff@example.org";
    const { id } = await createStaff(db, null, { email, name: "Test", role: "temple_staff", password: PASSWORD }, meta());
    const first = await signInWithPassword(db, { email, password: PASSWORD }, meta());
    const setup = await startEnrollment(db, first.token, oldKey, "Test", T0);
    assert.equal((await confirmEnrollment(db, { token: first.token, code: totpCodeAt(setup.secret, T0) }, oldKey, meta())).ok, true);

    const newKey = loadKey(b64(), oldB64);
    const later = new Date(T0.getTime() + 60_000);
    const pending = await signInWithPassword(db, { email, password: PASSWORD }, meta(later));
    assert.equal((await verifySecondFactor(db, { token: pending.token, code: totpCodeAt(setup.secret, later) }, newKey, meta(later))).ok, true);

    const [row] = await db.select({ enc: staffUsers.totpSecretEnc }).from(staffUsers).where(eq(staffUsers.id, id));
    assert.deepEqual(openWithKeyring(row.enc, newKey), { plain: setup.secret, stale: false }, "re-sealed with the current key");
    assert.throws(() => open(row.enc, oldKey), "the old key no longer opens it");

    // After re-sealing, the old key can go: sign-in works with the new key alone.
    const onlyNew = loadKey(newKey.toString("base64"));
    const later2 = new Date(T0.getTime() + 120_000);
    const again = await signInWithPassword(db, { email, password: PASSWORD }, meta(later2));
    assert.equal((await verifySecondFactor(db, { token: again.token, code: totpCodeAt(setup.secret, later2) }, onlyNew, meta(later2))).ok, true);
  } finally {
    await handle.close();
  }
});
