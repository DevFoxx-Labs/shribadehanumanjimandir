import { randomBytes } from "node:crypto";
import { revalidateTag } from "next/cache";
import { cookies } from "next/headers";
import { loadKey, maskIp } from "@/server/auth/crypto";
import { readSession } from "@/server/auth/sessions";
import { can } from "@/server/authz";
import { InputError, recordShringarPhoto, tags } from "@/server/services/operations";
import { getDb } from "@/lib/server/db";
import { ImageError, MAX_UPLOAD_BYTES, toShringarWebp } from "@/lib/server/images";
import { STAFF_COOKIE } from "@/lib/server/staff";
import { putObject, storageConfigured } from "@/lib/server/storage";
import { brand } from "@/lib/site";

/**
 * Shringar photo upload (Plan C4). A route handler, not a server action, so the session,
 * permission, origin and size are checked BEFORE the body is read (server actions keep the
 * 1 MB default for everything else). Then: decode-check → WebP (metadata dropped) → private
 * storage under a random key → DB row + audit in one transaction → refresh the pages.
 */
const json = (status: number, body: Record<string, unknown>) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" } });

export async function POST(request: Request) {
  if (!brand.features.admin) return json(404, { error: "not found" });
  const db = await getDb();
  try {
    loadKey(process.env.AUTH_ENCRYPTION_KEY, process.env.AUTH_ENCRYPTION_KEY_PREVIOUS);
  } catch {
    return json(404, { error: "not found" });
  }
  if (!db) return json(404, { error: "not found" });

  // CSRF: same-origin only (the cookie is also SameSite=Strict).
  const origin = request.headers.get("origin");
  if (!origin || origin !== new URL(request.url).origin) return json(403, { error: "bad origin" });

  const now = new Date();
  const session = await readSession(db, (await cookies()).get(STAFF_COOKIE)?.value, now);
  if (!session || !session.mfaPassed) return json(401, { error: "sign in" });
  if (!can(session.user.role, "shringar.publish")) return json(403, { error: "not allowed" });
  if (!storageConfigured()) return json(503, { error: "storage not configured" });

  const length = Number(request.headers.get("content-length") ?? "0");
  if (!length || length > MAX_UPLOAD_BYTES + 64 * 1024) return json(413, { error: "file too large (max 12 MB)" });

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return json(400, { error: "bad form" });
  }
  const file = form.get("photo");
  if (!(file instanceof File) || file.size === 0) return json(422, { error: "choose a photo" });
  if (file.size > MAX_UPLOAD_BYTES) return json(413, { error: "file too large (max 12 MB)" });

  try {
    const image = await toShringarWebp(new Uint8Array(await file.arrayBuffer()));
    const base = `shringar/${randomBytes(18).toString("base64url")}`;
    for (const f of image.files) await putObject(`${base}-${f.width}.webp`, f.data, "image/webp");
    const actor = { id: session.user.id, email: session.user.email, role: session.user.role };
    const ip = request.headers.get("x-real-ip") ?? request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null;
    await recordShringarPhoto(db, actor, { forDate: form.get("forDate"), objectKey: base, width: image.width, height: image.height }, { ipMasked: maskIp(ip), now });
    revalidateTag(tags.shringar, { expire: 0 });
    return json(200, { ok: true });
  } catch (error) {
    if (error instanceof ImageError) return json(422, { error: error.message });
    if (error instanceof InputError) return json(422, { error: `${error.field}: ${error.message}` });
    console.error("[admin] shringar upload failed:", (error as Error).name);
    return json(500, { error: "upload failed" });
  }
}
