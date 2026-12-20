import { timingSafeEqual } from "node:crypto";
import { getDb } from "@/lib/server/db";
import { razorpayGateway, razorpayKeys } from "@/lib/server/razorpay";
import { runDueJobs, type JobHandlers } from "@/server/commerce/jobs";
import { expireCheckouts, purgeExpired, refundJobs } from "@/server/commerce/payments";

/**
 * Outbox runner + housekeeping (owner decision: DB outbox + cron). Call every minute from
 * Vercel Cron (GET) or any scheduler (POST) with `Authorization: Bearer <CRON_SECRET>`.
 * Fail closed: no CRON_SECRET (≥ 32 chars) or a wrong one → 404, so the route isn't even
 * visible. It releases expired holds, runs due jobs and applies the retention schedule.
 */
function authorised(request: Request): boolean {
  const secret = process.env.CRON_SECRET ?? "";
  const given = request.headers.get("authorization") ?? "";
  if (secret.length < 32) return false;
  const a = Buffer.from(`Bearer ${secret}`);
  const b = Buffer.from(given);
  return a.length === b.length && timingSafeEqual(a, b);
}

async function run(request: Request): Promise<Response> {
  if (!authorised(request)) return new Response(null, { status: 404 });
  const db = await getDb();
  if (!db) return new Response(null, { status: 404 });
  const now = new Date();
  const keys = razorpayKeys();
  const handlers: JobHandlers = keys ? refundJobs(db, razorpayGateway(keys)) : {};
  const expired = await expireCheckouts(db, now);
  const jobs = await runDueJobs(db, handlers, now, 20);
  const purged = await purgeExpired(db, now);
  return Response.json({ expired, jobs, purged }, { headers: { "cache-control": "no-store" } });
}

export const GET = run;
export const POST = run;
