"use server";

import { eventsContext, currentDevotee } from "@/lib/server/commerce";
import { requestMeta } from "@/lib/server/staff";
import { hit } from "@/server/auth/throttle";
import { cancelRegistration, register } from "@/server/events/events";
import { InputError } from "@/server/services/operations";

/**
 * Event sign-ups (Plan I batch 2). The devotee always comes from the session; the event from its
 * slug; seats from the server. Refused (404) while events or sign-in are off (eventsContext).
 * Limits per devotee: 20 sign-ups and 20 cancels per 15 minutes (far above real use).
 */
export type EventError = "signin" | "throttled" | "name" | "full" | "closed" | "limit" | "gone" | "generic";
export type SignUpState = { ok: true; status: "confirmed" | "waitlisted"; already: boolean } | { ok: false; error: EventError };

type Who = { fail: { ok: false; error: EventError } } | { fail?: undefined; ctx: Awaited<ReturnType<typeof eventsContext>>; devotee: NonNullable<Awaited<ReturnType<typeof currentDevotee>>>; meta: Awaited<ReturnType<typeof requestMeta>> };

async function who(bucket: string): Promise<Who> {
  const ctx = await eventsContext();
  const devotee = await currentDevotee(ctx);
  if (!devotee) return { fail: { ok: false as const, error: "signin" as const } };
  const meta = await requestMeta();
  if (!(await hit(ctx.db, `event:${bucket}:${devotee.id}`, 20, 15 * 60, meta.now)).allowed) return { fail: { ok: false as const, error: "throttled" as const } };
  return { ctx, devotee, meta };
}

function explain(e: unknown): { ok: false; error: EventError } {
  if (e instanceof InputError) {
    if (e.field === "name") return { ok: false, error: "name" };
    if (/full/.test(e.message)) return { ok: false, error: "full" };
    if (/closed/.test(e.message)) return { ok: false, error: "closed" };
    if (/at most/.test(e.message)) return { ok: false, error: "limit" };
    return { ok: false, error: "gone" };
  }
  console.error("[karyakram] action failed:", e instanceof Error ? e.name : "error");
  return { ok: false, error: "generic" };
}

export async function signUpAction(input: { slug: string; name: string }): Promise<SignUpState> {
  const s = await who("signup");
  if (s.fail) return s.fail;
  try {
    const r = await register(s.ctx.db, s.devotee.id, input?.slug, { name: input?.name }, s.meta.now);
    return { ok: true, status: r.status, already: r.already };
  } catch (e) {
    return explain(e);
  }
}

export async function cancelSignUpAction(registrationId: string): Promise<{ ok: true } | { ok: false; error: EventError }> {
  const s = await who("cancel");
  if (s.fail) return s.fail;
  try {
    await cancelRegistration(s.ctx.db, s.devotee.id, registrationId, s.meta.now);
    return { ok: true };
  } catch (e) {
    return explain(e);
  }
}
