"use client";

import { useRouter } from "next/navigation";
import { AlertDialog } from "radix-ui";
import { useState, useTransition } from "react";
import { cancelSignUpAction, signUpAction, type EventError } from "@/app/karyakram/actions";
import { Button } from "@/components/ui/button";
import { fill } from "@/content/commerce/text";
import { karyakramText as t } from "@/content/temple/karyakram";
import { localePath, type Locale } from "@/lib/i18n";
import { cn } from "@/lib/utils";

type Note = { ok: boolean; text: string } | null;

function Status({ note }: { note: Note }) {
  if (!note) return null;
  return (
    <p role={note.ok ? "status" : "alert"} className={cn("rounded-xl px-3.5 py-2.5 text-[15px]", note.ok ? "bg-[#e9f4ec] text-tulsi" : "bg-peach text-sindoor-dark")}>
      {note.text}
    </p>
  );
}

const errorText = (e: EventError, locale: Locale) => (t.errors[e] ?? t.errors.generic)[locale];

/** The sign-up form on /karyakram/[slug] (signed in). Seats are decided on the server. */
export function SignUpForm({ locale, slug, defaultName, seatsLeft, waitlistLeft }: { locale: Locale; slug: string; defaultName: string; seatsLeft: number; waitlistLeft: number }) {
  const router = useRouter();
  const [name, setName] = useState(defaultName);
  const [note, setNote] = useState<Note>(null);
  const [done, setDone] = useState(false);
  const [pending, start] = useTransition();
  const full = seatsLeft <= 0;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    start(async () => {
      const r = await signUpAction({ slug, name });
      if (r.ok) {
        setDone(true);
        setNote({ ok: true, text: r.already ? `${t.signUp.already[locale]} ${(r.status === "confirmed" ? t.signUp.confirmed : t.signUp.waitlisted)[locale]}` : (r.status === "confirmed" ? t.signUp.confirmed : t.signUp.waitlisted)[locale] });
        router.refresh();
      } else {
        setNote({ ok: false, text: errorText(r.error, locale) });
        if (r.error === "full" || r.error === "closed") router.refresh();
      }
    });
  };

  if (done) {
    return (
      <div className="grid gap-3">
        <Status note={note} />
        <a href={localePath(locale, "/khata/karyakram")} className="inline-flex min-h-11 items-center font-semibold text-sindoor-dark underline">
          {t.signUp.mine[locale]}
        </a>
      </div>
    );
  }
  return (
    <form onSubmit={submit} className="grid gap-3">
      <p className="text-[15px] font-semibold text-rd-ink">
        {full ? `${t.signUp.full[locale]} · ${fill(t.signUp.waitlistLeft[locale], { n: waitlistLeft })}` : fill(t.signUp.seatsLeft[locale], { n: seatsLeft })}
      </p>
      <label className="grid gap-1.5">
        <span className="text-[15px] font-semibold text-rd-ink">{t.signUp.name[locale]}</span>
        <input
          name="name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={60}
          required
          autoComplete="name"
          className="h-12 w-full rounded-xl border border-rd-line bg-white px-3.5 text-[16px] text-rd-ink"
        />
      </label>
      <Status note={note} />
      <Button type="submit" size="lg" disabled={pending || !name.trim()} className="justify-self-start">
        {full ? t.signUp.submitWaitlist[locale] : t.signUp.submit[locale]}
      </Button>
    </form>
  );
}

export type MySignUp = {
  id: string;
  status: string;
  position: number | null;
  title: string;
  when: string;
  place: string | null;
  cancelReason: string | null;
  canCancel: boolean;
};

/** /khata/karyakram: the devotee's sign-ups; cancel asks first (never a native confirm). */
export function MySignUps({ locale, items }: { locale: Locale; items: MySignUp[] }) {
  const router = useRouter();
  const [cancelId, setCancelId] = useState<string | null>(null);
  const [note, setNote] = useState<Note>(null);
  const [pending, start] = useTransition();

  const cancel = () =>
    start(async () => {
      const id = cancelId;
      if (!id) return;
      const r = await cancelSignUpAction(id);
      setCancelId(null);
      setNote(r.ok ? { ok: true, text: t.account.cancelled[locale] } : { ok: false, text: errorText(r.error, locale) });
      router.refresh();
    });

  const label = (s: MySignUp) =>
    s.status === "waitlisted" ? fill(t.account.status.waitlisted[locale], { n: s.position ?? "?" }) : (t.account.status[s.status as "confirmed"] ?? t.account.status.cancelled)[locale];

  return (
    <div className="grid gap-4">
      <Status note={note} />
      {items.length === 0 ? (
        <div className="rd-card grid gap-2 p-5">
          <p className="text-[15px] text-rd-muted">{t.account.none[locale]}</p>
          <a href={localePath(locale, "/karyakram")} className="inline-flex min-h-11 items-center font-semibold text-sindoor-dark underline">
            {t.account.browse[locale]}
          </a>
        </div>
      ) : null}
      {items.map((s) => (
        <article key={s.id} className="rd-card grid gap-2 p-5">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="font-head text-[18px] font-bold text-maroon">{s.title}</h2>
            <span
              className={cn(
                "rounded-full px-3 py-1 text-[13.5px] font-semibold",
                s.status === "confirmed" ? "bg-[#e9f4ec] text-tulsi" : s.status === "waitlisted" ? "bg-cream-2 text-rd-ink" : "bg-peach text-sindoor-dark",
              )}
            >
              {label(s)}
            </span>
          </div>
          <p className="text-[15px] text-rd-ink-2">
            {s.when}
            {s.place ? ` · ${s.place}` : ""}
          </p>
          {s.cancelReason && s.status === "event_cancelled" ? (
            <p className="text-[14.5px] text-sindoor-dark">
              {t.account.reason[locale]}: {s.cancelReason}
            </p>
          ) : null}
          {s.canCancel ? (
            <Button variant="outline" onClick={() => setCancelId(s.id)} disabled={pending} className="justify-self-start">
              {t.account.cancel[locale]}
            </Button>
          ) : null}
        </article>
      ))}

      <AlertDialog.Root open={cancelId !== null} onOpenChange={(o) => !o && setCancelId(null)}>
        <AlertDialog.Portal>
          <AlertDialog.Overlay className="fixed inset-0 z-50 bg-black/50" />
          <AlertDialog.Content className="fixed top-1/2 left-1/2 z-50 flex max-h-[90vh] w-[min(92vw,420px)] -translate-x-1/2 -translate-y-1/2 flex-col rounded-2xl bg-white shadow-xl">
            <AlertDialog.Title className="px-5 pt-5 font-head text-[20px] font-bold text-maroon">{t.account.cancelTitle[locale]}</AlertDialog.Title>
            <AlertDialog.Description className="overflow-y-auto px-5 py-3 text-[15px] text-rd-ink-2">{t.account.cancelBody[locale]}</AlertDialog.Description>
            <div className="flex flex-wrap justify-end gap-2.5 border-t border-rd-line px-5 py-4">
              <AlertDialog.Cancel asChild>
                <Button variant="outline">{t.account.keep[locale]}</Button>
              </AlertDialog.Cancel>
              <Button onClick={cancel} disabled={pending}>
                {t.account.cancel[locale]}
              </Button>
            </div>
          </AlertDialog.Content>
        </AlertDialog.Portal>
      </AlertDialog.Root>
    </div>
  );
}
