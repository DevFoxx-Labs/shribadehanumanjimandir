/**
 * Prasad order messages (Plan G3, PRD PRASAD-12, NOTIFY transactional): to the buyer's verified
 * phone (WhatsApp template per event) and checkout email. Service messages for the order the
 * devotee just paid for, not marketing. They carry the order code, item, courier + tracking
 * number and links only: never an address, a gift recipient's name or phone, or a gift message.
 */
import { eq } from "drizzle-orm";
import type { JobHandlers } from "../commerce/jobs.ts";
import type { Db } from "../db/client.ts";
import { prasadInvoices, prasadOrders } from "../db/schema.ts";
import { INVOICE_LINK_MS } from "../prasad/rules.ts";
import { invoiceToken, PRASAD_NOTIFY_JOB, prasadRecipient, type PrasadEvent } from "../prasad/orders.ts";
import type { Channels } from "./booking.ts";

const subjects: Record<PrasadEvent, string> = {
  placed: "प्रसाद का ऑर्डर मिला · Prasad order received",
  dispatched: "प्रसाद भेज दिया गया · Prasad dispatched",
  delivered: "प्रसाद पहुँच गया · Prasad delivered",
  ready: "प्रसाद काउंटर पर तैयार · Prasad ready for pickup",
  cancelled: "प्रसाद ऑर्डर रद्द · Prasad order cancelled",
  refunded: "धनवापसी भेजी गई · Refund sent",
};

export type OrderFacts = { code: string; titleHi: string; titleEn: string; qty: number; courier: string | null; tracking: string | null; etaDays: number | null };

export function prasadMessage(event: PrasadEvent, orders: readonly OrderFacts[], links: { account: string; invoice: string | null }, templeName: string) {
  const itemsHi = orders.map((o) => `${o.titleHi} × ${o.qty}`).join(", ");
  const itemsEn = orders.map((o) => `${o.titleEn} × ${o.qty}`).join(", ");
  const o = orders[0];
  const lines: Record<PrasadEvent, [string, string]> = {
    placed: [`जय श्री राम। आपका प्रसाद का ऑर्डर मिल गया: ${itemsHi}।`, `Jai Shri Ram. We have your prasad order: ${itemsEn}.`],
    dispatched: [`आपका प्रसाद (${itemsHi}) भेज दिया गया है। कूरियर: ${o.courier ?? ""}, ट्रैकिंग सं.: ${o.tracking ?? ""}।`, `Your prasad (${itemsEn}) is on its way. Courier: ${o.courier ?? ""}, tracking no.: ${o.tracking ?? ""}.`],
    delivered: [`आपका प्रसाद (${itemsHi}) पहुँच गया है। ख़राब या गलत वस्तु हो तो 48 घंटे में फ़ोटो सहित बताएँ।`, `Your prasad (${itemsEn}) has been delivered. If an item is damaged or wrong, tell us with a photo within 48 hours.`],
    ready: [`आपका प्रसाद (${itemsHi}) मंदिर के प्रसाद काउंटर पर तैयार है। अपने खाते से QR दिखाएँ।`, `Your prasad (${itemsEn}) is ready at the temple prasad counter. Show the QR from your account.`],
    cancelled: [`आपका प्रसाद ऑर्डर (${itemsHi}) रद्द कर दिया गया है। पूरी राशि उसी भुगतान माध्यम में लौटाई जाएगी।`, `Your prasad order (${itemsEn}) has been cancelled. The full amount goes back to the original payment method.`],
    refunded: [`आपके प्रसाद ऑर्डर (${itemsHi}) की धनवापसी भेज दी गई है। बैंक में दिखने में कुछ कार्य-दिवस लग सकते हैं।`, `The refund for your prasad order (${itemsEn}) has been sent. Banks can take a few working days to show it.`],
  };
  const [hi, en] = lines[event];
  const codes = orders.map((x) => x.code).join(", ");
  const invoice = event === "placed" && links.invoice ? `\nबिल · Invoice (30 दिन · 30 days): ${links.invoice}\n` : "";
  const text = `${hi}\n${en}\n${invoice}\nऑर्डर · Order: ${codes}\nआपके ऑर्डर · Your orders: ${links.account}\n\n${templeName}`;
  const params = event === "dispatched" ? [itemsHi, o.courier ?? "", o.tracking ?? "", codes, links.account] : [itemsHi, codes, event === "placed" ? (links.invoice ?? links.account) : links.account];
  return { subject: `${subjects[event]} · ${codes}`, text, params };
}

export function prasadJobs(db: Db, key: Buffer, channels: Channels, site: { url: string; templeName: string }): JobHandlers {
  return {
    [PRASAD_NOTIFY_JOB]: async (payload, now) => {
      const event = String(payload.event ?? "") as PrasadEvent;
      if (!(event in subjects)) throw new Error("unknown event");
      const target = { orderId: typeof payload.orderId === "string" ? payload.orderId : undefined, checkoutId: typeof payload.checkoutId === "string" ? payload.checkoutId : undefined };
      const r = await prasadRecipient(db, target);
      if (!r) throw new Error("order missing");
      if (!channels.email && !channels.whatsapp) throw new Error("messaging not configured");
      const rows = target.orderId ? await db.select().from(prasadOrders).where(eq(prasadOrders.id, target.orderId)) : await db.select().from(prasadOrders).where(eq(prasadOrders.checkoutId, r.checkoutId));
      if (!rows.length) throw new Error("order missing");
      let invoice: string | null = null;
      if (event === "placed") {
        const [inv] = await db.select({ id: prasadInvoices.id }).from(prasadInvoices).where(eq(prasadInvoices.checkoutId, r.checkoutId)).limit(1);
        if (inv) invoice = `${site.url}/prasad/bill/${invoiceToken(key, inv.id, new Date(now.getTime() + INVOICE_LINK_MS))}`;
      }
      const msg = prasadMessage(event, rows, { account: `${site.url}/khata/prasad`, invoice }, site.templeName);
      const subject = target.orderId ?? r.checkoutId;
      if (r.email && channels.email) await channels.email.send({ to: r.email, subject: msg.subject, text: msg.text, idempotencyKey: `prasad-${subject}-${event}` });
      if (channels.whatsapp && r.phone) await channels.whatsapp.send({ to: r.phone, event: `prasad_${event}`, params: msg.params, userName: rows[0].code });
    },
  };
}
