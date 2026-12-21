"use client";

import { LockIcon } from "@hugeicons/core-free-icons";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { startCheckoutAction } from "@/app/tokri/actions";
import { useQuote } from "@/components/commerce/basket-view";
import { otpError, PhoneSignIn } from "@/components/commerce/phone-sign-in";
import { Icon } from "@/components/icon";
import { Button, buttonVariants } from "@/components/ui/button";
import { checkoutText as t, errorText, fill } from "@/content/commerce/text";
import { useBasket } from "@/lib/basket";
import type { Locale } from "@/lib/i18n";
import { formatPaise } from "@/lib/money";
import { cn } from "@/lib/utils";

const input = "h-12 w-full rounded-xl border border-rd-line bg-white px-3.5 text-[16px] text-rd-ink focus:outline-2 focus:outline-sindoor";
const GATEWAY_SCRIPT = "https://checkout.razorpay.com/v1/checkout.js";

type RazorpayCtor = new (options: Record<string, unknown>) => { open(): void; on(event: string, fn: () => void): void };

/** Loads the gateway script only now, on this page, after the devotee pressed Pay (no third party before). */
function loadGateway(): Promise<RazorpayCtor> {
  const w = window as unknown as { Razorpay?: RazorpayCtor };
  if (w.Razorpay) return Promise.resolve(w.Razorpay);
  return new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = GATEWAY_SCRIPT;
    s.async = true;
    s.onload = () => (w.Razorpay ? resolve(w.Razorpay) : reject(new Error("gateway")));
    s.onerror = () => reject(new Error("gateway"));
    document.head.appendChild(s);
  });
}

/**
 * Checkout (DESIGN §4.5): one page, progressive. 1 mobile → OTP; 2 email (optional); 3 address
 * only if a line needs one; 4 the processing notice + an UNTICKED optional WhatsApp box; 5 pay.
 * The server re-prices and holds capacity; the browser's success callback only navigates to the
 * status page, which waits for the signed webhook.
 */
export function CheckoutFlow({ locale, signedIn, termsHref, privacyHref, basketHref, safalBase }: { locale: Locale; signedIn: string | null; termsHref: string; privacyHref: string; basketHref: string; safalBase: string }) {
  const router = useRouter();
  const lines = useBasket();
  const quote = useQuote(lines);
  const [pending, start] = useTransition();
  const [masked, setMasked] = useState<string | null>(signedIn);
  const [email, setEmail] = useState("");
  const [address, setAddress] = useState({ name: "", line1: "", line2: "", city: "", state: "", pincode: "" });
  const [whatsapp, setWhatsapp] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  // One key per visit: a double click or a retry after a network error reuses the same checkout.
  const [idempotencyKey] = useState(() => crypto.randomUUID().replace(/-/g, ""));

  const pay = () => {
    if (!quote?.ok) return;
    setError(null);
    setNote(null);
    start(async () => {
      const r = await startCheckoutAction({
        lines,
        email,
        address: quote.needsAddress ? address : null,
        whatsappUpdates: whatsapp,
        idempotencyKey,
      });
      if (!r.ok) {
        const title = r.position !== undefined && quote.ok ? (locale === "hi" ? quote.lines[r.position]?.titleHi : quote.lines[r.position]?.titleEn) : undefined;
        setError(otpError(r, locale, title));
        if (r.error === "signin") setMasked(null);
        return;
      }
      setNote(t.opening[locale]);
      try {
        const Razorpay = await loadGateway();
        const rzp = new Razorpay({
          key: r.keyId,
          order_id: r.orderId,
          amount: r.amountPaise,
          currency: "INR",
          name: document.title.split(" · ").pop(),
          prefill: { contact: r.phone, email: r.email ?? undefined },
          // UPI first (PRD BASKET-02).
          config: { display: { preferences: { show_default_blocks: true }, sequence: ["block.upi"], blocks: { upi: { name: "UPI", instruments: [{ method: "upi" }] } } } },
          handler: () => router.push(`${safalBase}/${r.checkoutId}`),
          modal: { ondismiss: () => setNote(t.closed[locale]) },
        });
        rzp.on("payment.failed", () => setNote(t.closed[locale]));
        rzp.open();
      } catch {
        setNote(null);
        setError(errorText.generic[locale]);
      }
    });
  };

  if (lines.length === 0) {
    return (
      <div className="rd-card grid justify-items-start gap-3 p-6">
        <p>{t.emptyBasket[locale]}</p>
        <Link href={basketHref} className={buttonVariants({ variant: "outline" })}>
          {t.backToBasket[locale]}
        </Link>
      </div>
    );
  }

  return (
    <div className="grid gap-5">
      {/* 1. Mobile + OTP */}
      <section className="rd-card grid gap-3 p-5" aria-labelledby="co-phone">
        <h2 id="co-phone" className="font-head text-[20px] font-bold text-maroon">
          1 · {t.phoneLabel[locale]}
        </h2>
        <PhoneSignIn locale={locale} signedIn={masked} termsHref={termsHref} privacyHref={privacyHref} onChange={setMasked} />
      </section>

      {masked ? (
        <>
          {/* 2. Email */}
          <section className="rd-card grid gap-3 p-5">
            <label className="grid gap-1.5">
              <span className="font-head text-[18px] font-bold text-maroon">2 · {t.emailLabel[locale]}</span>
              <input value={email} onChange={(e) => setEmail(e.target.value)} type="email" autoComplete="email" maxLength={254} className={cn(input, "max-w-96")} />
            </label>
          </section>

          {/* 3. Address, only when needed */}
          {quote?.ok && quote.needsAddress ? (
            <section className="rd-card grid gap-3 p-5" aria-labelledby="co-addr">
              <h2 id="co-addr" className="font-head text-[18px] font-bold text-maroon">
                3 · {t.addressTitle[locale]}
              </h2>
              <p className="text-[14px] text-rd-ink-2">{t.addressWhy[locale]}</p>
              <div className="grid gap-3 sm:grid-cols-2">
                {(["name", "line1", "line2", "city", "state", "pincode"] as const).map((f) => (
                  <label key={f} className={cn("grid gap-1.5", (f === "line1" || f === "line2") && "sm:col-span-2")}>
                    <span className="text-[14.5px] font-semibold">{t.addr[f][locale]}</span>
                    <input
                      value={address[f]}
                      onChange={(e) => setAddress({ ...address, [f]: e.target.value })}
                      required={f !== "line2"}
                      maxLength={f === "pincode" ? 6 : 120}
                      inputMode={f === "pincode" ? "numeric" : undefined}
                      autoComplete={{ name: "name", line1: "address-line1", line2: "address-line2", city: "address-level2", state: "address-level1", pincode: "postal-code" }[f]}
                      className={input}
                    />
                  </label>
                ))}
              </div>
            </section>
          ) : null}

          {/* 4. Notice + optional consent, 5. Pay */}
          <section className="rd-card grid gap-4 p-5" aria-labelledby="co-pay">
            <h2 id="co-pay" className="font-head text-[18px] font-bold text-maroon">
              {t.noticeTitle[locale]}
            </h2>
            <p className="text-[14.5px] leading-[1.6] text-rd-ink-2">
              {t.notice[locale]}{" "}
              <Link href={privacyHref} className="font-semibold text-sindoor-dark underline">
                {t.privacy[locale]}
              </Link>
            </p>
            <label className="flex items-start gap-3 text-[15px]">
              <input type="checkbox" checked={whatsapp} onChange={(e) => setWhatsapp(e.target.checked)} className="mt-1 size-5 shrink-0 accent-sindoor" />
              <span>{t.whatsappOptIn[locale]}</span>
            </label>
            <Button size="lg" onClick={pay} disabled={pending || !quote?.ok} className="w-full">
              <Icon icon={LockIcon} size={18} />
              {quote?.ok ? fill(t.payAmount[locale], { amount: formatPaise(quote.totalPaise, locale) }) : t.pay[locale]}
            </Button>
            <p className="text-center text-[13.5px] text-rd-muted">{t.secure[locale]}</p>
          </section>
        </>
      ) : null}

      <div aria-live="polite" className="grid gap-2">
        {error ? (
          <p role="alert" className="rounded-xl bg-peach px-3.5 py-2.5 text-sindoor-dark">
            {error}
          </p>
        ) : null}
        {note ? <p className="rounded-xl bg-cream-2 px-3.5 py-2.5 text-rd-ink">{note}</p> : null}
        {note === t.closed[locale] ? <p className="text-[13.5px] text-rd-muted">{t.debited[locale]}</p> : null}
      </div>
    </div>
  );
}
