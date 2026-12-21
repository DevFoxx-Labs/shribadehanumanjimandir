"use server";

import { redirect } from "next/navigation";
import { templeTimings } from "@/content/temple/timings";
import { clearDevoteeCookie, commerceContext, currentDevotee, noticeVersion, remindersContext, type CommerceContext } from "@/lib/server/commerce";
import { requestMeta } from "@/lib/server/staff";
import { reminderChannels } from "@/lib/site";
import { hit } from "@/server/auth/throttle";
import { hasConsent, setOptionalConsent } from "@/server/devotee/consent";
import { eraseAccount, ErasureBlocked, updateProfile } from "@/server/devotee/rights";
import { pushDeviceCount, removePushSubscriptions, savePushSubscription, setReminderAartis } from "@/server/reminders/reminders";
import { InputError } from "@/server/services/operations";
import { countPath, dropSankalp, startSankalp } from "@/server/path/sankalp";
import { pathTexts } from "@/content/path";

/**
 * "My khata" actions (Plan H1–H4). Each one re-reads the session (never trusts the page),
 * is rate-limited per devotee, calls one service and returns a short code; never DB text.
 */
export type KhataError = "signin" | "throttled" | "name" | "email" | "confirm" | "open" | "aartis" | "choice" | "generic";
export type KhataResult = { ok: true } | { ok: false; error: KhataError; open?: { bookings: number; orders: number; checkouts: number } };

async function signedIn(ctx: CommerceContext, bucket: string, limit = 30) {
  const devotee = await currentDevotee(ctx);
  if (!devotee) return { fail: { ok: false, error: "signin" } as KhataResult };
  const meta = await requestMeta();
  const r = await hit(ctx.db, `khata:${bucket}:${devotee.id}`, limit, 15 * 60, meta.now);
  if (!r.allowed) return { fail: { ok: false, error: "throttled" } as KhataResult };
  return { devotee, meta };
}

function explain(e: unknown): KhataResult {
  if (e instanceof ErasureBlocked) return { ok: false, error: "open", open: e.open };
  if (e instanceof InputError) {
    if (e.field === "name" || e.field === "email" || e.field === "confirm" || e.field === "aartis") return { ok: false, error: e.field };
    if (e.field === "account") return { ok: false, error: "signin" };
  }
  console.error("[khata] action failed:", e instanceof Error ? e.name : "error");
  return { ok: false, error: "generic" };
}

export async function updateProfileAction(input: { name: string; email: string }): Promise<KhataResult> {
  const ctx = await commerceContext();
  const s = await signedIn(ctx, "profile", 20);
  if ("fail" in s) return s.fail as KhataResult;
  try {
    await updateProfile(ctx.db, s.devotee.id, { name: input?.name, email: input?.email }, s.meta);
    return { ok: true };
  } catch (e) {
    return explain(e);
  }
}

/**
 * On success the session cookie is gone, so the page that asked can't show a message: the
 * action sends the browser to the khata hub, which confirms the erasure (server-rendered).
 */
export async function eraseAccountAction(confirm: string, locale: string): Promise<KhataResult> {
  const ctx = await commerceContext();
  const s = await signedIn(ctx, "erase", 5);
  if ("fail" in s) return s.fail as KhataResult;
  try {
    await eraseAccount(ctx.db, s.devotee.id, confirm, { ...s.meta, noticeVersion: noticeVersion() });
    await clearDevoteeCookie();
  } catch (e) {
    return explain(e);
  }
  redirect(locale === "en" ? "/en/khata?hataya=1" : "/khata?hataya=1");
}

const aartiIds = templeTimings.base.aarti.map((a) => a.id);

export async function setReminderAartisAction(ids: string[]): Promise<KhataResult> {
  const ctx = await remindersContext();
  const s = await signedIn(ctx, "reminders");
  if ("fail" in s) return s.fail as KhataResult;
  try {
    await setReminderAartis(ctx.db, s.devotee.id, ids, aartiIds, s.meta.now);
    return { ok: true };
  } catch (e) {
    return explain(e);
  }
}

/** Email channel on/off: one optional consent (aarti_email), recorded only when it changes. */
export async function setReminderEmailAction(on: boolean): Promise<KhataResult> {
  const ctx = await remindersContext();
  if (!reminderChannels(process.env).email) return { ok: false, error: "generic" };
  const s = await signedIn(ctx, "reminders");
  if ("fail" in s) return s.fail as KhataResult;
  if (on === true && !s.devotee.email) return { ok: false, error: "email" };
  await setOptionalConsent(ctx.db, s.devotee.id, "aarti_email", on === true, { ...s.meta, noticeVersion: noticeVersion() });
  return { ok: true };
}

/** This browser subscribed: store it (push-service allow-list) and record the push consent. */
export async function savePushAction(subscription: unknown): Promise<KhataResult> {
  const ctx = await remindersContext();
  if (!reminderChannels(process.env).push) return { ok: false, error: "generic" };
  const s = await signedIn(ctx, "push", 10);
  if ("fail" in s) return s.fail as KhataResult;
  try {
    await savePushSubscription(ctx.db, s.devotee.id, subscription, s.meta.now);
    await setOptionalConsent(ctx.db, s.devotee.id, "aarti_push", true, { ...s.meta, noticeVersion: noticeVersion() });
    return { ok: true };
  } catch (e) {
    return explain(e);
  }
}

/** This browser unsubscribed; with no browser left, the push consent is withdrawn too. */
export async function removePushAction(endpoint: string): Promise<KhataResult> {
  const ctx = await remindersContext();
  const s = await signedIn(ctx, "push", 10);
  if ("fail" in s) return s.fail as KhataResult;
  // Only this browser's endpoint; a missing or malformed one removes nothing (never "all").
  if (typeof endpoint !== "string" || !endpoint.startsWith("https://") || endpoint.length > 1000) return { ok: false, error: "generic" };
  await removePushSubscriptions(ctx.db, s.devotee.id, endpoint);
  if ((await pushDeviceCount(ctx.db, s.devotee.id)) === 0 && (await hasConsent(ctx.db, s.devotee.id, "aarti_push"))) {
    await setOptionalConsent(ctx.db, s.devotee.id, "aarti_push", false, { ...s.meta, noticeVersion: noticeVersion() });
  }
  return { ok: true };
}

/* ---------- Path sankalps (Plan I, PRD PATH-04 P2) ---------- */

export type SankalpResult = { ok: true; sankalp: { id: string; count: number; goal: number; done: boolean } } | { ok: false; error: KhataError };

const pathSlugs = pathTexts.map((p) => p.slug);

function sankalpError(e: unknown): { ok: false; error: KhataError } {
  if (e instanceof InputError) return { ok: false, error: e.field === "goal" || e.field === "path" ? "choice" : "generic" };
  return explain(e) as { ok: false; error: KhataError };
}

export async function startSankalpAction(input: { pathSlug: string; goal: number }): Promise<SankalpResult> {
  const ctx = await commerceContext();
  const s = await signedIn(ctx, "sankalp", 60);
  if ("fail" in s) return s.fail as { ok: false; error: KhataError };
  try {
    const r = await startSankalp(ctx.db, s.devotee.id, { pathSlug: input?.pathSlug, goal: input?.goal }, pathSlugs, s.meta.now);
    return { ok: true, sankalp: { id: r.id, count: r.count, goal: r.goal, done: r.completedAt !== null } };
  } catch (e) {
    return sankalpError(e);
  }
}

/** One path completed. A recitation takes minutes: 120 an hour is far above any real pace. */
export async function countPathAction(sankalpId: string): Promise<SankalpResult> {
  const ctx = await commerceContext();
  const s = await signedIn(ctx, "sankalp-count", 120);
  if ("fail" in s) return s.fail as { ok: false; error: KhataError };
  try {
    const r = await countPath(ctx.db, s.devotee.id, sankalpId, s.meta.now);
    return { ok: true, sankalp: { id: r.id, count: r.count, goal: r.goal, done: r.completedAt !== null } };
  } catch (e) {
    return sankalpError(e);
  }
}

export async function dropSankalpAction(sankalpId: string): Promise<KhataResult> {
  const ctx = await commerceContext();
  const s = await signedIn(ctx, "sankalp", 60);
  if ("fail" in s) return s.fail as KhataResult;
  try {
    await dropSankalp(ctx.db, s.devotee.id, sankalpId);
    return { ok: true };
  } catch (e) {
    return sankalpError(e);
  }
}
