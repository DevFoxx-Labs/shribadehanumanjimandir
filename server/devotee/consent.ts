/**
 * DPDP consent ledger (global rule §2–4): one place that writes and reads `consent_records`.
 * Rows are never changed (DB trigger); the current state of a purpose is its newest row.
 */
import { and, desc, eq } from "drizzle-orm";
import type { Tx } from "../audit.ts";
import type { Db } from "../db/client.ts";
import { consentRecords } from "../db/schema.ts";

/**
 * Purposes. `required` ones are the service itself (account, a checkout's processing) and are
 * withdrawn only by closing the account; `optional` ones are off by default and can be switched
 * off as easily as on.
 */
export const consentPurposes = {
  account: { required: true },
  checkout: { required: true },
  whatsapp_updates: { required: false },
  // Phase H (owner decision 2026-12-20): aarti reminders by web push and by email, one consent each.
  aarti_push: { required: false },
  aarti_email: { required: false },
} as const;
export type ConsentPurpose = keyof typeof consentPurposes;
export const optionalPurposes = (Object.keys(consentPurposes) as ConsentPurpose[]).filter((p) => !consentPurposes[p].required);

export type ConsentMeta = { ipMasked: string | null; userAgent: string | null; noticeVersion: string; now: Date };

export async function recordConsent(
  tx: Tx | Db,
  entry: { devoteeId: string; purpose: ConsentPurpose; status: "granted" | "denied" | "withdrawn"; method: "signup_notice" | "checkout_notice" | "checkbox" | "preferences" },
  meta: ConsentMeta,
): Promise<void> {
  await tx.insert(consentRecords).values({
    devoteeId: entry.devoteeId,
    purpose: entry.purpose,
    status: entry.status,
    method: entry.method,
    source: "web",
    noticeVersion: meta.noticeVersion,
    ipMasked: meta.ipMasked,
    userAgent: meta.userAgent?.slice(0, 200) ?? null,
    createdAt: meta.now,
  });
}

/** True only if the newest row for this purpose is "granted" (no row = off: fail closed). */
export async function hasConsent(db: Tx | Db, devoteeId: string, purpose: ConsentPurpose): Promise<boolean> {
  const [row] = await db
    .select({ status: consentRecords.status })
    .from(consentRecords)
    .where(and(eq(consentRecords.devoteeId, devoteeId), eq(consentRecords.purpose, purpose)))
    .orderBy(desc(consentRecords.id))
    .limit(1);
  return row?.status === "granted";
}

/** The devotee's own history, newest first (shown on /khata/sahmati). */
export async function consentHistory(db: Db, devoteeId: string) {
  return db
    .select({ purpose: consentRecords.purpose, status: consentRecords.status, method: consentRecords.method, noticeVersion: consentRecords.noticeVersion, createdAt: consentRecords.createdAt })
    .from(consentRecords)
    .where(eq(consentRecords.devoteeId, devoteeId))
    .orderBy(desc(consentRecords.id))
    .limit(200);
}

/** Switches an optional purpose; writes a row only when the state actually changes. */
export async function setOptionalConsent(db: Db, devoteeId: string, purpose: ConsentPurpose, on: boolean, meta: ConsentMeta, method: "preferences" | "checkbox" = "preferences"): Promise<boolean> {
  if (consentPurposes[purpose].required) throw new Error("required purposes can't be switched");
  return db.transaction(async (tx) => {
    const current = await hasConsent(tx, devoteeId, purpose);
    if (current === on) return false;
    await recordConsent(tx, { devoteeId, purpose, status: on ? "granted" : "withdrawn", method }, meta);
    return true;
  });
}
