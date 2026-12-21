"use server";

import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import type { ActionState } from "@/components/admin/action-form";
import { utsavList } from "@/content/temple/utsav";
import { requestMeta, requireStaff, type Staff } from "@/lib/server/staff";
import { proofStorage } from "@/lib/server/storage";
import { ForbiddenError } from "@/server/authz";
import { cancelBookingByStaff, checkInBooking, lockWorksheet, markPerformed } from "@/server/seva/bookings";
import { addPackage, archivePackage, createSeva, setSevaPublished, updateSeva } from "@/server/seva/catalog";
import { completeProofUpload, startProofUpload } from "@/server/seva/proofs";
import { InputError } from "@/server/services/operations";

/**
 * Seva and booking staff actions (Plan E1/E3/E5/E6). Same rules as app/admin/actions.ts: each
 * action re-checks the session, calls one service (permission + validation + audit in one
 * transaction), refreshes the tags it touched, and never echoes internal errors.
 */
const done = (message: string): ActionState => ({ ok: true, message, at: Date.now() });
const fail = (message: string): ActionState => ({ ok: false, message, at: Date.now() });

const fieldNames: Record<string, string> = {
  slug: "पता (slug)",
  titleHi: "हिंदी नाम · Hindi title",
  titleEn: "अंग्रेज़ी नाम · English title",
  summaryHi: "हिंदी सार · Hindi summary",
  summaryEn: "अंग्रेज़ी सार · English summary",
  deityHi: "किसके लिए (हिंदी) · For (Hindi)",
  deityEn: "किसके लिए (अंग्रेज़ी) · For (English)",
  whatHi: "क्या होता है (हिंदी) · What is done (Hindi)",
  whatEn: "क्या होता है (अंग्रेज़ी) · What is done (English)",
  byHi: "कौन करते हैं (हिंदी)",
  byEn: "कौन करते हैं (अंग्रेज़ी)",
  whereHi: "कहाँ (हिंदी)",
  whereEn: "कहाँ (अंग्रेज़ी)",
  startTime: "आरंभ समय · Start time",
  durationMinutes: "अवधि · Duration",
  weekdays: "दिन · Days",
  utsavSlug: "उत्सव · Festival",
  dailyCapacity: "प्रतिदिन संख्या · Daily capacity",
  bookingCutoffHours: "बुकिंग बंद (घंटे पहले) · Booking cut-off",
  proofType: "प्रमाण · Proof type",
  proofSlaHours: "प्रमाण समय-सीमा · Proof SLA",
  cancelCutoffHours: "रद्द करने की सीमा · Cancel cut-off",
  cancelRefundPercent: "वापसी % · Refund %",
  packages: "पैकेज · Packages",
  price: "मूल्य · Price",
  inclusionsHi: "क्या शामिल (हिंदी)",
  inclusionsEn: "क्या शामिल (अंग्रेज़ी)",
  position: "क्रम · Order",
  date: "तिथि · Date",
  file: "फ़ाइल · File",
  bookingId: "बुकिंग · Booking",
  proofId: "प्रमाण · Proof",
  code: "बुकिंग कोड · Booking code",
  refundPercent: "वापसी % · Refund %",
  reason: "कारण · Reason",
  booking: "बुकिंग · Booking",
  id: "प्रविष्टि · Entry",
  sevaId: "सेवा · Seva",
};

type Meta = { ipMasked: string | null; now: Date };

function explain(error: unknown): ActionState {
  if (error instanceof InputError) return fail(`${fieldNames[error.field.split(".")[0]] ?? error.field}: ${error.message}`);
  if (error instanceof ForbiddenError) return fail("अनुमति नहीं · Not allowed");
  console.error("[admin] seva action failed:", (error as Error).name);
  return fail("कुछ गलत हुआ, फिर से कोशिश करें · Something went wrong, please try again");
}

async function run(work: (staff: Staff, meta: Meta) => Promise<{ tags?: string[]; message?: string } | void>, okMessage: string): Promise<ActionState> {
  const staff = await requireStaff();
  const meta = await requestMeta();
  try {
    const result = await work(staff, meta);
    for (const tag of result?.tags ?? []) updateTag(tag);
    return done(result?.message ?? okMessage);
  } catch (error) {
    return explain(error);
  }
}

const str = (data: FormData, key: string) => {
  const v = data.get(key);
  return typeof v === "string" ? v : "";
};

function sevaInput(data: FormData): Record<string, unknown> {
  const keys = ["slug", "titleHi", "titleEn", "summaryHi", "summaryEn", "deityHi", "deityEn", "whatHi", "whatEn", "byHi", "byEn", "whereHi", "whereEn", "startTime", "durationMinutes", "utsavSlug", "dailyCapacity", "bookingCutoffHours", "proofType", "proofSlaHours", "inPerson", "cancelCutoffHours", "cancelRefundPercent"];
  return { ...Object.fromEntries(keys.map((k) => [k, str(data, k)])), weekdays: data.getAll("weekdays").filter((x) => typeof x === "string") };
}

/** Festivals with dates staff publish in /admin/utsav (weekly observances have no dates to link). */
const festivalSlugs = utsavList.filter((u) => !u.weekly).map((u) => u.slug);

/* ---------- Sevas and packages (seva.manage) ---------- */

export async function createSevaAction(_: ActionState, data: FormData): Promise<ActionState> {
  let id: string | null = null;
  const state = await run(async (s, meta) => {
    const r = await createSeva(s.ctx.db, s.actor, sevaInput(data), festivalSlugs, meta);
    id = r.row.id;
    return r;
  }, "सेवा बनी (अभी अप्रकाशित) · Seva created (not published yet)");
  if (id) redirect(`/admin/seva/${id}`);
  return state;
}

export async function updateSevaAction(_: ActionState, data: FormData): Promise<ActionState> {
  return run((s, meta) => updateSeva(s.ctx.db, s.actor, str(data, "id"), sevaInput(data), festivalSlugs, meta), "सहेजा गया · Saved");
}

export async function publishSevaAction(_: ActionState, data: FormData): Promise<ActionState> {
  const on = str(data, "published") === "true";
  return run((s, meta) => setSevaPublished(s.ctx.db, s.actor, str(data, "id"), on, meta), on ? "प्रकाशित · Published" : "अप्रकाशित · Unpublished");
}

export async function addPackageAction(_: ActionState, data: FormData): Promise<ActionState> {
  return run(
    (s, meta) =>
      addPackage(
        s.ctx.db,
        s.actor,
        str(data, "sevaId"),
        { titleHi: str(data, "titleHi"), titleEn: str(data, "titleEn"), inclusionsHi: str(data, "inclusionsHi"), inclusionsEn: str(data, "inclusionsEn"), price: str(data, "price"), popular: str(data, "popular"), proofPerBooking: str(data, "proofPerBooking"), position: str(data, "position") || "0" },
        meta,
      ),
    "पैकेज जोड़ा · Package added",
  );
}

export async function archivePackageAction(_: ActionState, data: FormData): Promise<ActionState> {
  return run((s, meta) => archivePackage(s.ctx.db, s.actor, str(data, "id"), meta), "पैकेज हटाया · Package archived");
}

/* ---------- Worksheet (booking.perform) ---------- */

export async function lockWorksheetAction(_: ActionState, data: FormData): Promise<ActionState> {
  return run(async (s, meta) => {
    const r = await lockWorksheet(s.ctx.db, s.actor, str(data, "sevaId"), str(data, "date"), meta);
    return { message: `${r.moved} बुकिंग सूची में · ${r.moved} booking(s) scheduled` };
  }, "");
}

export async function markPerformedAction(_: ActionState, data: FormData): Promise<ActionState> {
  return run(async (s, meta) => {
    const ids = data.getAll("bookingId").filter((x): x is string => typeof x === "string");
    const r = await markPerformed(s.ctx.db, s.actor, str(data, "sevaId"), str(data, "date"), ids.length ? ids : null, meta);
    return { message: `${r.moved} बुकिंग संपन्न · ${r.moved} booking(s) marked done` };
  }, "");
}

export type UploadStart = { ok: true; proofId: string; url: string; contentType: string } | { ok: false; message: string };

/** Step 1 of a proof upload: a short-lived presigned PUT straight to the private bucket. */
export async function startProofUploadAction(input: { sevaId: string; date: string; bookingId?: string; contentType: string; sizeBytes: number }): Promise<UploadStart> {
  const staff = await requireStaff();
  const meta = await requestMeta();
  const storage = proofStorage();
  if (!storage) return { ok: false, message: "फ़ाइल भंडार सेट नहीं है (R2) · Storage is not configured" };
  try {
    const r = await startProofUpload(staff.ctx.db, staff.actor, storage, input, meta);
    return { ok: true, ...r };
  } catch (e) {
    return { ok: false, message: explain(e)?.message ?? "" };
  }
}

/** Step 2: the server checks the uploaded object and delivers it to the bookings. */
export async function completeProofUploadAction(proofId: string): Promise<ActionState> {
  const storage = proofStorage();
  if (!storage) return fail("फ़ाइल भंडार सेट नहीं है (R2) · Storage is not configured");
  return run(async (s, meta) => {
    const r = await completeProofUpload(s.ctx.db, s.actor, storage, proofId, meta);
    return { message: `प्रमाण ${r.delivered} भक्तों को भेजा जा रहा है · Proof going to ${r.delivered} devotee(s)` };
  }, "");
}

/* ---------- Counter check-in (booking.checkin) and office cancellation (booking.cancel) ---------- */

export async function checkInAction(_: ActionState, data: FormData): Promise<ActionState> {
  return run(async (s, meta) => {
    const r = await checkInBooking(s.ctx.db, s.actor, str(data, "code").trim().toUpperCase(), meta);
    return { message: r.already ? "पहले ही दर्ज · Already checked in" : "दर्ज हो गया · Checked in" };
  }, "");
}

export async function staffCancelAction(_: ActionState, data: FormData): Promise<ActionState> {
  return run(async (s, meta) => {
    const r = await cancelBookingByStaff(s.ctx.db, s.actor, str(data, "id"), { refundPercent: str(data, "refundPercent"), reason: str(data, "reason") }, meta);
    return { message: `रद्द; वापसी ₹${(r.refundPaise / 100).toFixed(2)} · Cancelled; refund ₹${(r.refundPaise / 100).toFixed(2)}` };
  }, "");
}
