// Run: pnpm test. PRD v2 GLB-13 / §8: money modules exist only in official mode, with their flag
// exactly "true" and the registered trust named; prasad also needs FSSAI. Everything fails closed.
import assert from "node:assert/strict";
import { test } from "node:test";
import { commerceReady, readFeatures, readSiteUrl, readStatus } from "../lib/site.ts";

const ready = {
  RAMDOOT_STATUS: "official",
  RAMDOOT_TRUST_NAME: "Example Trust",
  RAMDOOT_FSSAI_NO: "12345678901234",
  FEATURE_DONATIONS: "true",
  FEATURE_SEVA_BOOKING: "true",
  FEATURE_PRASAD_SHOP: "true",
  FEATURE_LIVE_DARSHAN: "true",
  FEATURE_ADMIN: "true",
};

test("status is independent unless exactly 'official'", () => {
  assert.equal(readStatus({}), "independent");
  assert.equal(readStatus({ RAMDOOT_STATUS: "Official " }), "independent");
  assert.equal(readStatus({ RAMDOOT_STATUS: " official " }), "official");
});

test("everything on when every condition is met", () => {
  assert.deepEqual(readFeatures(ready), { donations: true, sevaBooking: true, prasadShop: true, checkout: true, liveDarshan: true, admin: true });
});

test("independent mode forces every public module off, whatever the flags say", () => {
  // The staff admin is not a public module: it only follows its own kill switch.
  assert.deepEqual(readFeatures({ ...ready, RAMDOOT_STATUS: "independent" }), { donations: false, sevaBooking: false, prasadShop: false, checkout: false, liveDarshan: false, admin: true });
});

test("staff admin is on only when FEATURE_ADMIN is exactly 'true'", () => {
  for (const value of [undefined, "", "1", "yes", "TRUE", "false"]) {
    assert.equal(readFeatures({ ...ready, FEATURE_ADMIN: value }).admin, false, `FEATURE_ADMIN=${value}`);
  }
});

test("money modules need the trust's legal name", () => {
  const f = readFeatures({ ...ready, RAMDOOT_TRUST_NAME: "  " });
  assert.equal(f.donations, false);
  assert.equal(f.sevaBooking, false);
  assert.equal(f.prasadShop, false);
  assert.equal(f.liveDarshan, true);
});

test("checkout exists only while a money module is on", () => {
  assert.equal(readFeatures({ ...ready, FEATURE_DONATIONS: "false", FEATURE_SEVA_BOOKING: "false", FEATURE_PRASAD_SHOP: "false" }).checkout, false);
  assert.equal(readFeatures({ ...ready, FEATURE_SEVA_BOOKING: "false", FEATURE_PRASAD_SHOP: "false" }).checkout, true);
  assert.equal(readFeatures({ ...ready, RAMDOOT_TRUST_NAME: "" }).checkout, false, "no trust name, no money module, no checkout");
});

test("commerce runs only with a money module on and every secret present (fails closed)", () => {
  const all = { ...ready, NODE_ENV: "production", DATABASE_URL: "postgres://x", AUTH_ENCRYPTION_KEY: Buffer.alloc(32, 1).toString("base64"), RAZORPAY_KEY_ID: "rzp_test_abcdefgh12", RAZORPAY_KEY_SECRET: "s", RAZORPAY_WEBHOOK_SECRET: "w", MSG91_AUTH_KEY: "k", MSG91_OTP_TEMPLATE_ID: "t" };
  assert.equal(commerceReady(all), true);
  for (const missing of ["DATABASE_URL", "AUTH_ENCRYPTION_KEY", "RAZORPAY_KEY_ID", "RAZORPAY_KEY_SECRET", "RAZORPAY_WEBHOOK_SECRET", "MSG91_AUTH_KEY"]) {
    assert.equal(commerceReady({ ...all, [missing]: "" }), false, missing);
  }
  assert.equal(commerceReady({ ...all, RAZORPAY_KEY_ID: "pk_live_123" }), false);
  assert.equal(commerceReady({ ...all, FEATURE_DONATIONS: "false", FEATURE_SEVA_BOOKING: "false", FEATURE_PRASAD_SHOP: "false" }), false);
  assert.equal(commerceReady({ ...all, MSG91_AUTH_KEY: "", NODE_ENV: "development" }), true, "dev may print codes to its terminal");
});

test("prasad needs an FSSAI number", () => {
  assert.equal(readFeatures({ ...ready, RAMDOOT_FSSAI_NO: "" }).prasadShop, false);
});

test("flags are on only when exactly 'true'", () => {
  for (const value of [undefined, "", "1", "yes", "TRUE", "false"]) {
    assert.equal(readFeatures({ ...ready, FEATURE_DONATIONS: value }).donations, false, `FEATURE_DONATIONS=${value}`);
  }
});

test("SITE_URL fails closed in production and drops trailing slashes", () => {
  assert.throws(() => readSiteUrl({ NODE_ENV: "production" }));
  assert.equal(readSiteUrl({ NODE_ENV: "production", SITE_URL: "https://example.org/" }), "https://example.org");
  assert.equal(readSiteUrl({}), "http://localhost:3000");
});
