/**
 * "Your Form 10BE is ready" (Plan I batch 3). Email to the account's email, or else to the email
 * given at the checkout of one of that year's 80G gifts; WhatsApp to the verified mobile when an
 * approved template is set. The message carries the financial year and a link to the account,
 * never the PAN, the amount or the certificate itself (the donor downloads it signed in).
 */
import { and, desc, eq } from "drizzle-orm";
import type { JobHandlers } from "../commerce/jobs.ts";
import { TENBE_JOB } from "../daan/tenbe.ts";
import type { Db } from "../db/client.ts";
import { checkouts, devotees, donations, tenbeCertificates } from "../db/schema.ts";
import type { Channels } from "./booking.ts";

export function tenbeMessage(fy: string, name: string, link: string, templeName: string) {
  const text = `जय श्री राम${name ? `, ${name} जी` : ""}। वित्त वर्ष ${fy} के आपके 80G दान का Form 10BE आपके खाते में उपलब्ध है।\nYour Form 10BE for financial year ${fy} is ready in your account.\n\n${link}\n\n${templeName}`;
  return { subject: `Form 10BE ${fy} · ${templeName}`.slice(0, 150), text, params: [name || "भक्त", fy, link] };
}

export function tenbeJobs(db: Db, channels: Channels, site: { url: string; templeName: string }): JobHandlers {
  return {
    [TENBE_JOB]: async (payload) => {
      const certificateId = String(payload.certificateId ?? "");
      const [row] = await db
        .select({ fy: tenbeCertificates.fy, devoteeId: tenbeCertificates.devoteeId, panLast4: tenbeCertificates.panLast4, phone: devotees.phone, email: devotees.email, name: devotees.name })
        .from(tenbeCertificates)
        .innerJoin(devotees, eq(devotees.id, tenbeCertificates.devoteeId))
        .where(eq(tenbeCertificates.id, certificateId))
        .limit(1);
      if (!row || !row.phone) return; // erased: nothing to send to
      if (!channels.email && !channels.whatsapp) throw new Error("messaging not configured");
      let email = row.email;
      if (!email) {
        const [c] = await db
          .select({ email: checkouts.email })
          .from(donations)
          .innerJoin(checkouts, eq(checkouts.id, donations.checkoutId))
          .where(and(eq(donations.devoteeId, row.devoteeId), eq(donations.fy, row.fy), eq(donations.panLast4, row.panLast4)))
          .orderBy(desc(donations.createdAt))
          .limit(1);
        email = c?.email ?? null;
      }
      const msg = tenbeMessage(row.fy, row.name ?? "", `${site.url}/khata/daan`, site.templeName);
      if (email && channels.email) await channels.email.send({ to: email, subject: msg.subject, text: msg.text, idempotencyKey: `tenbe-${certificateId}` });
      if (channels.whatsapp) await channels.whatsapp.send({ to: row.phone, event: "tenbe_ready", params: msg.params, userName: row.name ?? "" });
    },
  };
}
