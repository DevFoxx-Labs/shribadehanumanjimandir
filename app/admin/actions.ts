"use server";

import { updateTag } from "next/cache";
import QRCode from "qrcode";
import { redirect } from "next/navigation";
import type { ActionState } from "@/components/admin/action-form";
import { aartiLabels, darshanLabels, templeTimings } from "@/content/temple/timings";
import { utsavList } from "@/content/temple/utsav";
import { adminContext, clearStaffCookie, readStaffToken, requestMeta, requireStaff, setStaffCookie, type Staff } from "@/lib/server/staff";
import { ForbiddenError } from "@/server/authz";
import { changePassword, confirmEnrollment, createStaff, signInWithPassword, signOut, startEnrollment, verifySecondFactor } from "@/server/auth/login";
import {
  addTimingOverride,
  addUtsavDate,
  archiveTimingOverride,
  archiveUtsavDate,
  InputError,
  publishNotice,
  setCrowdLevel,
  withdrawNotice,
  withdrawShringarPhoto,
} from "@/server/services/operations";
import { disableStaff } from "@/server/services/staff";
import { saveLive } from "@/server/live/settings";
import { cancelEvent, createEvent, setEventOpen, updateEvent, type EventInput } from "@/server/events/events";
import { brand } from "@/lib/site";

/**
 * Staff server actions (Plan C4). Each one re-checks the session itself (a page check never
 * protects an action), calls the one service function (permission + validation + audit in
 * one transaction) and refreshes the cache tags it touched. Next.js checks the Origin of every
 * action (CSRF). Errors never echo internals.
 */
const done = (message: string): ActionState => ({ ok: true, message, at: Date.now() });
const fail = (message: string): ActionState => ({ ok: false, message, at: Date.now() });

const fieldNames: Record<string, string> = {
  level: "स्तर · Level",
  textHi: "हिंदी पाठ · Hindi text",
  textEn: "अंग्रेज़ी पाठ · English text",
  hours: "अवधि · Duration",
  fromDate: "आरंभ तिथि · From",
  toDate: "अंतिम तिथि · To",
  darshan: "दर्शन समय · Darshan hours",
  aarti: "आरती समय · Aarti times",
  noteHi: "हिंदी सूचना · Hindi note",
  noteEn: "अंग्रेज़ी सूचना · English note",
  closed: "प्रकार · Type",
  slug: "उत्सव · Festival",
  date: "तिथि · Date",
  endDate: "अंतिम तिथि · End date",
  id: "प्रविष्टि · Entry",
  youtube: "YouTube ID",
  kind: "प्रकार · Kind",
  titleHi: "हिंदी शीर्षक · Hindi title",
  titleEn: "अंग्रेज़ी शीर्षक · English title",
  descriptionHi: "हिंदी विवरण · Hindi description",
  descriptionEn: "अंग्रेज़ी विवरण · English description",
  placeHi: "हिंदी स्थान · Hindi place",
  placeEn: "अंग्रेज़ी स्थान · English place",
  utsavSlug: "उत्सव · Festival",
  startsAt: "आरंभ · Starts",
  endsAt: "समाप्ति · Ends",
  closesAt: "पंजीकरण बंद · Sign-ups close",
  capacity: "स्थान · Places",
  waitlistMax: "प्रतीक्षा सूची · Waitlist",
  reason: "कारण · Reason",
};

async function run(work: (staff: Staff, meta: { ipMasked: string | null; now: Date }) => Promise<{ tags?: string[] } | void>, okMessage: string): Promise<ActionState> {
  const staff = await requireStaff();
  const meta = await requestMeta();
  try {
    const result = await work(staff, meta);
    for (const tag of result?.tags ?? []) updateTag(tag);
    return done(okMessage);
  } catch (error) {
    if (error instanceof InputError) return fail(`${fieldNames[error.field.split(".")[0]] ?? error.field}: ${error.message}`);
    if (error instanceof ForbiddenError) return fail("अनुमति नहीं · Not allowed");
    console.error("[admin] action failed:", (error as Error).name);
    return fail("कुछ गलत हुआ, फिर से कोशिश करें · Something went wrong, please try again");
  }
}

const str = (data: FormData, key: string) => {
  const v = data.get(key);
  return typeof v === "string" ? v : "";
};

/* ---------- Sign-in ---------- */

export async function signInAction(_: ActionState, data: FormData): Promise<ActionState> {
  const { db } = await adminContext();
  const meta = await requestMeta();
  const result = await signInWithPassword(db, { email: data.get("email"), password: data.get("password") }, meta);
  if (!result.ok) {
    return fail(
      result.reason === "throttled"
        ? `बहुत अधिक प्रयास। ${Math.ceil((result.retryAfter ?? 60) / 60)} मिनट बाद फिर कोशिश करें · Too many attempts, try again in ${Math.ceil((result.retryAfter ?? 60) / 60)} min`
        : "ईमेल या पासवर्ड सही नहीं · Email or password is not correct",
    );
  }
  await setStaffCookie(result.token, false);
  redirect(result.needsEnrollment ? "/admin/setup" : "/admin/verify");
}

export async function verifyAction(_: ActionState, data: FormData): Promise<ActionState> {
  const { db, key } = await adminContext();
  const meta = await requestMeta();
  const result = await verifySecondFactor(db, { token: await readStaffToken(), code: str(data, "code") }, key, meta);
  if (!result.ok) return fail(result.reason === "throttled" ? "बहुत अधिक प्रयास, थोड़ी देर बाद · Too many attempts, wait a few minutes" : "कोड सही नहीं या समय समाप्त · Code not correct or expired");
  await setStaffCookie(result.token, true);
  redirect("/admin");
}

export type SetupState = { ok: boolean; message: string; secret?: string; uri?: string; qr?: string } | null;

export async function startSetupAction(): Promise<SetupState> {
  const { db, key } = await adminContext();
  const result = await startEnrollment(db, await readStaffToken(), key, "Shri Bade Hanuman Ji Mandir", new Date());
  if (!result.ok) return { ok: false, message: "सत्र समाप्त, फिर से साइन इन करें · Session ended, please sign in again" };
  // QR made here (gap #18, owner OK 2026-12-20): SVG from our own otpauth URI only.
  const qr = await QRCode.toString(result.uri, { type: "svg", errorCorrectionLevel: "M", margin: 1, width: 220 });
  return { ok: true, message: "", secret: result.secret, uri: result.uri, qr };
}

export async function confirmSetupAction(_: ActionState, data: FormData): Promise<ActionState> {
  const { db, key } = await adminContext();
  const meta = await requestMeta();
  const result = await confirmEnrollment(db, { token: await readStaffToken(), code: str(data, "code") }, key, meta);
  if (!result.ok) return fail(result.reason === "throttled" ? "बहुत अधिक प्रयास, थोड़ी देर बाद · Too many attempts, wait a few minutes" : "कोड सही नहीं · Code not correct");
  await setStaffCookie(result.token, true);
  redirect("/admin");
}

export async function signOutAction(): Promise<void> {
  const { db } = await adminContext();
  await signOut(db, await readStaffToken(), new Date());
  await clearStaffCookie();
  redirect("/admin/login");
}

export async function changePasswordAction(_: ActionState, data: FormData): Promise<ActionState> {
  const staff = await requireStaff();
  const meta = await requestMeta();
  if (str(data, "next") !== str(data, "repeat")) return fail("नए पासवर्ड मेल नहीं खाते · The new passwords don't match");
  const result = await changePassword(staff.ctx.db, staff.actor, { current: str(data, "current"), next: str(data, "next") }, { ...meta });
  if (!result.ok) return fail(result.error === "invalid" ? "वर्तमान पासवर्ड सही नहीं · Current password is not correct" : `पासवर्ड: ${result.error} · Password: ${result.error}`);
  await setStaffCookie(result.token, true);
  return done("पासवर्ड बदल गया; बाकी सभी उपकरणों से साइन आउट · Password changed; signed out everywhere else");
}

/* ---------- Daily tasks ---------- */

export async function publishNoticeAction(_: ActionState, data: FormData) {
  return run((s, meta) => publishNotice(s.ctx.db, s.actor, { level: str(data, "level"), textHi: str(data, "textHi"), textEn: str(data, "textEn"), hours: str(data, "hours") }, meta), "सूचना प्रकाशित · Notice published");
}

export async function withdrawNoticeAction(_: ActionState, data: FormData) {
  return run((s, meta) => withdrawNotice(s.ctx.db, s.actor, str(data, "id"), meta), "सूचना हटाई गई · Notice withdrawn");
}

/** Live darshan stream (Plan H5): refused while the module is off, like every surface. */
export async function liveAction(_: ActionState, data: FormData) {
  if (!brand.features.liveDarshan) return fail("लाइव दर्शन बंद है · Live darshan is switched off");
  return run((s, meta) => saveLive(s.ctx.db, s.actor, { youtube: str(data, "youtube"), noteHi: str(data, "noteHi"), noteEn: str(data, "noteEn") }, meta), "लाइव दर्शन अद्यतन · Live darshan updated");
}

export async function crowdAction(_: ActionState, data: FormData) {
  return run((s, meta) => setCrowdLevel(s.ctx.db, s.actor, str(data, "level"), meta), "भीड़ स्तर अद्यतन · Crowd level updated");
}

const slotIds = { darshan: Object.keys(darshanLabels), aarti: Object.keys(aartiLabels) };

export async function addOverrideAction(_: ActionState, data: FormData) {
  const mode = str(data, "mode");
  const darshan = mode === "hours" ? templeTimings.base.darshan.map((s) => ({ id: s.id, start: str(data, `darshan.${s.id}.start`), end: str(data, `darshan.${s.id}.end`) })) : null;
  const aarti = mode === "hours" ? templeTimings.base.aarti.map((a) => ({ id: a.id, time: str(data, `aarti.${a.id}`) })).filter((a) => a.time) : null;
  return run(
    (s, meta) =>
      addTimingOverride(
        s.ctx.db,
        s.actor,
        { fromDate: str(data, "fromDate"), toDate: str(data, "toDate") || str(data, "fromDate"), closed: mode === "closed", darshan, aarti: aarti?.length ? aarti : null, noteHi: str(data, "noteHi"), noteEn: str(data, "noteEn") },
        slotIds,
        meta,
      ),
    "समय-परिवर्तन सहेजा; सभी पेज अद्यतन · Change saved; every page updated",
  );
}

export async function removeOverrideAction(_: ActionState, data: FormData) {
  return run((s, meta) => archiveTimingOverride(s.ctx.db, s.actor, str(data, "id"), meta), "हटाया गया · Removed");
}

export async function withdrawShringarAction(_: ActionState, data: FormData) {
  return run((s, meta) => withdrawShringarPhoto(s.ctx.db, s.actor, str(data, "id"), meta), "चित्र हटाया गया · Photo withdrawn");
}

export async function addUtsavDateAction(_: ActionState, data: FormData) {
  return run(
    (s, meta) => addUtsavDate(s.ctx.db, s.actor, { slug: str(data, "slug"), date: str(data, "date"), endDate: str(data, "endDate") || null }, utsavList.map((u) => u.slug), meta),
    "तिथि जोड़ी गई · Date added",
  );
}

export async function removeUtsavDateAction(_: ActionState, data: FormData) {
  return run((s, meta) => archiveUtsavDate(s.ctx.db, s.actor, str(data, "id"), meta), "तिथि हटाई गई · Date removed");
}

/* ---------- Staff accounts (admin) ---------- */

export async function createStaffAction(_: ActionState, data: FormData) {
  return run(async (s, meta) => {
    if (!s.may("staff.manage")) throw new ForbiddenError("staff.manage");
    try {
      await createStaff(s.ctx.db, s.actor, { email: str(data, "email"), name: str(data, "name"), role: str(data, "role"), password: str(data, "password") }, { ...meta, userAgent: null });
    } catch (e) {
      // Only createStaff's own validation messages are shown. A database error's text holds the
      // query parameters (the password hash), so it is never echoed: generic message instead.
      const msg = (e as Error).message;
      if (/^(valid email required|name required|unknown role|at (least|most) \d+ characters|password required)$/.test(msg)) throw new InputError("id", msg);
      if (/duplicate key|unique/i.test(String((e as { cause?: Error }).cause?.message))) throw new InputError("id", "this email already has an account");
      throw e;
    }
  }, "खाता बनाया; पहली बार साइन इन पर 2FA सेट होगा · Account created; 2FA is set up at first sign-in");
}

export async function disableStaffAction(_: ActionState, data: FormData) {
  return run((s, meta) => disableStaff(s.ctx.db, s.actor, str(data, "id"), meta), "खाता बंद किया गया · Account disabled");
}

/* ---------- Event sign-ups (Plan I batch 2) ---------- */

const eventFields = (data: FormData): EventInput => ({
  slug: str(data, "slug"),
  kind: str(data, "kind"),
  titleHi: str(data, "titleHi"),
  titleEn: str(data, "titleEn"),
  descriptionHi: str(data, "descriptionHi"),
  descriptionEn: str(data, "descriptionEn"),
  placeHi: str(data, "placeHi"),
  placeEn: str(data, "placeEn"),
  utsavSlug: str(data, "utsavSlug"),
  startsAt: str(data, "startsAt"),
  endsAt: str(data, "endsAt"),
  closesAt: str(data, "closesAt"),
  capacity: str(data, "capacity"),
  waitlistMax: str(data, "waitlistMax"),
});
const utsavSlugs = utsavList.map((u) => u.slug);
const eventsOff = () => fail("पंजीकरण बंद है · Event sign-ups are switched off");

export async function createEventAction(_: ActionState, data: FormData) {
  if (!brand.features.events) return eventsOff();
  return run((s, meta) => createEvent(s.ctx.db, s.actor, eventFields(data), utsavSlugs, meta), "आयोजन बना (ड्राफ़्ट) · Event created (draft)");
}

export async function updateEventAction(_: ActionState, data: FormData) {
  if (!brand.features.events) return eventsOff();
  return run(async (s, meta) => {
    const r = await updateEvent(s.ctx.db, s.actor, str(data, "id"), eventFields(data), utsavSlugs, meta);
    return { tags: r.tags };
  }, "सहेजा गया · Saved");
}

export async function publishEventAction(_: ActionState, data: FormData) {
  if (!brand.features.events) return eventsOff();
  const open = str(data, "open") === "true";
  return run((s, meta) => setEventOpen(s.ctx.db, s.actor, str(data, "id"), open, meta), open ? "प्रकाशित · Published" : "ड्राफ़्ट में · Back to draft");
}

export async function cancelEventAction(_: ActionState, data: FormData) {
  if (!brand.features.events) return eventsOff();
  if (str(data, "sure") !== "yes") return fail("पुष्टि करें · Please tick the confirmation");
  return run((s, meta) => cancelEvent(s.ctx.db, s.actor, str(data, "id"), str(data, "reason"), meta), "आयोजन रद्द; सभी को संदेश जा रहा है · Event cancelled; everyone is being told");
}
