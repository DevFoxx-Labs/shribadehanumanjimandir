/**
 * Outbox jobs (owner decision 2026-12-20: DB outbox + cron route). Enqueue inside the
 * transaction that needs the work; /api/jobs/run claims due jobs with SKIP LOCKED, runs them
 * after the claim commits, and retries with exponential backoff. A job that keeps failing stops
 * after `max_attempts` with its last error kept for staff (never personal data in errors).
 */
import { and, eq, inArray, isNotNull, like, lt, sql } from "drizzle-orm";
import type { Tx } from "../audit.ts";
import type { Db } from "../db/client.ts";
import { jobs } from "../db/schema.ts";

export type JobHandler = (payload: Record<string, unknown>, now: Date) => Promise<void>;
export type JobHandlers = Readonly<Record<string, JobHandler>>;

export async function enqueue(q: Db | Tx, kind: string, payload: Record<string, unknown>, opts: { dedupeKey?: string; runAt?: Date } = {}): Promise<void> {
  await q
    .insert(jobs)
    .values({ kind, payload, dedupeKey: opts.dedupeKey ?? null, runAt: opts.runAt ?? new Date() })
    .onConflictDoNothing({ target: jobs.dedupeKey });
}

const LOCK_MS = 2 * 60 * 1000;
export const backoffMs = (attempts: number) => Math.min(60, 2 ** Math.max(0, attempts - 1)) * 60 * 1000;

/**
 * Claims and runs due jobs. `only` / `except` split the queue into passes (Phase H: aarti
 * reminders run in their own pass, so a burst of them never delays a receipt or a refund).
 */
export async function runDueJobs(db: Db, handlers: JobHandlers, now: Date, limit = 10, filter: { only?: readonly string[]; except?: readonly string[] } = {}): Promise<{ ran: number; failed: number }> {
  const kindFilter = filter.only?.length ? sql`and kind in (${sql.join(filter.only.map((k) => sql`${k}`), sql`, `)})` : filter.except?.length ? sql`and kind not in (${sql.join(filter.except.map((k) => sql`${k}`), sql`, `)})` : sql``;
  const claimed = await db.execute<{ id: number; kind: string; payload: Record<string, unknown>; attempts: number; max_attempts: number }>(sql`
    update jobs set locked_until = ${new Date(now.getTime() + LOCK_MS).toISOString()}::timestamptz, attempts = attempts + 1
    where id in (
      select id from jobs
      where done_at is null and run_at <= ${now.toISOString()}::timestamptz and attempts < max_attempts
        and (locked_until is null or locked_until < ${now.toISOString()}::timestamptz)
        ${kindFilter}
      order by run_at, id limit ${limit}
      for update skip locked
    )
    returning id, kind, payload, attempts, max_attempts`);
  const rows = (Array.isArray(claimed) ? claimed : (claimed as unknown as { rows: unknown[] }).rows) as { id: number; kind: string; payload: Record<string, unknown>; attempts: number; max_attempts: number }[];
  let failed = 0;
  for (const job of rows) {
    const handler = handlers[job.kind];
    try {
      if (!handler) throw new Error(`no handler for ${job.kind}`);
      await handler(job.payload, now);
      await db.update(jobs).set({ doneAt: new Date(), lockedUntil: null, lastError: null }).where(eq(jobs.id, job.id));
    } catch (e) {
      failed++;
      const message = e instanceof Error ? e.message : String(e);
      await db
        .update(jobs)
        .set({ lockedUntil: null, lastError: message.slice(0, 300), runAt: new Date(now.getTime() + backoffMs(job.attempts)) })
        .where(and(eq(jobs.id, job.id)));
    }
  }
  return { ran: rows.length, failed };
}

/**
 * Jobs that need a person (gap #28): failed at least 3 times or gave up. Shown on the staff
 * bookings screen; errors never contain personal data (handlers throw short codes only).
 */
export async function stuckJobs(db: Db, limit = 50) {
  return db
    .select({ id: jobs.id, kind: jobs.kind, attempts: jobs.attempts, maxAttempts: jobs.maxAttempts, lastError: jobs.lastError, createdAt: jobs.createdAt, runAt: jobs.runAt })
    .from(jobs)
    .where(and(sql`${jobs.doneAt} is null`, sql`${jobs.attempts} >= least(3, ${jobs.maxAttempts})`))
    .orderBy(jobs.createdAt)
    .limit(limit);
}

/**
 * Retention (Plan H6): finished message jobs (notify.*: booking, receipt, prasad, reminder) are
 * deleted 30 days after they ran. Money jobs (refunds, proofs) are kept: their dedupe keys are
 * part of the idempotency proof. Batched so a large backlog never holds a long lock.
 */
export async function purgeDoneJobs(db: Db, now: Date, keepDays = 30): Promise<number> {
  const cutoff = new Date(now.getTime() - keepDays * 86_400_000);
  const old = db
    .select({ id: jobs.id })
    .from(jobs)
    .where(and(isNotNull(jobs.doneAt), lt(jobs.doneAt, cutoff), like(jobs.kind, "notify.%")))
    .limit(5000);
  const rows = await db.delete(jobs).where(inArray(jobs.id, old)).returning({ id: jobs.id });
  return rows.length;
}
