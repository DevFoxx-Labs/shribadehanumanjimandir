"use client";

import { useActionState } from "react";
import { confirmSetupAction, startSetupAction, type SetupState } from "@/app/admin/actions";
import { ActionForm } from "@/components/admin/action-form";
import { Field, inputClass } from "@/components/admin/ui";

/** 2FA set-up: a QR to scan, the otpauth link (same phone) and the key, then confirm with a first code. */
export function SetupFlow() {
  const [state, start, pending] = useActionState<SetupState>(startSetupAction, null);
  if (!state?.ok) {
    return (
      <form action={start} className="grid gap-3">
        <p className="text-[15.5px] leading-[1.6] text-rd-ink-2">
          हर स्टाफ़ खाते के लिए दो-चरणीय सत्यापन ज़रूरी है। फ़ोन में कोई Authenticator ऐप (जैसे Google Authenticator, Microsoft Authenticator) रखें। · Two-step sign-in is required for every staff account. Keep an authenticator app on your phone.
        </p>
        <button type="submit" disabled={pending} className="min-h-12 rounded-full bg-sindoor px-5 font-semibold text-white disabled:opacity-60">
          सेट-अप शुरू करें · Start set-up
        </button>
        {state?.message ? <p role="alert" className="rounded-xl bg-peach px-3.5 py-2.5 text-sindoor-dark">{state.message}</p> : null}
      </form>
    );
  }
  return (
    <div className="grid gap-5">
      <ol className="grid list-decimal gap-2 pl-5 text-[15.5px] leading-[1.6] text-rd-ink">
        {state.qr ? (
          <li>
            दूसरे फ़ोन के ऐप से यह QR स्कैन करें · Scan this QR with the authenticator app:
            {/* Server-made SVG of our own otpauth URI (qrcode package): no user text inside. */}
            <div role="img" aria-label="2FA QR" className="mt-2 size-[220px] rounded-xl bg-white p-1 ring-1 ring-rd-line" dangerouslySetInnerHTML={{ __html: state.qr }} />
          </li>
        ) : null}
        <li>
          इसी फ़ोन पर:{" "}
          <a href={state.uri} className="font-semibold text-sindoor-dark underline">
            Authenticator ऐप में जोड़ें · Add to authenticator app
          </a>
        </li>
        <li>
          या ऐप में यह कुंजी हाथ से डालें · Or type this key in the app:
          <code className="mt-1 block break-all rounded-xl bg-cream-2 px-3 py-2 font-mono text-[17px] tracking-wider text-rd-ink">{state.secret?.match(/.{1,4}/g)?.join(" ")}</code>
        </li>
        <li>ऐप में दिख रहा 6 अंकों का कोड नीचे लिखें · Enter the 6-digit code the app shows</li>
      </ol>
      <ActionForm action={confirmSetupAction} submit="पुष्टि करें · Confirm">
        <Field label="कोड · Code">
          <input name="code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9 ]{6,7}" maxLength={7} required className={inputClass} />
        </Field>
      </ActionForm>
    </div>
  );
}
