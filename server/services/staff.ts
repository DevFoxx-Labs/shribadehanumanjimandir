/** Staff accounts (admin only, PRD ADM-10): list and disable. Creating is in server/auth/login.ts. */
import { asc, desc, eq } from "drizzle-orm";
import { recordAudit, type Actor } from "../audit.ts";
import { assertCan } from "../authz.ts";
import { deleteOtherSessions } from "../auth/sessions.ts";
import type { Db } from "../db/client.ts";
import { auditLog, staffUsers } from "../db/schema.ts";
import { InputError } from "./operations.ts";

export async function listStaff(db: Db, actor: Actor) {
  assertCan(actor.role, "staff.manage");
  return db
    .select({ id: staffUsers.id, email: staffUsers.email, name: staffUsers.name, role: staffUsers.role, totpConfirmedAt: staffUsers.totpConfirmedAt, disabledAt: staffUsers.disabledAt, lockedUntil: staffUsers.lockedUntil })
    .from(staffUsers)
    .orderBy(asc(staffUsers.name));
}

/** Disables an account and ends its sessions at once. An admin can't disable their own account. */
export async function disableStaff(db: Db, actor: Actor, id: unknown, meta: { ipMasked: string | null; now: Date }) {
  assertCan(actor.role, "staff.manage");
  if (typeof id !== "string" || !/^[0-9a-f-]{36}$/.test(id)) throw new InputError("id", "invalid");
  if (id === actor.id) throw new InputError("id", "you can't disable your own account");
  await db.transaction(async (tx) => {
    const [before] = await tx.select({ email: staffUsers.email, role: staffUsers.role, disabledAt: staffUsers.disabledAt }).from(staffUsers).where(eq(staffUsers.id, id)).limit(1);
    if (!before || before.disabledAt) throw new InputError("id", "not found");
    await tx.update(staffUsers).set({ disabledAt: meta.now, updatedAt: meta.now }).where(eq(staffUsers.id, id));
    await recordAudit(tx, { actor, action: "staff.disabled", entity: "staff_user", entityId: id, before, ipMasked: meta.ipMasked });
  });
  await deleteOtherSessions(db, id);
}

export async function recentAudit(db: Db, actor: Actor, limit = 100) {
  assertCan(actor.role, "audit.view");
  return db.select().from(auditLog).orderBy(desc(auditLog.id)).limit(limit);
}
