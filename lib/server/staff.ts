import "server-only";
import { cookies, headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import type { Actor } from "@/server/audit";
import { can, type Action } from "@/server/authz";
export { can };
import { loadKey, maskIp } from "@/server/auth/crypto";
import { readSession, SESSION_MAX_MS, type LiveSession } from "@/server/auth/sessions";
import type { Db } from "@/server/db/client";
import { getDb } from "@/lib/server/db";
import { brand } from "@/lib/site";

/**
 * Staff admin gate + session (Plan C2/C6). Every admin page, action and route handler goes
 * through here. Fail closed: no FEATURE_ADMIN=true, no database or no valid
 * AUTH_ENCRYPTION_KEY → the whole admin is a 404.
 */
const secure = process.env.NODE_ENV === "production";
/** `__Host-` = Secure, no Domain, Path=/ (can't be set by a subdomain). Plain name on http dev. */
export const STAFF_COOKIE = secure ? "__Host-rd_staff" : "rd_staff";

export type AdminContext = { db: Db; key: Buffer };

export async function adminContext(): Promise<AdminContext> {
  await connection(); // request time only: never prerendered
  if (!brand.features.admin) notFound();
  const db = await getDb();
  if (!db) notFound();
  let key: Buffer;
  try {
    key = loadKey(process.env.AUTH_ENCRYPTION_KEY, process.env.AUTH_ENCRYPTION_KEY_PREVIOUS);
  } catch {
    notFound();
  }
  return { db, key };
}

export async function requestMeta() {
  const h = await headers();
  const ip = h.get("x-real-ip") ?? h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null;
  return { ipMasked: maskIp(ip), userAgent: h.get("user-agent"), now: new Date() };
}

export async function readStaffToken(): Promise<string | undefined> {
  return (await cookies()).get(STAFF_COOKIE)?.value;
}

export async function setStaffCookie(token: string, fullSession: boolean): Promise<void> {
  (await cookies()).set(STAFF_COOKIE, token, {
    httpOnly: true,
    secure,
    sameSite: "strict",
    path: "/",
    maxAge: Math.floor((fullSession ? SESSION_MAX_MS : 10 * 60 * 1000) / 1000),
  });
}

export async function clearStaffCookie(): Promise<void> {
  (await cookies()).delete(STAFF_COOKIE);
}

export type Staff = { ctx: AdminContext; session: LiveSession; actor: Actor; may: (action: Action) => boolean };

/**
 * The signed-in staff member with 2FA done, or a redirect to sign in. Pages show a "not
 * allowed" screen when `may(action)` is false; the service functions check the permission
 * again (server/authz.ts), so a page check never protects an action on its own.
 */
export async function requireStaff(): Promise<Staff> {
  const ctx = await adminContext();
  const session = await readSession(ctx.db, await readStaffToken(), new Date());
  if (!session) redirect("/admin/login");
  if (!session.mfaPassed) redirect(session.user.totpConfirmed ? "/admin/verify" : "/admin/setup");
  const role = session.user.role;
  return { ctx, session, actor: { id: session.user.id, email: session.user.email, role }, may: (action) => can(role, action) };
}
