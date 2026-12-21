// Run: pnpm test. PRD v2 GLB-13 / §8: money modules exist only in official mode, with their flag
// exactly "true" and the registered trust named; prasad also needs FSSAI. Everything fails closed.
import assert from "node:assert/strict";
import { test } from "node:test";
import { commerceReady, readFeatures, readGst, readSiteUrl, readStatus, readVapid, reminderChannels, remindersReady } from "../lib/site.ts";

const ready = {
  RAMDOOT_STATUS: "official",
  RAMDOOT_TRUST_NAME: "Example Trust",
  RAMDOOT_FSSAI_NO: "12345678901234",
  RAMDOOT_TRUST_REG_NO: "REG-1",
  RAMDOOT_TRUST_PAN: "AAATE0000E",
  RAMDOOT_GST_MODE: "bill_of_supply",
  FEATURE_DONATIONS: "true",
  FEATURE_SEVA_BOOKING: "true",
  FEATURE_PRASAD_SHOP: "true",
  FEATURE_LIVE_DARSHAN: "true",
  FEATURE_AARTI_REMINDERS: "true",
  FEATURE_ADMIN: "true",
  FEATURE_RAM_NAAM: "true",
  FEATURE_EVENTS: "true",
  FEATURE_TRANSPARENCY: "true",
  DATABASE_URL: "postgres://x",
  AUTH_ENCRYPTION_KEY: Buffer.alloc(32, 1).toString("base64"),
};

test("status is independent unless exactly 'official'", () => {
  assert.equal(readStatus({}), "independent");
  assert.equal(readStatus({ RAMDOOT_STATUS: "Official " }), "independent");
  assert.equal(readStatus({ RAMDOOT_STATUS: " official " }), "official");
});

test("everything on when every condition is met", () => {
  assert.deepEqual(readFeatures(ready), { donations: true, sevaBooking: true, prasadShop: true, checkout: true, liveDarshan: true, aartiReminders: true, ramNaam: true, events: true, transparency: true, admin: true });
});

test("independent mode forces every public module off, whatever the flags say", () => {
  // The staff admin is not a public module: it only follows its own kill switch.
  assert.deepEqual(readFeatures({ ...ready, RAMDOOT_STATUS: "independent" }), { donations: false, sevaBooking: false, prasadShop: false, checkout: false, liveDarshan: false, aartiReminders: false, ramNaam: false, events: false, transparency: false, admin: true });
});

test("Ram naam needs its flag, a database and a valid 32-byte AUTH key (fails closed)", () => {
  for (const value of [undefined, "", "1", "TRUE", "false"]) assert.equal(readFeatures({ ...ready, FEATURE_RAM_NAAM: value }).ramNaam, false, `FEATURE_RAM_NAAM=${value}`);
  assert.equal(readFeatures({ ...ready, DATABASE_URL: "" }).ramNaam, false, "no database");
  for (const key of [undefined, "", "short", Buffer.alloc(16, 1).toString("base64")]) assert.equal(readFeatures({ ...ready, AUTH_ENCRYPTION_KEY: key }).ramNaam, false, "bad key");
  assert.equal(readFeatures({ ...ready, RAMDOOT_TRUST_NAME: "" }).ramNaam, true, "not a money module: no trust name needed");
});

test("events need their flag and a money module (devotee sign-in); fail closed", () => {
  for (const value of [undefined, "", "1", "TRUE", "false"]) assert.equal(readFeatures({ ...ready, FEATURE_EVENTS: value }).events, false, `FEATURE_EVENTS=${value}`);
  assert.equal(readFeatures({ ...ready, FEATURE_DONATIONS: "false", FEATURE_SEVA_BOOKING: "false", FEATURE_PRASAD_SHOP: "false" }).events, false, "no sign-in without a money module");
  assert.equal(readFeatures({ ...ready, RAMDOOT_STATUS: "independent" }).events, false);
});

test("donation figures need their flag and donations on (fail closed)", () => {
  for (const value of [undefined, "", "1", "TRUE", "false"]) assert.equal(readFeatures({ ...ready, FEATURE_TRANSPARENCY: value }).transparency, false, `FEATURE_TRANSPARENCY=${value}`);
  assert.equal(readFeatures({ ...ready, FEATURE_DONATIONS: "false" }).transparency, false, "no receipts without donations");
  assert.equal(readFeatures({ ...ready, RAMDOOT_TRUST_PAN: "" }).transparency, false, "donations need the trust PAN");
  assert.equal(readFeatures({ ...ready, RAMDOOT_STATUS: "independent" }).transparency, false);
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

test("donations need the trust's registration number and PAN (receipts print them)", () => {
  assert.equal(readFeatures({ ...ready, RAMDOOT_TRUST_REG_NO: "" }).donations, false);
  assert.equal(readFeatures({ ...ready, RAMDOOT_TRUST_PAN: " " }).donations, false);
  assert.equal(readFeatures(ready).donations, true);
});

test("prasad needs the CA's GST decision; a tax invoice also needs a valid GSTIN and state", () => {
  for (const mode of [undefined, "", "exempt", "TAX_INVOICE"]) assert.equal(readFeatures({ ...ready, RAMDOOT_GST_MODE: mode }).prasadShop, false, `mode ${mode}`);
  assert.equal(readFeatures({ ...ready, RAMDOOT_GST_MODE: "tax_invoice" }).prasadShop, false);
  assert.equal(readFeatures({ ...ready, RAMDOOT_GST_MODE: "tax_invoice", RAMDOOT_GSTIN: "09ABCDE1234F1Z5" }).prasadShop, false, "no state");
  assert.equal(readFeatures({ ...ready, RAMDOOT_GST_MODE: "tax_invoice", RAMDOOT_GSTIN: "not-a-gstin", RAMDOOT_GST_STATE: "Uttar Pradesh" }).prasadShop, false);
  assert.deepEqual(readGst({ RAMDOOT_GST_MODE: "tax_invoice", RAMDOOT_GSTIN: "09ABCDE1234F1Z5", RAMDOOT_GST_STATE: "Uttar Pradesh" }), { mode: "tax_invoice", gstin: "09ABCDE1234F1Z5", state: "Uttar Pradesh" });
  assert.equal(readFeatures(ready).prasadShop, true);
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

test("aarti reminders: flag + accounts + at least one channel that can send (fail closed)", () => {
  const accounts = { ...ready, DATABASE_URL: "pglite:memory", AUTH_ENCRYPTION_KEY: Buffer.alloc(32, 1).toString("base64"), RAZORPAY_KEY_ID: "rzp_test_ABCDEFGHIJ1234", RAZORPAY_KEY_SECRET: "s", RAZORPAY_WEBHOOK_SECRET: "w" };
  const vapid = { VAPID_PUBLIC_KEY: `B${"A".repeat(86)}`, VAPID_PRIVATE_KEY: "A".repeat(43), VAPID_SUBJECT: "mailto:office@example.org" };
  assert.equal(remindersReady(accounts), false, "no channel");
  assert.equal(remindersReady({ ...accounts, ...vapid }), true);
  assert.equal(remindersReady({ ...accounts, ...vapid, FEATURE_AARTI_REMINDERS: "yes" }), false, "flag must be exactly true");
  assert.equal(remindersReady({ ...ready, ...vapid }), false, "no devotee accounts without commerce");
  assert.deepEqual(reminderChannels({ RESEND_API_KEY: "re_12345678abc", RESEND_FROM: "Mandir <a@example.org>" }), { push: false, email: true });
  assert.equal(readVapid({ ...vapid, VAPID_SUBJECT: "office@example.org" }), null, "subject must be mailto: or https:");
  assert.equal(readVapid({ ...vapid, VAPID_PRIVATE_KEY: "short" }), null);
});
