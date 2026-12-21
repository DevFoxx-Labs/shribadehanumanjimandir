"use server";

import { currentDevotee, tryCommerceContext } from "@/lib/server/commerce";
import { ramNaamContext } from "@/lib/server/ramnaam";
import { requestMeta } from "@/lib/server/staff";
import { hit } from "@/server/auth/throttle";
import { countPage, issueChallenge, myPages } from "@/server/ramnaam/ramnaam";
import { InputError } from "@/server/services/operations";

/**
 * Ram naam lekhan actions (Plan I, PRD RAM-02). Anonymous by default: limits are per masked IP
 * (generous, because many devotees share a mobile carrier's address) plus per devotee when signed
 * in. A page counts only with a valid, unspent, worked challenge (server/ramnaam/ramnaam.ts).
 */
export type NaamResult = { ok: true; sitePages: number; myPages: number | null } | { ok: false; error: "throttled" | "fast" | "invalid" | "generic" };

/** The signed-in devotee, if accounts exist and there is a session; never required. */
async function devoteeId(): Promise<string | null> {
  const ctx = await tryCommerceContext();
  if (!ctx) return null;
  return (await currentDevotee(ctx))?.id ?? null;
}

export async function naamChallengeAction(): Promise<{ ok: true; token: string } | { ok: false; error: "throttled" }> {
  const { db, key } = await ramNaamContext();
  const meta = await requestMeta();
  const ip = meta.ipMasked ?? "none";
  if (!(await hit(db, `naam:challenge:${ip}`, 300, 60 * 60, meta.now)).allowed) return { ok: false, error: "throttled" };
  return { ok: true, token: issueChallenge(key, meta.now) };
}

export async function naamPageAction(input: { token: string; solution: string }): Promise<NaamResult> {
  const { db, key } = await ramNaamContext();
  const meta = await requestMeta();
  const ip = meta.ipMasked ?? "none";
  const me = await devoteeId();
  const limits: [string, number, number][] = [
    [`naam:page:${ip}`, 200, 60 * 60],
    [`naam:day:${ip}`, 2000, 24 * 60 * 60],
    ...(me ? ([[`naam:devotee:${me}`, 120, 60 * 60]] as [string, number, number][]) : []),
  ];
  for (const [bucket, limit, windowSec] of limits) {
    if (!(await hit(db, bucket, limit, windowSec, meta.now)).allowed) return { ok: false, error: "throttled" };
  }
  try {
    const r = await countPage(db, key, { token: input?.token, solution: input?.solution }, me, meta.now);
    return { ok: true, ...r };
  } catch (e) {
    if (e instanceof InputError) return { ok: false, error: e.message === "too fast" ? "fast" : "invalid" };
    console.error("[ram-naam] page failed:", e instanceof Error ? e.name : "error");
    return { ok: false, error: "generic" };
  }
}

/** The signed-in devotee's own total, or null (not signed in / no accounts). */
export async function naamMineAction(): Promise<number | null> {
  const { db } = await ramNaamContext();
  const me = await devoteeId();
  return me ? myPages(db, me) : null;
}
