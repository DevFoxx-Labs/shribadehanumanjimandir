/**
 * Outbox jobs (owner decision 2026-12-20: DB outbox + cron route). Enqueue inside the
 * transaction that needs the work; /api/jobs/run claims due jobs with SKIP LOCKED, runs them
 * after the claim commits, and retries with exponential backoff. A job that keeps failing stops
 * after `max_attempts` with its last error kept for staff (never personal data in errors).
 */
import { and, eq, sql } from "drizzle-orm";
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

export async function runDueJobs(db: Db, handlers: JobHandlers, now: Date, limit = 10): Promise<{ ran: number; failed: number }> {
  const claimed = await db.execute<{ id: number; kind: string; payload: Record<string, unknown>; attempts: number; max_attempts: number }>(sql`
    update jobs set locked_until = ${new Date(now.getTime() + LOCK_MS).toISOString()}::timestamptz, attempts = attempts + 1
    where id in (
      select id from jobs
      where done_at is null and run_at <= ${now.toISOString()}::timestamptz and attempts < max_attempts
        and (locked_until is null or locked_until < ${now.toISOString()}::timestamptz)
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
