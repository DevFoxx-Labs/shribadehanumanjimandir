"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { setWhatsappConsentAction } from "@/app/tokri/actions";
import { Button } from "@/components/ui/button";
import { errorText, sahmatiText as t } from "@/content/commerce/text";
import type { Locale } from "@/lib/i18n";

/** Withdrawal as easy as giving (DPDP; global rule §4): one button, effective at once. */
export function WhatsappConsentToggle({ locale, on }: { locale: Locale; on: boolean }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [message, setMessage] = useState<string | null>(null);
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <p className="text-[16px]">
        {t.whatsapp[locale]}: <strong className={on ? "text-tulsi" : "text-rd-ink-2"}>{on ? t.on[locale] : t.off[locale]}</strong>
        <span className="ml-2 text-[13px] text-rd-muted">({t.optional[locale]})</span>
      </p>
      <Button
        variant="outline"
        disabled={pending}
        onClick={() =>
          start(async () => {
            const r = await setWhatsappConsentAction(!on);
            setMessage(r.ok ? t.saved[locale] : (errorText[r.error]?.[locale] ?? errorText.generic[locale]));
            router.refresh();
          })
        }
      >
        {on ? t.turnOff[locale] : t.turnOn[locale]}
      </Button>
      <p aria-live="polite" className="w-full text-[14px] text-rd-muted">
        {message}
      </p>
    </div>
  );
}
