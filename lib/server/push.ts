import "server-only";
import { sendNotification, WebPushError } from "web-push";
import { readVapid } from "@/lib/site";
import { validPushSubscription, type PushSender } from "@/server/reminders/reminders";

/**
 * Web push (owner decision 2026-12-20: the web-push package). Null without valid VAPID keys
 * (fail closed). Each send re-checks the endpoint against the push-service allow-list, never
 * uses a proxy or agent from env, and times out. 404/410 = the browser unsubscribed: "gone".
 */
export function pushSender(): PushSender | null {
  const vapid = readVapid(process.env);
  if (!vapid) return null;
  return {
    async send(sub, payload) {
      const ok = validPushSubscription({ endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } });
      if (!ok) return "gone";
      try {
        await sendNotification({ endpoint: ok.endpoint, keys: { p256dh: ok.p256dh, auth: ok.auth } }, payload, { vapidDetails: vapid, TTL: 15 * 60, urgency: "high", timeout: 10_000 });
        return "ok";
      } catch (e) {
        if (e instanceof WebPushError && (e.statusCode === 404 || e.statusCode === 410)) return "gone";
        // Never the response body (it can echo the endpoint); just the status.
        throw new Error(`push service ${e instanceof WebPushError ? e.statusCode : "error"}`);
      }
    },
  };
}

/** The public key the browser needs to subscribe (public by design; passed as a prop, not NEXT_PUBLIC_). */
export function vapidPublicKey(): string | null {
  return readVapid(process.env)?.publicKey ?? null;
}
