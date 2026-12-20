/**
 * Append-only audit log (PRD ADM-12, Plan C3). Call it with the SAME transaction as the change
 * it records, so a change without its audit row can't happen (and vice versa).
 */
import type { Db } from "./db/client.ts";
import { auditLog } from "./db/schema.ts";

export type Actor = { id: string; email: string; role: string };
export type Tx = Parameters<Parameters<Db["transaction"]>[0]>[0];

export async function recordAudit(
  tx: Tx | Db,
  entry: { actor: Actor | null; action: string; entity: string; entityId?: string | null; before?: unknown; after?: unknown; ipMasked?: string | null },
): Promise<void> {
  await tx.insert(auditLog).values({
    actorId: entry.actor?.id ?? null,
    actorEmail: entry.actor?.email ?? null,
    action: entry.action,
    entity: entry.entity,
    entityId: entry.entityId ?? null,
    before: (entry.before ?? null) as never,
    after: (entry.after ?? null) as never,
    ipMasked: entry.ipMasked ?? null,
  });
}
