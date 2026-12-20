import "server-only";
import type { OtpSender } from "@/server/devotee/otp";

/**
 * OTP SMS (Plan D1; owner decision: MSG91). The code is generated and verified by us
 * (server/devotee/otp.ts); MSG91 only delivers it through the DLT-approved template, whose
 * variable must be named `otp`.
 *
 * ⚠ The request format below follows MSG91's v5 Flow API as commonly documented; it could not
 * be confirmed against the live docs while building (known-gaps). The owner's test send
 * (owner-todo) confirms it before launch.
 *
 * Development without keys: the code is printed to the dev server's terminal only. Production
 * never does that: without MSG91 keys sign-in is not configured and checkout stays a 404.
 */
export function smsSender(): OtpSender | null {
  const authKey = process.env.MSG91_AUTH_KEY?.trim();
  const templateId = process.env.MSG91_OTP_TEMPLATE_ID?.trim();
  if (authKey && templateId) return msg91(authKey, templateId);
  if (process.env.NODE_ENV !== "production") return devConsole;
  return null;
}

function msg91(authKey: string, templateId: string): OtpSender {
  return {
    async send(phone, code) {
      const res = await fetch("https://control.msg91.com/api/v5/flow", {
        method: "POST",
        headers: { authkey: authKey, "content-type": "application/json", accept: "application/json" },
        body: JSON.stringify({ template_id: templateId, short_url: "0", recipients: [{ mobiles: phone.replace(/^\+/, ""), otp: code }] }),
        signal: AbortSignal.timeout(10_000),
        cache: "no-store",
      });
      const body = (await res.json().catch(() => null)) as { type?: string } | null;
      // Never include the response text or the number in the error: it may echo the code.
      if (!res.ok || body?.type !== "success") throw new Error(`sms provider refused (${res.status})`);
    },
  };
}

const devConsole: OtpSender = {
  async send(phone, code) {
    console.info(`[dev only] OTP for ${phone.slice(0, 5)}…${phone.slice(-2)}: ${code}`);
  },
};
