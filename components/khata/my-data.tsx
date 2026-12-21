"use client";

import { Delete02Icon, Download04Icon } from "@hugeicons/core-free-icons";
import { useRouter } from "next/navigation";
import { AlertDialog } from "radix-ui";
import { useState, useTransition } from "react";
import { eraseAccountAction, updateProfileAction, type KhataResult } from "@/app/khata/actions";
import { Icon } from "@/components/icon";
import { Button, buttonVariants } from "@/components/ui/button";
import { khataText as t } from "@/content/commerce/khata-text";
import { fill } from "@/content/commerce/text";
import type { Locale } from "@/lib/i18n";
import { cn } from "@/lib/utils";

const input = "h-12 w-full rounded-xl border border-rd-line bg-white px-3.5 text-[16px] text-rd-ink focus:outline-2 focus:outline-sindoor";

function failText(r: Extract<KhataResult, { ok: false }>, locale: Locale): string {
  if (r.error === "open" && r.open) return fill(t.errors.open[locale], { b: r.open.bookings, o: r.open.orders, c: r.open.checkouts });
  return (t.errors[r.error as keyof typeof t.errors] ?? t.errors.generic)[locale];
}

/** Correction (DPDP s.12): name and email. */
export function ProfileForm({ locale, name, email, phone }: { locale: Locale; name: string; email: string; phone: string }) {
  const router = useRouter();
  const [n, setN] = useState(name);
  const [e, setE] = useState(email);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();
  return (
    <form
      className="grid gap-3"
      onSubmit={(ev) => {
        ev.preventDefault();
        setMsg(null);
        start(async () => {
          const r = await updateProfileAction({ name: n, email: e });
          setMsg(r.ok ? { ok: true, text: t.data.saved[locale] } : { ok: false, text: failText(r, locale) });
          if (r.ok) router.refresh();
        });
      }}
    >
      <p className="text-[15px] text-rd-ink-2">
        {t.data.phone[locale]}: <strong className="text-rd-ink">{phone}</strong>
      </p>
      <p className="text-[13.5px] text-rd-muted">{t.data.phoneNote[locale]}</p>
      <label className="grid gap-1.5">
        <span className="text-[14.5px] font-semibold">{t.data.name[locale]}</span>
        <input value={n} onChange={(ev) => setN(ev.target.value)} autoComplete="name" maxLength={80} className={cn(input, "max-w-96")} />
      </label>
      <label className="grid gap-1.5">
        <span className="text-[14.5px] font-semibold">{t.data.email[locale]}</span>
        <input value={e} onChange={(ev) => setE(ev.target.value)} type="email" autoComplete="email" maxLength={254} className={cn(input, "max-w-96")} />
      </label>
      <Button type="submit" disabled={pending} className="justify-self-start">
        {t.data.save[locale]}
      </Button>
      {msg ? (
        <p role={msg.ok ? "status" : "alert"} className={cn("rounded-xl px-3.5 py-2.5 text-[15px]", msg.ok ? "bg-[#e9f4ec] text-tulsi" : "bg-peach text-sindoor-dark")}>
          {msg.text}
        </p>
      ) : null}
    </form>
  );
}

/** Data download links (a plain GET to the session-checked route). */
export function ExportLinks({ locale, base }: { locale: Locale; base: string }) {
  return (
    <div className="flex flex-wrap gap-2.5">
      <a href={`${base}?format=pdf`} className={buttonVariants({ variant: "outline" })}>
        <Icon icon={Download04Icon} size={18} />
        {t.data.exportPdf[locale]}
      </a>
      <a href={`${base}?format=json`} className={buttonVariants({ variant: "outline" })} download>
        <Icon icon={Download04Icon} size={18} />
        {t.data.exportJson[locale]}
      </a>
    </div>
  );
}

/** Erasure (DPDP s.12): typed word + a design-system dialog (never a native confirm). */
export function DeleteAccount({ locale }: { locale: Locale }) {
  const word = locale === "hi" ? "हटाएँ" : "DELETE";
  const [typed, setTyped] = useState("");
  const [open, setOpen] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();
  const erase = () =>
    start(async () => {
      // Success redirects (server) to the hub, which confirms; only a refusal comes back here.
      const r = await eraseAccountAction(typed.trim(), locale);
      setOpen(false);
      if (!r.ok) setMsg({ ok: false, text: failText(r, locale) });
    });
  return (
    <div className="grid gap-3">
      <label className="grid gap-1.5">
        <span className="text-[14.5px] font-semibold">{t.data.deleteType[locale]}</span>
        <input value={typed} onChange={(e) => setTyped(e.target.value)} autoComplete="off" maxLength={20} className={cn(input, "max-w-56")} />
      </label>
      <AlertDialog.Root open={open} onOpenChange={setOpen}>
        <AlertDialog.Trigger asChild>
          <Button variant="outline" disabled={pending || typed.trim() !== word} className="justify-self-start border-sindoor-dark text-sindoor-dark">
            <Icon icon={Delete02Icon} size={18} />
            {t.data.deleteButton[locale]}
          </Button>
        </AlertDialog.Trigger>
        <AlertDialog.Portal>
          <AlertDialog.Overlay className="fixed inset-0 z-50 bg-black/50" />
          <AlertDialog.Content className="fixed top-1/2 left-1/2 z-50 flex max-h-[90vh] w-[min(92vw,440px)] -translate-x-1/2 -translate-y-1/2 flex-col rounded-2xl bg-white shadow-xl">
            <AlertDialog.Title className="px-5 pt-5 font-head text-[20px] font-bold text-maroon">{t.data.deleteDialogTitle[locale]}</AlertDialog.Title>
            <AlertDialog.Description className="overflow-y-auto px-5 py-3 text-[15px] leading-[1.6] text-rd-ink-2">{t.data.deleteDialogBody[locale]}</AlertDialog.Description>
            <div className="flex flex-wrap justify-end gap-2.5 border-t border-rd-line px-5 py-4">
              <AlertDialog.Cancel asChild>
                <Button variant="outline">{t.data.cancel[locale]}</Button>
              </AlertDialog.Cancel>
              <Button disabled={pending} onClick={erase} className="bg-sindoor-dark">
                {t.data.deleteButton[locale]}
              </Button>
            </div>
          </AlertDialog.Content>
        </AlertDialog.Portal>
      </AlertDialog.Root>
      {msg ? (
        <p role={msg.ok ? "status" : "alert"} className={cn("rounded-xl px-3.5 py-2.5 text-[15px]", msg.ok ? "bg-[#e9f4ec] text-tulsi" : "bg-peach text-sindoor-dark")}>
          {msg.text}
        </p>
      ) : null}
    </div>
  );
}
