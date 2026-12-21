"use client";

import { Calendar03Icon, Cancel01Icon, QrCode01Icon, Video01Icon } from "@hugeicons/core-free-icons";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { cancelBookingAction, proofLinkAction, rescheduleBookingAction, sevaDaysAction, type SevaFail } from "@/app/seva/actions";
import { Icon } from "@/components/icon";
import { SevaDayPicker } from "@/components/ramdoot/date-picker";
import { Button } from "@/components/ui/button";
import { fill } from "@/content/commerce/text";
import { sevaText as t } from "@/content/commerce/seva-text";
import type { Locale } from "@/lib/i18n";
import { cn } from "@/lib/utils";

export type MyBooking = {
  id: string;
  sevaId: string;
  code: string;
  status: keyof typeof t.status;
  date: string;
  title: string;
  amount: string;
  refund: string;
  refundPercent: number;
  canChange: boolean;
  canReschedule: boolean;
  hasProof: boolean;
  /** Server-made SVG of the counter QR (in-person sevas only). */
  qr: string | null;
};

const failText: Record<SevaFail["error"], { hi: string; en: string }> = {
  throttled: { hi: "बहुत अधिक प्रयास। थोड़ी देर बाद कोशिश करें।", en: "Too many attempts. Please try again later." },
  signin: { hi: "फिर से साइन इन करें।", en: "Please sign in again." },
  unavailable: { hi: "यह अब उपलब्ध नहीं है।", en: "This is no longer available." },
  full: { hi: "वह तिथि भर गई। दूसरी चुनें।", en: "That date is full. Please choose another." },
  cutoff: t.account.selfClosed,
  once: { hi: "तिथि एक बार बदली जा चुकी है। मंदिर कार्यालय से संपर्क करें।", en: "The date has already been changed once. Please contact the temple office." },
  generic: { hi: "कुछ गलत हुआ। फिर से कोशिश करें।", en: "Something went wrong. Please try again." },
};

/** One booking on /khata/seva (Plan E4/E5/E6). Every action is checked again on the server. */
export function MyBookingCard({ locale, booking: b }: { locale: Locale; booking: MyBooking }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [mode, setMode] = useState<"none" | "cancel" | "move" | "qr">("none");
  const [days, setDays] = useState<{ date: string; left: number }[] | null>(null);
  const [day, setDay] = useState<string | null>(null);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const fmt = (d: string) => new Intl.DateTimeFormat(locale === "hi" ? "hi-IN" : "en-IN", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Kolkata" }).format(new Date(`${d}T12:00:00+05:30`));
  const failed = (r: SevaFail) => setMessage({ ok: false, text: failText[r.error][locale] });

  const openProof = () =>
    start(async () => {
      const r = await proofLinkAction(b.id);
      if (r.ok) window.location.assign(r.href);
      else failed(r);
    });
  const cancel = () =>
    start(async () => {
      const r = await cancelBookingAction(b.id);
      if (!r.ok) return failed(r);
      setMode("none");
      setMessage({ ok: true, text: t.account.done[locale] });
      router.refresh();
    });
  const openMove = () => {
    setMode("move");
    setMessage(null);
    start(async () => {
      const r = await sevaDaysAction(b.sevaId);
      if (r.ok) setDays(r.days.filter((d) => d.date !== b.date));
      else failed(r);
    });
  };
  const move = () =>
    day &&
    start(async () => {
      const r = await rescheduleBookingAction(b.id, day);
      if (!r.ok) return failed(r);
      setMode("none");
      setMessage({ ok: true, text: t.account.done[locale] });
      router.refresh();
    });

  return (
    <article className="rd-card p-5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="font-head text-[19px] font-bold text-maroon">{b.title}</h2>
          <p className="text-[15px] text-rd-ink-2">{fmt(b.date)}</p>
          <p className="text-[14px] text-rd-muted">
            {t.account.code[locale]}: <span className="font-semibold tracking-wide text-rd-ink">{b.code}</span> · {b.amount}
          </p>
        </div>
        <span className={cn("rounded-full px-3 py-1 text-[13px] font-semibold", b.status === "cancelled" || b.status === "refunded" ? "bg-cream-2 text-rd-muted" : "bg-[#e9f4ec] text-tulsi")}>{t.status[b.status][locale]}</span>
      </div>

      <div className="mt-4 flex flex-wrap gap-2.5">
        {b.hasProof ? (
          <Button variant="primary" disabled={pending} onClick={openProof}>
            <Icon icon={Video01Icon} size={18} />
            {t.account.proof[locale]}
          </Button>
        ) : null}
        {b.qr ? (
          <Button variant="outline" onClick={() => setMode(mode === "qr" ? "none" : "qr")} aria-expanded={mode === "qr"}>
            <Icon icon={QrCode01Icon} size={18} />
            {t.account.entry[locale]}
          </Button>
        ) : null}
        {b.canReschedule ? (
          <Button variant="outline" disabled={pending} onClick={openMove} aria-expanded={mode === "move"}>
            <Icon icon={Calendar03Icon} size={18} />
            {t.account.reschedule[locale]}
          </Button>
        ) : null}
        {b.canChange ? (
          <Button variant="outline" disabled={pending} onClick={() => setMode("cancel")} aria-expanded={mode === "cancel"}>
            <Icon icon={Cancel01Icon} size={18} />
            {t.account.cancel[locale]}
          </Button>
        ) : null}
      </div>
      {b.hasProof ? <p className="mt-2 text-[13px] text-rd-muted">{t.account.proofNote[locale]}</p> : null}
      {!b.canChange && (b.status === "confirmed" || b.status === "scheduled") ? <p className="mt-2 text-[13.5px] text-rd-muted">{t.account.selfClosed[locale]}</p> : null}

      {mode === "cancel" ? (
        <div role="alertdialog" aria-label={t.account.cancel[locale]} className="mt-4 rounded-[12px] border border-gold/60 bg-peach p-4">
          <p className="text-[15px] text-rd-ink">{fill(t.account.cancelAsk[locale], { p: b.refundPercent, amount: b.refund })}</p>
          <div className="mt-3 flex flex-wrap gap-2.5">
            <Button disabled={pending} onClick={cancel}>
              {t.account.cancelConfirm[locale]}
            </Button>
            <Button variant="outline" onClick={() => setMode("none")}>
              {t.account.keep[locale]}
            </Button>
          </div>
        </div>
      ) : null}

      {mode === "move" ? (
        <div className="mt-4 grid gap-3">
          {days ? (
            days.length ? (
              <SevaDayPicker label={t.account.reschedule[locale]} days={days} value={day} onValueChange={setDay} locale={locale} labels={{ full: t.date.full[locale], left: (n) => fill(t.date.left[locale], { n }) }} />
            ) : (
              <p className="text-[15px] text-rd-ink-2">{t.date.none[locale]}</p>
            )
          ) : (
            <p className="text-rd-muted">{t.date.loading[locale]}</p>
          )}
          <div className="flex flex-wrap gap-2.5">
            <Button disabled={pending || !day} onClick={move}>
              {t.account.rescheduleSave[locale]}
            </Button>
            <Button variant="outline" onClick={() => setMode("none")}>
              {t.account.keep[locale]}
            </Button>
          </div>
        </div>
      ) : null}

      {mode === "qr" && b.qr ? (
        <div className="mt-4 grid justify-items-center gap-2 rounded-[12px] bg-white p-4 ring-1 ring-rd-line">
          {/* Server-made SVG from our own booking code only (qrcode package), no user text inside. */}
          <div role="img" aria-label={`QR ${b.code}`} className="size-[200px]" dangerouslySetInnerHTML={{ __html: b.qr }} />
          <p className="font-semibold tracking-wide">{b.code}</p>
          <p className="max-w-[320px] text-center text-[13.5px] text-rd-muted">{t.account.entryNote[locale]}</p>
        </div>
      ) : null}

      {message ? (
        <p role={message.ok ? "status" : "alert"} className={cn("mt-3 rounded-xl px-3.5 py-2.5 text-[15px]", message.ok ? "bg-[#e9f4ec] text-tulsi" : "bg-peach text-sindoor-dark")}>
          {message.text}
        </p>
      ) : null}
    </article>
  );
}
