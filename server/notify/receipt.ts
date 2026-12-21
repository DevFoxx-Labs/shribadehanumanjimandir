/**
 * Donation receipt delivery (Plan F3, PRD DAAN-12): a signed link to the receipt PDF, sent by
 * email (if the donor gave one at checkout) and WhatsApp to the donor's verified phone. A
 * service message for the donation the donor just made, not marketing. The message carries
 * the receipt number, amount and purpose only: no PAN, address or dedication.
 */
import type { JobHandlers } from "../commerce/jobs.ts";
import type { Db } from "../db/client.ts";
import { RECEIPT_JOB, RECEIPT_LINK_MS, receiptRecipient, receiptToken } from "../daan/donations.ts";
import { formatPaise } from "../../lib/money.ts";
import type { Channels } from "./booking.ts";

export function receiptMessage(d: { receiptNo: string; amountPaise: number; purposeHi: string; purposeEn: string; name: string | null }, link: string, account: string, templeName: string) {
  const amountHi = formatPaise(d.amountPaise, "hi");
  const amountEn = formatPaise(d.amountPaise, "en");
  const hello = d.name ? [`जय श्री राम, ${d.name} जी।`, `Jai Shri Ram, ${d.name} ji.`] : ["जय श्री राम।", "Jai Shri Ram."];
  const text = [
    `${hello[0]} आपका ${amountHi} का दान (${d.purposeHi}) प्राप्त हुआ। रसीद यहाँ है (30 दिन तक मान्य):`,
    `${hello[1]} We have received your donation of ${amountEn} (${d.purposeEn}). Your receipt (link valid for 30 days):`,
    link,
    "",
    `रसीद सं. · Receipt no.: ${d.receiptNo}`,
    `आपकी सभी रसीदें · All your receipts: ${account}`,
    "",
    templeName,
  ].join("\n");
  return { subject: `दान रसीद · Donation receipt · ${d.receiptNo}`, text, params: [d.name ?? "भक्त", amountHi, d.purposeHi, d.receiptNo, link] };
}

export function receiptJobs(db: Db, key: Buffer, channels: Channels, site: { url: string; templeName: string }): JobHandlers {
  return {
    [RECEIPT_JOB]: async (payload, now) => {
      const donationId = String(payload.donationId ?? "");
      const r = await receiptRecipient(db, donationId);
      if (!r) throw new Error("receipt missing");
      if (!channels.email && !channels.whatsapp) throw new Error("messaging not configured");
      const link = `${site.url}/daan/rasid/${receiptToken(key, donationId, new Date(now.getTime() + RECEIPT_LINK_MS))}`;
      const msg = receiptMessage({ receiptNo: r.d.receiptNo, amountPaise: r.d.amountPaise, purposeHi: r.d.purposeHi, purposeEn: r.d.purposeEn, name: r.d.donorName }, link, `${site.url}/khata/daan`, site.templeName);
      if (r.email && channels.email) await channels.email.send({ to: r.email, subject: msg.subject, text: msg.text, idempotencyKey: `receipt-${donationId}` });
      if (channels.whatsapp && r.phone) await channels.whatsapp.send({ to: r.phone, event: "receipt", params: msg.params, userName: r.d.donorName ?? r.d.receiptNo });
    },
  };
}
