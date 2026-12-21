"use server";

import { prasadContext } from "@/lib/server/commerce";
import { requestMeta } from "@/lib/server/staff";
import { hit } from "@/server/auth/throttle";
import { liveModes, serviceDays } from "@/server/prasad/catalog";
import { PINCODE_RE } from "@/server/prasad/rules";

/**
 * Pincode check on the product page (Plan G1, PRASAD-11a). Re-checks the prasad gate (404 when
 * switched off) and is rate-limited per IP, so the list can't be scraped quickly. The checkout
 * checks the pincode again; this is only a hint for the devotee.
 */
export type PincodeResult = { ok: true; served: boolean; days: number | null } | { ok: false; error: "throttled" | "invalid" };

export async function checkPincodeAction(pincode: string): Promise<PincodeResult> {
  const ctx = await prasadContext();
  const meta = await requestMeta();
  const r = await hit(ctx.db, `prasad-pin:ip:${meta.ipMasked ?? "none"}`, 30, 15 * 60, meta.now);
  if (!r.allowed) return { ok: false, error: "throttled" };
  const code = typeof pincode === "string" ? pincode.trim() : "";
  if (!PINCODE_RE.test(code)) return { ok: false, error: "invalid" };
  if (!(await liveModes(ctx.db)).delivery) return { ok: true, served: false, days: null };
  const days = await serviceDays(ctx.db, code);
  return { ok: true, served: days !== null, days };
}
