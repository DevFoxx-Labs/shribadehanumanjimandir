import "server-only";
import { brand } from "@/lib/site";
import type { Channels } from "@/server/notify/booking";
import { aisensySender, resendSender } from "@/server/notify/providers";

/**
 * Message channels from env (owner decision 2026-12-20: Resend email, AiSensy WhatsApp). Fail
 * closed: a channel without its keys is null and nothing is sent on it. Never NEXT_PUBLIC_.
 */
export function messageChannels(): Channels {
  const resendKey = process.env.RESEND_API_KEY?.trim();
  const from = process.env.RESEND_FROM?.trim();
  const aisensyKey = process.env.AISENSY_API_KEY?.trim();
  const campaign = (name: string) => process.env[name]?.trim() || undefined;
  return {
    email: resendKey && from && /^re_[A-Za-z0-9_]{8,}$/.test(resendKey) ? resendSender({ apiKey: resendKey, from }) : null,
    whatsapp: aisensyKey
      ? aisensySender({
          apiKey: aisensyKey,
          campaigns: {
            confirmed: campaign("AISENSY_CAMPAIGN_CONFIRMED"),
            rescheduled: campaign("AISENSY_CAMPAIGN_RESCHEDULED"),
            cancelled: campaign("AISENSY_CAMPAIGN_CANCELLED"),
            refunded: campaign("AISENSY_CAMPAIGN_REFUNDED"),
            proof_ready: campaign("AISENSY_CAMPAIGN_PROOF"),
            receipt: campaign("AISENSY_CAMPAIGN_RECEIPT"),
            prasad_placed: campaign("AISENSY_CAMPAIGN_PRASAD_PLACED"),
            prasad_dispatched: campaign("AISENSY_CAMPAIGN_PRASAD_DISPATCHED"),
            prasad_delivered: campaign("AISENSY_CAMPAIGN_PRASAD_DELIVERED"),
            prasad_ready: campaign("AISENSY_CAMPAIGN_PRASAD_READY"),
            prasad_cancelled: campaign("AISENSY_CAMPAIGN_PRASAD_CANCELLED"),
            prasad_refunded: campaign("AISENSY_CAMPAIGN_PRASAD_REFUNDED"),
            event_confirmed: campaign("AISENSY_CAMPAIGN_EVENT_CONFIRMED"),
            event_waitlisted: campaign("AISENSY_CAMPAIGN_EVENT_WAITLISTED"),
            event_promoted: campaign("AISENSY_CAMPAIGN_EVENT_PROMOTED"),
            event_cancelled: campaign("AISENSY_CAMPAIGN_EVENT_CANCELLED"),
            tenbe_ready: campaign("AISENSY_CAMPAIGN_TENBE_READY"),
          },
        })
      : null,
  };
}

export function messageSite(): { url: string; templeName: string } {
  return { url: brand.url, templeName: brand.name.hi };
}
