/**
 * Message providers over plain HTTPS (owner decision 2026-12-20: no SDKs). Each has a timeout,
 * sends only what the message needs, and fails with a status code and never the response body,
 * which could echo personal data into job errors. Built from env in lib/server/notify.ts;
 * missing keys = no sender (fail closed).
 */
import type { MessageEvent } from "./booking.ts";
import type { EmailSender, WhatsAppSender } from "./booking.ts";

export function resendSender(cfg: { apiKey: string; from: string }, fetchImpl: typeof fetch = fetch): EmailSender {
  return {
    async send(msg) {
      const res = await fetchImpl("https://api.resend.com/emails", {
        method: "POST",
        headers: { Authorization: `Bearer ${cfg.apiKey}`, "Content-Type": "application/json", "Idempotency-Key": msg.idempotencyKey },
        body: JSON.stringify({ from: cfg.from, to: [msg.to], subject: msg.subject, text: msg.text }),
        signal: AbortSignal.timeout(15_000),
      });
      if (!res.ok) throw new Error(`email provider ${res.status}`);
    },
  };
}

/** AiSensy campaign API: one approved WhatsApp template (campaign) per booking event. */
export function aisensySender(cfg: { apiKey: string; campaigns: Partial<Record<MessageEvent, string>> }, fetchImpl: typeof fetch = fetch): WhatsAppSender {
  return {
    async send(msg) {
      const campaignName = cfg.campaigns[msg.event];
      if (!campaignName) return; // no approved template for this event: email only
      const res = await fetchImpl("https://backend.aisensy.com/campaign/t1/api/v2", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ apiKey: cfg.apiKey, campaignName, destination: msg.to.replace(/^\+/, ""), userName: msg.userName.slice(0, 60), templateParams: msg.params }),
        signal: AbortSignal.timeout(15_000),
      });
      if (!res.ok) throw new Error(`whatsapp provider ${res.status}`);
    },
  };
}
