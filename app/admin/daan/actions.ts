"use server";

import { updateTag } from "next/cache";
import type { ActionState } from "@/components/admin/action-form";
import { requestMeta, requireStaff, type Staff } from "@/lib/server/staff";
import { ForbiddenError } from "@/server/authz";
import { cancelReceipt } from "@/server/daan/donations";
import { archivePurpose, createPurpose, setPurposeActive, updatePurpose } from "@/server/daan/purposes";
import { recordFiling } from "@/server/daan/tenbe";
import { brand } from "@/lib/site";
import { InputError } from "@/server/services/operations";

/**
 * Donation staff actions (Plan F1/F5). Same rules as the other admin actions: re-check the
 * session, call one service (permission + validation + audit in one transaction), refresh the
 * tags it touched, never echo internal errors.
 */
const done = (message: string): ActionState => ({ ok: true, message, at: Date.now() });
const fail = (message: string): ActionState => ({ ok: false, message, at: Date.now() });

const fieldNames: Record<string, string> = {
  titleHi: "हिंदी नाम · Hindi name",
  titleEn: "अंग्रेज़ी नाम · English name",
  whereHi: "दान कहाँ जाता है (हिंदी)",
  whereEn: "Where it goes (English)",
  position: "क्रम · Order",
  reason: "कारण · Reason",
  id: "प्रविष्टि · Entry",
  fy: "वित्त वर्ष · Financial year",
  arn: "ARN",
  filedOn: "दाखिल तिथि · Filed on",
};

type Meta = { ipMasked: string | null; now: Date };

function explain(error: unknown): ActionState {
  if (error instanceof InputError) return fail(`${fieldNames[error.field] ?? error.field}: ${error.message}`);
  if (error instanceof ForbiddenError) return fail("अनुमति नहीं · Not allowed");
  console.error("[admin] daan action failed:", (error as Error).name);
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
const purposeInput = (data: FormData) => Object.fromEntries(["titleHi", "titleEn", "whereHi", "whereEn", "position"].map((k) => [k, str(data, k)]));

export async function createPurposeAction(_: ActionState, data: FormData): Promise<ActionState> {
  return run((s, meta) => createPurpose(s.ctx.db, s.actor, purposeInput(data), meta), "उद्देश्य बना (अभी बंद) · Purpose created (switched off)");
}

export async function updatePurposeAction(_: ActionState, data: FormData): Promise<ActionState> {
  return run((s, meta) => updatePurpose(s.ctx.db, s.actor, str(data, "id"), purposeInput(data), meta), "सहेजा गया · Saved");
}

export async function setPurposeActiveAction(_: ActionState, data: FormData): Promise<ActionState> {
  const on = str(data, "active") === "true";
  return run((s, meta) => setPurposeActive(s.ctx.db, s.actor, str(data, "id"), on, meta), on ? "चालू · Switched on" : "बंद · Switched off");
}

export async function archivePurposeAction(_: ActionState, data: FormData): Promise<ActionState> {
  return run((s, meta) => archivePurpose(s.ctx.db, s.actor, str(data, "id"), meta), "हटाया गया · Archived");
}

export async function cancelReceiptAction(_: ActionState, data: FormData): Promise<ActionState> {
  return run(async (s, meta) => {
    const r = await cancelReceipt(s.ctx.db, s.actor, str(data, "id"), str(data, "reason"), meta);
    return { tags: r.tags, message: `रसीद ${r.receiptNo} रद्द (विपरीत प्रविष्टि) · Receipt cancelled (reversing entry)` };
  }, "");
}

/** Form 10BD filing as recorded on the income-tax portal (Plan I batch 3). Off with donations. */
export async function recordTenbdAction(_: ActionState, data: FormData): Promise<ActionState> {
  if (!brand.features.donations) return fail("दान बंद है · Donations are switched off");
  return run(async (s, meta) => {
    const r = await recordFiling(s.ctx.db, s.actor, { fy: str(data, "fy"), arn: str(data, "arn"), filedOn: str(data, "filedOn") }, meta);
    return { message: r.revision === 0 ? "10BD दर्ज · Form 10BD recorded" : `संशोधित 10BD दर्ज (संशोधन ${r.revision}) · Revised Form 10BD recorded (revision ${r.revision})` };
  }, "");
}
