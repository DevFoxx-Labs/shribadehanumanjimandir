/**
 * Messages about an event sign-up (Plan I batch 2): confirmed, on the waitlist, moved up from the
 * waitlist (owner decision: automatic, with a message), event cancelled. Email to the account's
 * email if it has one; WhatsApp to the account's verified mobile when an approved template is set.
 * They carry the event's title and time and the name the devotee gave; nothing else.
 */
import { eq } from "drizzle-orm";
import type { JobHandlers } from "../commerce/jobs.ts";
import type { Db } from "../db/client.ts";
import { devotees, eventRegistrations, events } from "../db/schema.ts";
import { EVENT_JOB, type EventMessage } from "../events/events.ts";
import type { Channels, MessageEvent } from "./booking.ts";

const templates: Record<EventMessage, MessageEvent> = { confirmed: "event_confirmed", waitlisted: "event_waitlisted", promoted: "event_promoted", event_cancelled: "event_cancelled" };

const messages: Record<EventMessage, { subject: string; hi: string; en: string }> = {
  confirmed: { subject: "पंजीकरण पक्का · Sign-up confirmed", hi: "आपका पंजीकरण पक्का है", en: "Your place is confirmed" },
  waitlisted: { subject: "प्रतीक्षा सूची में · On the waitlist", hi: "अभी स्थान भरे हैं; आप प्रतीक्षा सूची में हैं। स्थान खाली होते ही आपको अपने-आप पक्का कर संदेश भेजा जाएगा", en: "All places are taken; you are on the waitlist. If a place frees up you will be confirmed automatically and told" },
  promoted: { subject: "स्थान मिला · You have a place", hi: "प्रतीक्षा सूची से आपका स्थान पक्का हो गया है", en: "A place freed up and yours is now confirmed" },
  event_cancelled: { subject: "आयोजन रद्द · Event cancelled", hi: "यह आयोजन मंदिर ने रद्द कर दिया है", en: "The temple has cancelled this event" },
};

const when = (d: Date, locale: "hi" | "en") =>
  new Intl.DateTimeFormat(locale === "hi" ? "hi-IN" : "en-IN", { day: "numeric", month: "long", year: "numeric", hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" }).format(d);

export function eventMessage(message: EventMessage, e: { titleHi: string; titleEn: string; startsAt: Date; name: string; reason: string | null }, link: string, templeName: string) {
  const m = messages[message];
  const reason = message === "event_cancelled" && e.reason ? `\nकारण · Reason: ${e.reason}` : "";
  const text = `जय श्री राम, ${e.name} जी। ${m.hi}: ${e.titleHi}, ${when(e.startsAt, "hi")}।\n${m.en}: ${e.titleEn}, ${when(e.startsAt, "en")}.${reason}\n\nआपके पंजीकरण · Your sign-ups: ${link}\n\n${templeName}`;
  return { subject: `${m.subject} · ${e.titleEn}`.slice(0, 150), text, params: [e.name, e.titleHi, when(e.startsAt, "hi"), link] };
}

export function eventJobs(db: Db, channels: Channels, site: { url: string; templeName: string }): JobHandlers {
  return {
    [EVENT_JOB]: async (payload) => {
      const registrationId = String(payload.registrationId ?? "");
      const message = String(payload.message ?? "") as EventMessage;
      if (!(message in messages)) throw new Error("unknown event message");
      const [row] = await db
        .select({ name: eventRegistrations.name, titleHi: events.titleHi, titleEn: events.titleEn, startsAt: events.startsAt, reason: events.cancelReason, phone: devotees.phone, email: devotees.email })
        .from(eventRegistrations)
        .innerJoin(events, eq(events.id, eventRegistrations.eventId))
        .innerJoin(devotees, eq(devotees.id, eventRegistrations.devoteeId))
        .where(eq(eventRegistrations.id, registrationId))
        .limit(1);
      if (!row || !row.phone) return; // erased or purged: nothing to send to
      if (!channels.email && !channels.whatsapp) throw new Error("messaging not configured");
      const msg = eventMessage(message, row, `${site.url}/khata/karyakram`, site.templeName);
      if (row.email && channels.email) await channels.email.send({ to: row.email, subject: msg.subject, text: msg.text, idempotencyKey: `event-${registrationId}-${message}` });
      if (channels.whatsapp) await channels.whatsapp.send({ to: row.phone, event: templates[message], params: msg.params, userName: row.name });
    },
  };
}
