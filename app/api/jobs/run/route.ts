import { timingSafeEqual } from "node:crypto";
import { aartiLabels } from "@/content/temple/timings";
import { getTimingConfig } from "@/lib/data/public";
import { getDb } from "@/lib/server/db";
import { pushSender } from "@/lib/server/push";
import { razorpayGateway, razorpayKeys, razorpaySettlements } from "@/lib/server/razorpay";
import { brand, remindersReady } from "@/lib/site";
import { scheduleSettlementFetches, settlementJobs } from "@/server/daan/recon";
import { receiptJobs } from "@/server/notify/receipt";
import { prasadJobs } from "@/server/notify/prasad";
import { purgeDoneJobs, runDueJobs, type JobHandlers } from "@/server/commerce/jobs";
import { expireCheckouts, purgeExpired, refundJobs } from "@/server/commerce/payments";
import { messageChannels, messageSite } from "@/lib/server/notify";
import { proofStorage } from "@/lib/server/storage";
import { loadKey } from "@/server/auth/crypto";
import { notifyJobs } from "@/server/notify/booking";
import { proofJobs, purgeSevaData } from "@/server/seva/proofs";
import { purgeThrottle } from "@/server/auth/throttle";
import { purgeSpent } from "@/server/ramnaam/ramnaam";
import { purgeRegistrations } from "@/server/events/events";
import { eventJobs } from "@/server/notify/events";
import { tenbeJobs } from "@/server/notify/tenbe";
import { purgePushSubscriptions, REMINDER_JOB, reminderJobs, scheduleAartiReminders } from "@/server/reminders/reminders";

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
  // Every kind that can be queued has a handler; one that can't run yet (no keys) fails and
  // retries, so nothing is lost and staff see it as stuck.
  const missing = (what: string) => async () => {
    throw new Error(`${what} not configured`);
  };
  let key: Buffer | null = null;
  try {
    key = loadKey(process.env.AUTH_ENCRYPTION_KEY, process.env.AUTH_ENCRYPTION_KEY_PREVIOUS);
  } catch {
    key = null;
  }
  const storage = proofStorage();
  const handlers: JobHandlers = {
    "refund.issue": missing("payment gateway"),
    "notify.booking": missing("server key"),
    "proof.delete": missing("storage"),
    "notify.receipt": missing("server key"),
    "settlement.fetch": missing("payment gateway"),
    "notify.prasad": missing("server key"),
    // Event messages need only a channel (no signed links); with none set the handler fails and retries.
    ...eventJobs(db, messageChannels(), messageSite()),
    ...tenbeJobs(db, messageChannels(), messageSite()),
    // Reminders switched off after jobs were queued: drop them quietly (never send when off).
    "notify.reminder": async () => {},
    ...(keys ? { ...refundJobs(db, razorpayGateway(keys)), ...settlementJobs(db, razorpaySettlements(keys)) } : {}),
    ...(key ? { ...notifyJobs(db, key, messageChannels(), messageSite()), ...receiptJobs(db, key, messageChannels(), messageSite()), ...prasadJobs(db, key, messageChannels(), messageSite()) } : {}),
    ...(storage ? proofJobs(db, storage) : {}),
    ...(remindersReady(process.env)
      ? reminderJobs(db, { push: pushSender(), email: messageChannels().email }, { url: brand.url, templeName: brand.name.hi, labels: aartiLabels, link: `${brand.url}${brand.features.liveDarshan ? "/live" : "/darshan"}` })
      : {}),
  };
  const expired = await expireCheckouts(db, now);
  // Daily settlement recon for the accounts screen (once per day: dedupe key per report day).
  if (keys && brand.features.donations) await scheduleSettlementFetches(db, now);
  // Aarti reminders (Plan H4): times only from the timings engine, staff overrides included.
  const reminders = remindersReady(process.env) ? await scheduleAartiReminders(db, await getTimingConfig(), now) : 0;
  const jobs = await runDueJobs(db, handlers, now, 20, { except: [REMINDER_JOB] });
  // Reminders in their own pass, bounded per minute (peak-day runbook: raise or add a worker).
  const reminderRun = await runDueJobs(db, handlers, now, 300, { only: [REMINDER_JOB] });
  const purged = { ...(await purgeExpired(db, now)), ...(await purgeSevaData(db, now)), pushSubscriptions: await purgePushSubscriptions(db, now), messageJobs: await purgeDoneJobs(db, now), throttle: await purgeThrottle(db, now), ramNaamTokens: await purgeSpent(db, now), eventSignUps: await purgeRegistrations(db, now) };
  return Response.json({ expired, reminders: { queued: reminders, ...reminderRun }, jobs, purged }, { headers: { "cache-control": "no-store" } });
}

export const GET = run;
export const POST = run;
