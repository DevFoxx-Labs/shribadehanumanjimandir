/**
 * Devotee messages about a booking (Plan E1/E4; owner decision 2026-12-20: Resend for email,
 * AiSensy for WhatsApp, plain HTTPS). They are service messages for the booking the devotee
 * made (the WhatsApp number is asked for this in the sankalp form), not marketing.
 *
 * One outbox job per booking event. Email goes first because Resend de-duplicates by our
 * idempotency key, so a retry after a WhatsApp failure doesn't send the email twice. Nothing is
 * sent without keys: with no channel configured the job fails and retries, then shows up as a
 * stuck job for staff. Messages carry no sankalp wish, gotra or family names.
 */
import { eq } from "drizzle-orm";
import type { JobHandlers } from "../commerce/jobs.ts";
import type { Db } from "../db/client.ts";
import { bookings, checkouts, sevaPackages, sevas } from "../db/schema.ts";
import { NOTIFY_JOB, type NotifyEvent } from "../seva/bookings.ts";
import { issueProofLink } from "../seva/proofs.ts";

export interface EmailSender {
  send(msg: { to: string; subject: string; text: string; idempotencyKey: string }): Promise<void>;
}

/** Every message kind that has its own approved WhatsApp template (campaign). */
export type MessageEvent = NotifyEvent | "receipt" | "prasad_placed" | "prasad_dispatched" | "prasad_delivered" | "prasad_ready" | "prasad_cancelled" | "prasad_refunded" | "event_confirmed" | "event_waitlisted" | "event_promoted" | "event_cancelled" | "tenbe_ready";

export interface WhatsAppSender {
  /** `event` picks the approved template (campaign); `params` fill its placeholders in order. */
  send(msg: { to: string; event: MessageEvent; params: string[]; userName: string }): Promise<void>;
}

export type Channels = { email: EmailSender | null; whatsapp: WhatsAppSender | null };

const fmtDate = (day: string, locale: "hi" | "en") =>
  new Intl.DateTimeFormat(locale === "hi" ? "hi-IN" : "en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${day}T00:00:00Z`));

const subjects: Record<NotifyEvent, string> = {
  confirmed: "सेवा बुक हो गई · Seva booked",
  rescheduled: "सेवा की तिथि बदली · Seva date changed",
  cancelled: "सेवा रद्द · Seva cancelled",
  refunded: "धनवापसी भेजी गई · Refund sent",
  proof_ready: "सेवा का प्रमाण · Proof of your seva",
};

export function bookingMessage(event: NotifyEvent, b: { code: string; date: string; name: string; sevaHi: string; sevaEn: string; packageHi: string; packageEn: string }, links: { account: string; proof: string | null }, templeName: string) {
  const hi = `${b.sevaHi} · ${b.packageHi}, ${fmtDate(b.date, "hi")}`;
  const en = `${b.sevaEn} · ${b.packageEn}, ${fmtDate(b.date, "en")}`;
  const lines: Record<NotifyEvent, [string, string]> = {
    confirmed: [`जय श्री राम, ${b.name} जी। आपकी सेवा बुक हो गई: ${hi}।`, `Jai Shri Ram, ${b.name} ji. Your seva is booked: ${en}.`],
    rescheduled: [`आपकी सेवा की नई तिथि: ${hi}।`, `Your seva has moved to: ${en}.`],
    cancelled: [`आपकी सेवा रद्द कर दी गई है: ${hi}। धनवापसी (यदि लागू हो) उसी भुगतान माध्यम में आएगी।`, `Your seva has been cancelled: ${en}. Any refund goes back to the original payment method.`],
    refunded: [`आपकी धनवापसी भेज दी गई है (${hi})। बैंक में दिखने में कुछ कार्य-दिवस लग सकते हैं।`, `Your refund has been sent (${en}). Banks can take a few working days to show it.`],
    proof_ready: [`आपकी सेवा संपन्न हुई: ${hi}। प्रमाण यहाँ देखें (7 दिन तक मान्य):`, `Your seva has been performed: ${en}. See the proof here (valid for 7 days):`],
  };
  const [lh, le] = lines[event];
  const proof = event === "proof_ready" && links.proof ? `\n${links.proof}\n` : "";
  const text = `${lh}\n${le}\n${proof}\nबुकिंग कोड · Booking code: ${b.code}\nआपकी बुकिंग · Your bookings: ${links.account}\n\n${templeName}`;
  return { subject: `${subjects[event]} · ${b.code}`, text, params: [b.name, b.sevaHi, fmtDate(b.date, "hi"), b.code, event === "proof_ready" ? (links.proof ?? links.account) : links.account] };
}

export function notifyJobs(db: Db, key: Buffer, channels: Channels, site: { url: string; templeName: string }): JobHandlers {
  return {
    [NOTIFY_JOB]: async (payload, now) => {
      const bookingId = String(payload.bookingId ?? "");
      const event = String(payload.event ?? "") as NotifyEvent;
      if (!(event in subjects)) throw new Error("unknown event");
      const [row] = await db
        .select({ b: bookings, email: checkouts.email, sevaHi: sevas.titleHi, sevaEn: sevas.titleEn, packageHi: sevaPackages.titleHi, packageEn: sevaPackages.titleEn })
        .from(bookings)
        .innerJoin(checkouts, eq(checkouts.id, bookings.checkoutId))
        .innerJoin(sevas, eq(sevas.id, bookings.sevaId))
        .innerJoin(sevaPackages, eq(sevaPackages.id, bookings.packageId))
        .where(eq(bookings.id, bookingId))
        .limit(1);
      if (!row) throw new Error("booking missing");
      if (row.b.purgedAt) return; // details already erased: nothing to send to
      if (!channels.email && !channels.whatsapp) throw new Error("messaging not configured");

      const name = ((row.b.sankalp ?? {}) as { name?: string }).name ?? "";
      const link = event === "proof_ready" ? await issueProofLink(db, key, null, row.b.id, now) : null;
      const msg = bookingMessage(
        event,
        { code: row.b.code, date: row.b.date, name, sevaHi: row.sevaHi, sevaEn: row.sevaEn, packageHi: row.packageHi, packageEn: row.packageEn },
        { account: `${site.url}/khata/seva`, proof: link ? `${site.url}/seva/praman/${link.token}` : null },
        site.templeName,
      );
      if (row.email && channels.email) await channels.email.send({ to: row.email, subject: msg.subject, text: msg.text, idempotencyKey: `${bookingId}-${event}-${String(payload.key ?? "")}`.slice(0, 200) });
      if (row.b.whatsapp && channels.whatsapp) await channels.whatsapp.send({ to: row.b.whatsapp, event, params: msg.params, userName: name || row.b.code });
    },
  };
}
