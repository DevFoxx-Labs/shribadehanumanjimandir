/**
 * DPDP rights in the account (PRD ACC-13, Plan H2; DPDP Act ss.11–13): see my data, correct it,
 * erase the account. One place for the web and any later app.
 *
 * Erasure keeps the records the law requires (donation receipts: Income-tax Act; prasad bills:
 * GST law; payments: accounting), in the form they were issued, and removes everything else:
 * phone, email, name, sessions, saved addresses, reminders, push subscriptions, sankalp names,
 * delivery addresses, gift messages, event sign-ups (an active one is cancelled first) and the
 * copies of Form 10BE (the original stays on the income-tax portal). The devotee row stays (phone = null) so the consent
 * ledger and those statutory rows still point at something; the DB CHECK ties deleted_at to a
 * null phone. Refused while something is still in progress, so a puja or a parcel isn't lost.
 */
import { and, asc, desc, eq, gt, inArray, isNull, sql } from "drizzle-orm";
import { recordAudit, type Tx } from "../audit.ts";
import type { Db } from "../db/client.ts";
import {
  addresses,
  bookings,
  checkoutLines,
  checkouts,
  consentRecords,
  devoteeSessions,
  devotees,
  donations,
  eventRegistrations,
  tenbeCertificates,
  events,
  prasadInvoices,
  prasadOrders,
  pathSankalps,
  pushSubscriptions,
  ramNaamDevotees,
  reminderPrefs,
} from "../db/schema.ts";
import { InputError } from "../services/operations.ts";
import { recordConsent, type ConsentMeta } from "./consent.ts";
import { releaseForErasure } from "../events/events.ts";

export const NAME_MAX = 80;
const NAME_RE = /^[\p{L}\p{M} .'-]{2,80}$/u;
const EMAIL_RE = /^[^\s@]{1,64}@[^\s@]{1,190}\.[A-Za-z]{2,24}$/;

/** Correction (DPDP s.12): name and email. A new phone number needs its own OTP (known gap). */
export async function updateProfile(db: Db, devoteeId: string, input: { name?: unknown; email?: unknown }, meta: { ipMasked: string | null; now: Date }) {
  const name = typeof input.name === "string" ? input.name.trim().replace(/\s+/g, " ") : "";
  const email = typeof input.email === "string" ? input.email.trim().toLowerCase() : "";
  if (name && !NAME_RE.test(name)) throw new InputError("name", "letters only, 2–80");
  if (email && (email.length > 254 || !EMAIL_RE.test(email))) throw new InputError("email", "invalid");
  return db.transaction(async (tx) => {
    const [before] = await tx.select({ name: devotees.name, email: devotees.email }).from(devotees).where(and(eq(devotees.id, devoteeId), isNull(devotees.deletedAt))).limit(1);
    if (!before) throw new InputError("account", "not found");
    await tx.update(devotees).set({ name: name || null, email: email || null, updatedAt: meta.now }).where(eq(devotees.id, devoteeId));
    // What changed, never the values (the audit log must not become a second copy of the data).
    await recordAudit(tx, { actor: null, action: "devotee.profile.update", entity: "devotee", entityId: devoteeId, after: { name: (before.name ?? "") !== name, email: (before.email ?? "") !== email }, ipMasked: meta.ipMasked });
    return { name: name || null, email: email || null };
  });
}

/** Things that block erasure: a puja not yet done, a parcel not yet delivered, an unpaid basket. */
export async function openItems(db: Db | Tx, devoteeId: string, now: Date) {
  const [b] = await db.select({ n: sql<number>`count(*)` }).from(bookings).where(and(eq(bookings.devoteeId, devoteeId), inArray(bookings.status, ["confirmed", "scheduled", "performed"])));
  const [p] = await db.select({ n: sql<number>`count(*)` }).from(prasadOrders).where(and(eq(prasadOrders.devoteeId, devoteeId), inArray(prasadOrders.status, ["placed", "packed", "dispatched", "ready"])));
  const [c] = await db.select({ n: sql<number>`count(*)` }).from(checkouts).where(and(eq(checkouts.devoteeId, devoteeId), eq(checkouts.status, "open"), gt(checkouts.expiresAt, now)));
  return { bookings: Number(b.n), orders: Number(p.n), checkouts: Number(c.n) };
}

export class ErasureBlocked extends Error {
  constructor(public readonly open: { bookings: number; orders: number; checkouts: number }) {
    super("open items");
    this.name = "ErasureBlocked";
  }
}

/**
 * Erases the account in one transaction (all or nothing). The caller then clears the cookie.
 * The confirmation is a typed word checked here as well as in the UI.
 */
export async function eraseAccount(db: Db, devoteeId: string, confirm: unknown, meta: ConsentMeta) {
  if (confirm !== "DELETE" && confirm !== "हटाएँ") throw new InputError("confirm", "type the word to confirm");
  return db.transaction(async (tx) => {
    const [me] = await tx.select({ id: devotees.id }).from(devotees).where(and(eq(devotees.id, devoteeId), isNull(devotees.deletedAt))).for("update").limit(1);
    if (!me) throw new InputError("account", "not found");
    const open = await openItems(tx, devoteeId, meta.now);
    if (open.bookings + open.orders + open.checkouts > 0) throw new ErasureBlocked(open);

    const own = tx.select({ id: checkouts.id }).from(checkouts).where(eq(checkouts.devoteeId, devoteeId));
    await tx.update(checkoutLines).set({ details: null }).where(inArray(checkoutLines.checkoutId, own));
    await tx.update(checkouts).set({ email: null, address: null }).where(eq(checkouts.devoteeId, devoteeId));
    await tx.update(bookings).set({ sankalp: null, whatsapp: null, purgedAt: meta.now, updatedAt: meta.now }).where(eq(bookings.devoteeId, devoteeId));
    await tx
      .update(prasadOrders)
      .set({ shipTo: sql`case when ${prasadOrders.shipTo} is null then null else '{"erased":true}'::jsonb end`, giftMessage: null, updatedAt: meta.now })
      .where(eq(prasadOrders.devoteeId, devoteeId));
    const sessions = await tx.delete(devoteeSessions).where(eq(devoteeSessions.devoteeId, devoteeId)).returning({ id: devoteeSessions.id });
    await tx.delete(addresses).where(eq(addresses.devoteeId, devoteeId));
    await tx.delete(reminderPrefs).where(eq(reminderPrefs.devoteeId, devoteeId));
    await tx.delete(pushSubscriptions).where(eq(pushSubscriptions.devoteeId, devoteeId));
    // Phase I: path sankalps and the personal Ram naam total (the site total is anonymous and stays).
    await tx.delete(pathSankalps).where(eq(pathSankalps.devoteeId, devoteeId));
    await tx.delete(ramNaamDevotees).where(eq(ramNaamDevotees.devoteeId, devoteeId));
    // Phase I batch 2: a free sign-up never blocks erasure; its seat goes to the next person waiting.
    await releaseForErasure(tx, devoteeId, meta.now);
    // Form 10BE copies hold name, PAN and address; the trust keeps the original on the income-tax portal.
    await tx.delete(tenbeCertificates).where(eq(tenbeCertificates.devoteeId, devoteeId));
    await tx.update(devotees).set({ phone: null, email: null, name: null, deletedAt: meta.now, updatedAt: meta.now }).where(eq(devotees.id, devoteeId));
    // Required consent is withdrawn by closing the account (global DPDP rule §4).
    await recordConsent(tx, { devoteeId, purpose: "account", status: "withdrawn", method: "preferences" }, meta);
    await recordAudit(tx, { actor: null, action: "devotee.erase", entity: "devotee", entityId: devoteeId, after: { sessions: sessions.length }, ipMasked: meta.ipMasked });
    return { erased: true };
  });
}

/**
 * Access (DPDP s.11): everything we hold about the devotee, what it is for and who it went to.
 * PAN is never exported in full (last 4 only); signed links are not included (they expire).
 */
export async function exportData(db: Db, devoteeId: string, now: Date) {
  const [me] = await db.select().from(devotees).where(and(eq(devotees.id, devoteeId), isNull(devotees.deletedAt))).limit(1);
  if (!me) throw new InputError("account", "not found");
  const [consents, own, bookingRows, donationRows, orders, invoices, addressRows, prefs, subs, sankalps, naam, signUps, tenbe] = await Promise.all([
    db.select({ purpose: consentRecords.purpose, status: consentRecords.status, method: consentRecords.method, noticeVersion: consentRecords.noticeVersion, at: consentRecords.createdAt }).from(consentRecords).where(eq(consentRecords.devoteeId, devoteeId)).orderBy(asc(consentRecords.id)),
    db.select({ id: checkouts.id, status: checkouts.status, totalPaise: checkouts.totalPaise, email: checkouts.email, address: checkouts.address, createdAt: checkouts.createdAt, paidAt: checkouts.paidAt }).from(checkouts).where(eq(checkouts.devoteeId, devoteeId)).orderBy(desc(checkouts.createdAt)).limit(500),
    db.select({ code: bookings.code, date: bookings.date, status: bookings.status, amountPaise: bookings.amountPaise, sankalp: bookings.sankalp, whatsapp: bookings.whatsapp, createdAt: bookings.createdAt }).from(bookings).where(eq(bookings.devoteeId, devoteeId)).orderBy(desc(bookings.createdAt)).limit(500),
    db.select({ receiptNo: donations.receiptNo, purpose: donations.purposeEn, amountPaise: donations.amountPaise, donorName: donations.donorName, anonymous: donations.anonymous, dedication: donations.dedication, panLast4: donations.panLast4, address: donations.address, createdAt: donations.createdAt }).from(donations).where(eq(donations.devoteeId, devoteeId)).orderBy(desc(donations.createdAt)).limit(500),
    db.select({ code: prasadOrders.code, item: prasadOrders.titleEn, qty: prasadOrders.qty, amountPaise: prasadOrders.amountPaise, mode: prasadOrders.mode, shipTo: prasadOrders.shipTo, gift: prasadOrders.gift, giftMessage: prasadOrders.giftMessage, status: prasadOrders.status, courier: prasadOrders.courier, tracking: prasadOrders.tracking, createdAt: prasadOrders.createdAt }).from(prasadOrders).where(eq(prasadOrders.devoteeId, devoteeId)).orderBy(desc(prasadOrders.createdAt)).limit(500),
    db.select({ invoiceNo: prasadInvoices.invoiceNo, kind: prasadInvoices.kind, buyer: prasadInvoices.buyer, totalPaise: prasadInvoices.totalPaise, createdAt: prasadInvoices.createdAt }).from(prasadInvoices).where(eq(prasadInvoices.devoteeId, devoteeId)).orderBy(desc(prasadInvoices.createdAt)).limit(500),
    db.select({ name: addresses.name, city: addresses.city, state: addresses.state, pincode: addresses.pincode, createdAt: addresses.createdAt }).from(addresses).where(and(eq(addresses.devoteeId, devoteeId), isNull(addresses.archivedAt))),
    db.select({ aartis: reminderPrefs.aartis, updatedAt: reminderPrefs.updatedAt }).from(reminderPrefs).where(eq(reminderPrefs.devoteeId, devoteeId)),
    db.select({ endpoint: pushSubscriptions.endpoint, createdAt: pushSubscriptions.createdAt }).from(pushSubscriptions).where(eq(pushSubscriptions.devoteeId, devoteeId)),
    db.select({ path: pathSankalps.pathSlug, goal: pathSankalps.goal, count: pathSankalps.count, createdAt: pathSankalps.createdAt, completedAt: pathSankalps.completedAt }).from(pathSankalps).where(eq(pathSankalps.devoteeId, devoteeId)).orderBy(desc(pathSankalps.createdAt)),
    db.select({ pages: ramNaamDevotees.pages, updatedAt: ramNaamDevotees.updatedAt }).from(ramNaamDevotees).where(eq(ramNaamDevotees.devoteeId, devoteeId)),
    db.select({ event: events.titleEn, startsAt: events.startsAt, name: eventRegistrations.name, status: eventRegistrations.status, createdAt: eventRegistrations.createdAt, cancelledAt: eventRegistrations.cancelledAt }).from(eventRegistrations).innerJoin(events, eq(events.id, eventRegistrations.eventId)).where(eq(eventRegistrations.devoteeId, devoteeId)).orderBy(desc(eventRegistrations.createdAt)).limit(500),
    db.select({ fy: tenbeCertificates.fy, panLast4: tenbeCertificates.panLast4, attachedAt: tenbeCertificates.createdAt }).from(tenbeCertificates).where(eq(tenbeCertificates.devoteeId, devoteeId)).orderBy(desc(tenbeCertificates.createdAt)),
  ]);
  return {
    generatedAt: now.toISOString(),
    account: { phone: me.phone, email: me.email, name: me.name, createdAt: me.createdAt, phoneVerifiedAt: me.phoneVerifiedAt },
    consents,
    checkouts: own,
    pujaBookings: bookingRows,
    donations: donationRows.map((d) => ({ ...d, pan: d.panLast4 ? `XXXXXX${d.panLast4}` : null, panLast4: undefined })),
    prasadOrders: orders,
    prasadBills: invoices,
    savedAddresses: addressRows,
    aartiReminders: prefs[0] ?? null,
    // Only which push service holds a subscription, not the secret endpoint path.
    pushDevices: subs.map((s) => ({ service: new URL(s.endpoint).host, createdAt: s.createdAt })),
    pathSankalps: sankalps,
    eventSignUps: signUps,
    form10BE: tenbe.map((c) => ({ fy: c.fy, pan: `XXXXXX${c.panLast4}`, attachedAt: c.attachedAt })),
    ramNaam: naam[0] ? { pages: naam[0].pages, naam: naam[0].pages * 108, updatedAt: naam[0].updatedAt } : null,
  };
}

/** Who each kind of data reaches (shown with the export; mirrors the Privacy Notice). */
export const sharedWith = {
  payments: "Razorpay (payment gateway)",
  sms: "MSG91 (sign-in codes)",
  email: "Resend (email messages)",
  whatsapp: "AiSensy / Meta WhatsApp (messages)",
  push: "the browser's push service (Google, Mozilla, Apple or Microsoft) for aarti reminders",
  courier: "the courier the temple ships prasad with (recipient name, phone, address)",
  incomeTax: "Income Tax Department (80G donations: name, PAN, address, amount; Form 10BD)",
  hosting: "hosting, database and file-storage providers (processors)",
} as const;
