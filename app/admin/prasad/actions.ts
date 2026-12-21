"use server";

import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import type { ActionState } from "@/components/admin/action-form";
import { requestMeta, requireStaff, type Staff } from "@/lib/server/staff";
import { brand } from "@/lib/site";
import { ForbiddenError } from "@/server/authz";
import { archiveProduct, createProduct, replacePincodes, saveSettings, setProductPublished, setStock, updateProduct } from "@/server/prasad/catalog";
import { cancelOrderByStaff, collectAtCounter, markDelivered, markDispatched, markPacked, markReady } from "@/server/prasad/orders";
import { InputError } from "@/server/services/operations";

/**
 * Prasad staff actions (Plan G1–G3). Same rules as the other admin actions: re-check the
 * session, call one service (permission + validation + audit in one transaction), refresh the
 * tags it touched, never echo internal errors.
 */
const done = (message: string): ActionState => ({ ok: true, message, at: Date.now() });
const fail = (message: string): ActionState => ({ ok: false, message, at: Date.now() });

const fieldNames: Record<string, string> = {
  slug: "पता (slug)",
  titleHi: "हिंदी नाम · Hindi name",
  titleEn: "English name",
  summaryHi: "विवरण (हिंदी)",
  summaryEn: "Description (English)",
  weightGrams: "वज़न · Weight",
  ingredientsHi: "सामग्री (हिंदी)",
  ingredientsEn: "Ingredients (English)",
  shelfLifeDays: "उपयोग अवधि · Shelf life",
  sanctumNoteEn: "गर्भगृह नोट · Sanctum note",
  price: "मूल्य · Price",
  hsn: "HSN",
  gstRatePercent: "GST %",
  maxPerOrder: "प्रति ऑर्डर अधिकतम · Max per order",
  delivery: "डिलीवरी / काउंटर · Delivery / pickup",
  published: "प्रकाशन · Publishing",
  available: "स्टॉक · Stock",
  deliveryFee: "डिलीवरी शुल्क · Delivery fee",
  freeAbove: "निःशुल्क डिलीवरी सीमा · Free above",
  feeHsn: "शुल्क SAC/HSN · Fee SAC/HSN",
  feeGstRatePercent: "शुल्क GST % · Fee GST %",
  pickupWhereHi: "काउंटर का स्थान · Pickup place",
  pincodes: "पिनकोड सूची · Pincode list",
  defaultDays: "डिलीवरी दिन · Delivery days",
  courier: "कूरियर · Courier",
  tracking: "ट्रैकिंग सं. · Tracking no.",
  reason: "कारण · Reason",
  code: "ऑर्डर कोड · Order code",
  id: "प्रविष्टि · Entry",
};

type Meta = { ipMasked: string | null; now: Date };

function explain(error: unknown): ActionState {
  if (error instanceof InputError) return fail(`${fieldNames[error.field] ?? error.field}: ${error.message}`);
  if (error instanceof ForbiddenError) return fail("अनुमति नहीं · Not allowed");
  console.error("[admin] prasad action failed:", (error as Error).name);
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
const productKeys = ["slug", "titleHi", "titleEn", "summaryHi", "summaryEn", "isFood", "weightGrams", "ingredientsHi", "ingredientsEn", "shelfLifeDays", "sanctumNoteHi", "sanctumNoteEn", "price", "hsn", "gstRatePercent", "maxPerOrder", "delivery", "pickup", "position"];
const productInput = (data: FormData) => Object.fromEntries(productKeys.map((k) => [k, str(data, k)]));
const taxInvoice = () => brand.trust.gst?.mode === "tax_invoice";

export async function createProductAction(_: ActionState, data: FormData): Promise<ActionState> {
  let id: string | null = null;
  const r = await run(async (s, meta) => {
    const out = await createProduct(s.ctx.db, s.actor, productInput(data), meta);
    id = out.row.id;
    return out;
  }, "प्रसाद बना (अप्रकाशित, स्टॉक 0) · Product created (unpublished, stock 0)");
  if (r?.ok && id) redirect(`/admin/prasad/${id}`);
  return r;
}

export async function updateProductAction(_: ActionState, data: FormData): Promise<ActionState> {
  return run((s, meta) => updateProduct(s.ctx.db, s.actor, str(data, "id"), productInput(data), meta), "सहेजा गया · Saved");
}

export async function setProductPublishedAction(_: ActionState, data: FormData): Promise<ActionState> {
  const on = str(data, "published") === "true";
  return run((s, meta) => setProductPublished(s.ctx.db, s.actor, str(data, "id"), on, { taxInvoice: taxInvoice() }, meta), on ? "प्रकाशित · Published" : "अप्रकाशित · Unpublished");
}

export async function archiveProductAction(_: ActionState, data: FormData): Promise<ActionState> {
  return run((s, meta) => archiveProduct(s.ctx.db, s.actor, str(data, "id"), meta), "हटाया गया · Archived");
}

export async function setStockAction(_: ActionState, data: FormData): Promise<ActionState> {
  return run((s, meta) => setStock(s.ctx.db, s.actor, str(data, "id"), str(data, "available"), meta), "स्टॉक सहेजा · Stock saved");
}

export async function saveSettingsAction(_: ActionState, data: FormData): Promise<ActionState> {
  const keys = ["deliveryOn", "deliveryFee", "freeAbove", "feeHsn", "feeGstRatePercent", "pickupOn", "pickupWhereHi", "pickupWhereEn"];
  return run((s, meta) => saveSettings(s.ctx.db, s.actor, Object.fromEntries(keys.map((k) => [k, str(data, k)])), { taxInvoice: taxInvoice() }, meta), "सेटिंग सहेजी · Settings saved");
}

/** CSV upload (≤ 600 KB, well under the server-action body limit). Read as text, parsed on the server. */
export async function replacePincodesAction(_: ActionState, data: FormData): Promise<ActionState> {
  const file = data.get("file");
  const text = file instanceof File && file.size > 0 && file.size <= 600_000 ? await file.text() : str(data, "list");
  return run(async (s, meta) => {
    const r = await replacePincodes(s.ctx.db, s.actor, text, str(data, "defaultDays"), meta);
    return { tags: r.tags, message: `${r.count} पिनकोड सहेजे · ${r.count} pincodes saved` };
  }, "");
}

export async function packAction(_: ActionState, data: FormData): Promise<ActionState> {
  return run(async (s, meta) => void (await markPacked(s.ctx.db, s.actor, str(data, "id"), meta)), "पैक · Packed");
}

export async function dispatchAction(_: ActionState, data: FormData): Promise<ActionState> {
  return run(async (s, meta) => void (await markDispatched(s.ctx.db, s.actor, str(data, "id"), { courier: str(data, "courier"), tracking: str(data, "tracking") }, meta)), "भेजा गया, भक्त को सूचना जाएगी · Dispatched, the devotee will be told");
}

export async function deliveredAction(_: ActionState, data: FormData): Promise<ActionState> {
  return run(async (s, meta) => void (await markDelivered(s.ctx.db, s.actor, str(data, "id"), meta)), "पहुँच गया · Delivered");
}

export async function readyAction(_: ActionState, data: FormData): Promise<ActionState> {
  return run(async (s, meta) => void (await markReady(s.ctx.db, s.actor, str(data, "id"), meta)), "काउंटर पर तैयार, भक्त को सूचना जाएगी · Ready, the devotee will be told");
}

export async function cancelOrderAction(_: ActionState, data: FormData): Promise<ActionState> {
  return run(async (s, meta) => {
    const r = await cancelOrderByStaff(s.ctx.db, s.actor, str(data, "id"), str(data, "reason"), meta);
    return { message: `रद्द, ₹${(r.refundPaise / 100).toFixed(2)} की धनवापसी शुरू · Cancelled, refund started` };
  }, "");
}

export async function collectAction(_: ActionState, data: FormData): Promise<ActionState> {
  return run(async (s, meta) => {
    const r = await collectAtCounter(s.ctx.db, s.actor, s.ctx.key, { token: str(data, "token") || undefined, code: str(data, "code") }, meta);
    return { message: r.already ? "पहले ही दिया जा चुका · Already collected" : "प्रसाद दिया गया · Handed over" };
  }, "");
}
