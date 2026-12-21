/**
 * Aarti reminders (PRD DARSHAN-04, NOTIFY; Plan H3–H4). Owner decision 2026-12-20: web push and
 * email only. A devotee picks aartis; each channel is its own optional consent (aarti_push,
 * aarti_email), read again when the message is sent, so a withdrawal stops the next one.
 *
 * The time comes only from the timings engine (base → weekday → staff date rules; a closure
 * cancels the day's reminders). Sent 15 minutes before; quiet hours 21:30–06:00 IST, except the
 * Mangala aarti, which a devotee only gets by choosing it. Messages carry no personal data.
 */
import { and, asc, eq, sql } from "drizzle-orm";
import type { Db } from "../db/client.ts";
import { devotees, pushSubscriptions, reminderPrefs } from "../db/schema.ts";
import { enqueue } from "../commerce/jobs.ts";
import { hasConsent } from "../devotee/consent.ts";
import { InputError } from "../services/operations.ts";
import { istDate, istSecondsOfDay, resolveDay, toSeconds, type TimingConfig } from "../../lib/timings.ts";

export const REMINDER_JOB = "notify.reminder";
export const LEAD_MINUTES = 15;
/** How long after the due time a reminder may still go out (cron runs every minute; allow misses). */
export const SEND_WINDOW_MINUTES = 10;
export const QUIET_FROM = "21:30";
export const QUIET_TO = "06:00";
export const MAX_SUBSCRIPTIONS = 5;
const PER_RUN = 2000;

/** True inside 21:30–06:00 (the window wraps midnight). */
export function inQuietHours(hhmm: string): boolean {
  const s = toSeconds(hhmm);
  return s >= toSeconds(QUIET_FROM) || s < toSeconds(QUIET_TO);
}

const hhmm = (sec: number) => `${String(Math.floor(sec / 3600)).padStart(2, "0")}:${String(Math.floor((sec % 3600) / 60)).padStart(2, "0")}`;

/** The aartis whose reminder is due now (today, IST), after quiet hours and closures. */
export function dueAartis(config: TimingConfig, now: Date): { id: string; time: string; sendAt: string; date: string }[] {
  const { date } = istDate(now);
  const day = resolveDay(config, date);
  if (day.closed) return [];
  const nowSec = istSecondsOfDay(now);
  const out: { id: string; time: string; sendAt: string; date: string }[] = [];
  for (const a of day.aarti) {
    const due = toSeconds(a.time) - LEAD_MINUTES * 60;
    if (due < 0) continue; // an aarti before 00:15 would need yesterday's run; none exist
    if (nowSec < due || nowSec >= due + SEND_WINDOW_MINUTES * 60) continue;
    const sendAt = hhmm(due);
    if (inQuietHours(sendAt) && a.id !== "mangala") continue;
    out.push({ id: a.id, time: a.time, sendAt, date });
  }
  return out;
}

/** Called by the cron route every minute: one job per devotee and aarti, deduplicated per day. */
export async function scheduleAartiReminders(db: Db, config: TimingConfig, now: Date): Promise<number> {
  let queued = 0;
  for (const a of dueAartis(config, now)) {
    const rows = await db
      .select({ devoteeId: reminderPrefs.devoteeId })
      .from(reminderPrefs)
      .where(sql`${a.id} = any(${reminderPrefs.aartis})`)
      .orderBy(asc(reminderPrefs.devoteeId))
      .limit(PER_RUN);
    for (const r of rows) {
      await enqueue(db, REMINDER_JOB, { devoteeId: r.devoteeId, aartiId: a.id, time: a.time, date: a.date }, { dedupeKey: `aarti:${r.devoteeId}:${a.date}:${a.id}` });
      queued++;
    }
  }
  return queued;
}

/** The aartis the devotee chose; ids must exist in the base schedule. */
export async function setReminderAartis(db: Db, devoteeId: string, ids: unknown, known: readonly string[], now: Date): Promise<string[]> {
  const list = Array.isArray(ids) ? [...new Set(ids.filter((x): x is string => typeof x === "string"))] : [];
  if (list.some((id) => !known.includes(id))) throw new InputError("aartis", "unknown aarti");
  if (list.length > 10) throw new InputError("aartis", "too many");
  if (!list.length) {
    await db.delete(reminderPrefs).where(eq(reminderPrefs.devoteeId, devoteeId));
    return [];
  }
  await db.insert(reminderPrefs).values({ devoteeId, aartis: list, updatedAt: now }).onConflictDoUpdate({ target: reminderPrefs.devoteeId, set: { aartis: list, updatedAt: now } });
  return list;
}

export async function getReminderAartis(db: Db, devoteeId: string): Promise<string[]> {
  const [row] = await db.select({ aartis: reminderPrefs.aartis }).from(reminderPrefs).where(eq(reminderPrefs.devoteeId, devoteeId)).limit(1);
  return row?.aartis ?? [];
}

/**
 * Push endpoints come from the browser and are attacker-controlled: only known push services,
 * https, default port, no credentials, bounded size (the sender POSTs to this URL: SSRF guard).
 */
const PUSH_HOST_RE = /^(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|web\.push\.apple\.com|[a-z0-9-]{1,63}\.notify\.windows\.com)$/;
const B64URL_RE = /^[A-Za-z0-9_-]+$/;
export function validPushSubscription(input: unknown): { endpoint: string; p256dh: string; auth: string } | null {
  if (!input || typeof input !== "object") return null;
  const s = input as { endpoint?: unknown; keys?: { p256dh?: unknown; auth?: unknown } };
  if (typeof s.endpoint !== "string" || s.endpoint.length > 1000) return null;
  let url: URL;
  try {
    url = new URL(s.endpoint);
  } catch {
    return null;
  }
  if (url.protocol !== "https:" || url.port !== "" || url.username || url.password || !PUSH_HOST_RE.test(url.hostname)) return null;
  const p256dh = s.keys?.p256dh;
  const auth = s.keys?.auth;
  if (typeof p256dh !== "string" || !B64URL_RE.test(p256dh) || p256dh.length !== 87) return null;
  if (typeof auth !== "string" || !B64URL_RE.test(auth) || auth.length !== 22) return null;
  return { endpoint: url.href, p256dh, auth };
}

export async function savePushSubscription(db: Db, devoteeId: string, input: unknown, now: Date): Promise<void> {
  const sub = validPushSubscription(input);
  if (!sub) throw new InputError("subscription", "invalid");
  await db.transaction(async (tx) => {
    // An endpoint belongs to one browser; re-subscribing moves it to whoever is signed in now.
    await tx
      .insert(pushSubscriptions)
      .values({ devoteeId, ...sub, createdAt: now })
      .onConflictDoUpdate({ target: pushSubscriptions.endpoint, set: { devoteeId, p256dh: sub.p256dh, auth: sub.auth, failures: 0, createdAt: now } });
    const all = await tx.select({ id: pushSubscriptions.id }).from(pushSubscriptions).where(eq(pushSubscriptions.devoteeId, devoteeId)).orderBy(sql`${pushSubscriptions.createdAt} desc`);
    for (const old of all.slice(MAX_SUBSCRIPTIONS)) await tx.delete(pushSubscriptions).where(eq(pushSubscriptions.id, old.id));
  });
}

export async function removePushSubscriptions(db: Db, devoteeId: string, endpoint?: string): Promise<void> {
  await db.delete(pushSubscriptions).where(endpoint ? and(eq(pushSubscriptions.devoteeId, devoteeId), eq(pushSubscriptions.endpoint, endpoint)) : eq(pushSubscriptions.devoteeId, devoteeId));
}

export async function pushDeviceCount(db: Db, devoteeId: string): Promise<number> {
  const [r] = await db.select({ n: sql<number>`count(*)` }).from(pushSubscriptions).where(eq(pushSubscriptions.devoteeId, devoteeId));
  return Number(r.n);
}

export type PushSender = { send(sub: { endpoint: string; p256dh: string; auth: string }, payload: string): Promise<"ok" | "gone"> };
export type ReminderEmail = { send(msg: { to: string; subject: string; text: string; idempotencyKey: string }): Promise<void> };
export type AartiLabel = Record<string, { hi: string; en: string }>;

export function reminderMessage(aartiId: string, time: string, labels: AartiLabel, templeName: string, link: string) {
  const label = labels[aartiId] ?? { hi: "आरती", en: "Aarti" };
  const [h, m] = time.split(":").map(Number);
  const clock = `${((h + 11) % 12) + 1}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
  return {
    title: `${label.hi} ${LEAD_MINUTES} मिनट में · ${label.en} in ${LEAD_MINUTES} min`,
    body: `${clock} · ${templeName}`,
    url: link,
    emailSubject: `${label.hi} ${clock} · ${label.en} at ${clock}`,
    emailText: `जय श्री राम। ${label.hi} आज ${clock} पर है (${templeName})।\nJai Shri Ram. ${label.en} is at ${clock} today (${templeName}).\n\n${link}\n\nरिमाइंडर बंद करें · Turn reminders off: ${link.replace(/\/(live|darshan)$/, "")}/khata/yaad`,
  };
}

/** The job handler. Channels without keys are null: that channel is skipped, never faked. */
export function reminderJobs(db: Db, channels: { push: PushSender | null; email: ReminderEmail | null }, site: { url: string; templeName: string; labels: AartiLabel; link: string }) {
  return {
    [REMINDER_JOB]: async (payload: Record<string, unknown>, now: Date = new Date()) => {
      const devoteeId = String(payload.devoteeId ?? "");
      const aartiId = String(payload.aartiId ?? "");
      const time = String(payload.time ?? "");
      const date = String(payload.date ?? "");
      if (!/^\d{2}:\d{2}$/.test(time) || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return;
      // Late (queue backlog, outage): a reminder after the aarti has begun is noise. Drop it.
      if (now.getTime() >= new Date(`${date}T${time}:00+05:30`).getTime()) return;
      const [d] = await db.select({ email: devotees.email, deletedAt: devotees.deletedAt }).from(devotees).where(eq(devotees.id, devoteeId)).limit(1);
      if (!d || d.deletedAt) return;
      // Still chosen? (The devotee may have changed their mind since the job was queued.)
      if (!(await getReminderAartis(db, devoteeId)).includes(aartiId)) return;
      const msg = reminderMessage(aartiId, time, site.labels, site.templeName, site.link);
      if (channels.email && d.email && (await hasConsent(db, devoteeId, "aarti_email"))) {
        await channels.email.send({ to: d.email, subject: msg.emailSubject, text: msg.emailText, idempotencyKey: `aarti-${devoteeId}-${date}-${aartiId}` });
      }
      if (channels.push && (await hasConsent(db, devoteeId, "aarti_push"))) {
        const subs = await db.select().from(pushSubscriptions).where(eq(pushSubscriptions.devoteeId, devoteeId));
        const payloadJson = JSON.stringify({ title: msg.title, body: msg.body, url: msg.url, tag: `aarti-${date}-${aartiId}` });
        for (const s of subs) {
          try {
            const r = await channels.push.send(s, payloadJson);
            if (r === "gone") await db.delete(pushSubscriptions).where(eq(pushSubscriptions.id, s.id));
            else await db.update(pushSubscriptions).set({ failures: 0, lastOkAt: new Date() }).where(eq(pushSubscriptions.id, s.id));
          } catch {
            // A push retry could show the same notice twice: count the failure, don't retry the job.
            await db.update(pushSubscriptions).set({ failures: sql`${pushSubscriptions.failures} + 1` }).where(eq(pushSubscriptions.id, s.id));
          }
        }
      }
    },
  };
}

/** Retention (Plan H6): subscriptions that failed 5 times in a row, or are unused for 180 days. */
export async function purgePushSubscriptions(db: Db, now: Date): Promise<number> {
  const stale = new Date(now.getTime() - 180 * 86_400_000).toISOString();
  const r = await db
    .delete(pushSubscriptions)
    .where(sql`${pushSubscriptions.failures} >= 5 or coalesce(${pushSubscriptions.lastOkAt}, ${pushSubscriptions.createdAt}) < ${stale}::timestamptz`)
    .returning({ id: pushSubscriptions.id });
  return r.length;
}
