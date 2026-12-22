import { cookies } from "next/headers";
import { loadKey, maskIp } from "@/server/auth/crypto";
import { readSession } from "@/server/auth/sessions";
import { can } from "@/server/authz";
import { attachCertificate, TENBE_MAX_BYTES } from "@/server/daan/tenbe";
import { InputError } from "@/server/services/operations";
import { getDb } from "@/lib/server/db";
import { STAFF_COOKIE } from "@/lib/server/staff";
import { brand } from "@/lib/site";

/**
 * Form 10BE upload (Plan I batch 3): the PDF the income-tax portal generated for one donor.
 * A route handler, so the session, 2FA, permission, origin and size are checked BEFORE the body
 * is read. The service then checks the PDF, the 10BD filing and the PAN ending against this
 * donor's 80G receipts, and writes the file + audit row in one transaction.
 */
const json = (status: number, body: Record<string, unknown>) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" } });

const field = (form: FormData, key: string) => {
  const v = form.get(key);
  return typeof v === "string" ? v : "";
};

export async function POST(request: Request) {
  if (!brand.features.admin || !brand.features.donations) return json(404, { error: "not found" });
  const db = await getDb();
  try {
    loadKey(process.env.AUTH_ENCRYPTION_KEY, process.env.AUTH_ENCRYPTION_KEY_PREVIOUS);
  } catch {
    return json(404, { error: "not found" });
  }
  if (!db) return json(404, { error: "not found" });

  // CSRF: same origin only (the staff cookie is also SameSite=Strict).
  const origin = request.headers.get("origin");
  if (!origin || origin !== new URL(request.url).origin) return json(403, { error: "bad origin" });

  const now = new Date();
  const session = await readSession(db, (await cookies()).get(STAFF_COOKIE)?.value, now);
  if (!session || !session.mfaPassed) return json(401, { error: "sign in" });
  if (!can(session.user.role, "tenbe.manage")) return json(403, { error: "not allowed" });

  const length = Number(request.headers.get("content-length") ?? "0");
  if (!length || length > TENBE_MAX_BYTES + 16 * 1024) return json(413, { error: "file too large (max 1 MB)" });

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return json(400, { error: "bad form" });
  }
  const file = form.get("pdf");
  if (!(file instanceof File) || file.size === 0) return json(422, { error: "choose the PDF" });
  if (file.size > TENBE_MAX_BYTES) return json(413, { error: "file too large (max 1 MB)" });

  try {
    const actor = { id: session.user.id, email: session.user.email, role: session.user.role };
    const ip = request.headers.get("x-real-ip") ?? request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null;
    const r = await attachCertificate(db, actor, { fy: field(form, "fy"), devoteeId: field(form, "devoteeId"), panLast4: field(form, "panLast4"), pdf: new Uint8Array(await file.arrayBuffer()) }, { ipMasked: maskIp(ip), now });
    return json(200, { ok: true, replaced: r.replaced });
  } catch (error) {
    if (error instanceof InputError) return json(422, { error: `${error.field}: ${error.message}` });
    console.error("[admin] 10BE upload failed:", (error as Error).name);
    return json(500, { error: "upload failed" });
  }
}
