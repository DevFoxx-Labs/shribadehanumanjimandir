/**
 * The few parts of web-push 4.0 (no bundled types) that lib/server/push.ts uses. Kept local
 * instead of adding @types/web-push (owner rule: no packages without a reason).
 */
declare module "web-push" {
  export type PushSubscription = { endpoint: string; keys: { p256dh: string; auth: string } };
  export type SendOptions = {
    vapidDetails: { subject: string; publicKey: string; privateKey: string };
    TTL?: number;
    urgency?: "very-low" | "low" | "normal" | "high";
    topic?: string;
    timeout?: number;
  };
  export class WebPushError extends Error {
    statusCode: number;
  }
  export function sendNotification(subscription: PushSubscription, payload: string, options: SendOptions): Promise<{ statusCode: number }>;
}
