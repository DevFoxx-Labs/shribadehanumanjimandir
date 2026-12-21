"use client";

import { Mail01Icon, Notification03Icon } from "@hugeicons/core-free-icons";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { removePushAction, savePushAction, setReminderAartisAction, setReminderEmailAction, type KhataResult } from "@/app/khata/actions";
import { Icon } from "@/components/icon";
import { Button } from "@/components/ui/button";
import { khataText as t } from "@/content/commerce/khata-text";
import { fill } from "@/content/commerce/text";
import type { Locale } from "@/lib/i18n";
import { cn } from "@/lib/utils";

type Aarti = { id: string; label: string; time: string };
type Note = { ok: boolean; text: string } | null;
type PushState = "checking" | "unsupported" | "blocked" | "off" | "on";

function noteFor(r: KhataResult, locale: Locale, okText: string): Note {
  if (r.ok) return { ok: true, text: okText };
  return { ok: false, text: (t.errors[r.error as keyof typeof t.errors] ?? t.errors.generic)[locale] };
}

function Status({ note }: { note: Note }) {
  if (!note) return null;
  return (
    <p role={note.ok ? "status" : "alert"} className={cn("rounded-xl px-3.5 py-2.5 text-[15px]", note.ok ? "bg-[#e9f4ec] text-tulsi" : "bg-peach text-sindoor-dark")}>
      {note.text}
    </p>
  );
}

function keyBytes(base64url: string): Uint8Array<ArrayBuffer> {
  const b64 = base64url.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - (base64url.length % 4)) % 4);
  const raw = atob(b64);
  const out = new Uint8Array(new ArrayBuffer(raw.length));
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}

/** Plan H3–H4: which aartis, and per-channel consent (push in this browser, email). */
export function ReminderSettings({
  locale,
  aartis,
  chosen,
  channels,
  emailOn,
  hasEmail,
  pushKey,
  devices,
}: {
  locale: Locale;
  aartis: Aarti[];
  chosen: string[];
  channels: { push: boolean; email: boolean };
  emailOn: boolean;
  hasEmail: boolean;
  pushKey: string | null;
  devices: number;
}) {
  const router = useRouter();
  const [picked, setPicked] = useState<string[]>(chosen);
  const [aartiNote, setAartiNote] = useState<Note>(null);
  const [channelNote, setChannelNote] = useState<Note>(null);
  const [push, setPush] = useState<PushState>("checking");
  const [pending, start] = useTransition();

  useEffect(() => {
    if (!channels.push || !pushKey) return;
    let live = true;
    const check = async () => {
      if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) return "unsupported" as const;
      if (Notification.permission === "denied") return "blocked" as const;
      const reg = await navigator.serviceWorker.getRegistration("/");
      const sub = reg ? await reg.pushManager.getSubscription() : null;
      return sub ? ("on" as const) : ("off" as const);
    };
    check()
      .then((s) => live && setPush(s))
      .catch(() => live && setPush("unsupported"));
    return () => {
      live = false;
    };
  }, [channels.push, pushKey]);

  const saveAartis = () =>
    start(async () => {
      setAartiNote(noteFor(await setReminderAartisAction(picked), locale, t.reminders.saved[locale]));
      router.refresh();
    });

  const pushOn = () =>
    start(async () => {
      setChannelNote(null);
      try {
        const permission = await Notification.requestPermission();
        if (permission !== "granted") {
          setPush(permission === "denied" ? "blocked" : "off");
          return;
        }
        const reg = await navigator.serviceWorker.register("/sw.js", { scope: "/" });
        await navigator.serviceWorker.ready;
        const sub = (await reg.pushManager.getSubscription()) ?? (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(pushKey!) }));
        const r = await savePushAction(sub.toJSON());
        if (!r.ok) await sub.unsubscribe().catch(() => {});
        setPush(r.ok ? "on" : "off");
        setChannelNote(noteFor(r, locale, t.reminders.saved[locale]));
        router.refresh();
      } catch {
        setChannelNote({ ok: false, text: t.errors.generic[locale] });
      }
    });

  const pushOff = () =>
    start(async () => {
      setChannelNote(null);
      try {
        const reg = await navigator.serviceWorker.getRegistration("/");
        const sub = reg ? await reg.pushManager.getSubscription() : null;
        if (sub) {
          const endpoint = sub.endpoint;
          await sub.unsubscribe();
          setChannelNote(noteFor(await removePushAction(endpoint), locale, t.reminders.saved[locale]));
        }
        setPush("off");
        router.refresh();
      } catch {
        setChannelNote({ ok: false, text: t.errors.generic[locale] });
      }
    });

  const setEmail = (on: boolean) =>
    start(async () => {
      setChannelNote(noteFor(await setReminderEmailAction(on), locale, t.reminders.saved[locale]));
      router.refresh();
    });

  return (
    <div className="grid gap-6">
      <fieldset className="grid gap-3">
        <legend className="mb-2 font-head text-[18px] font-bold text-maroon">{t.reminders.which[locale]}</legend>
        {aartis.map((a) => (
          <label key={a.id} className="flex min-h-12 items-center gap-3 rounded-xl border border-rd-line bg-white px-3.5">
            <input
              type="checkbox"
              className="size-5 accent-sindoor"
              checked={picked.includes(a.id)}
              onChange={(e) => setPicked((p) => (e.target.checked ? [...p, a.id] : p.filter((x) => x !== a.id)))}
            />
            <span className="flex-1 text-[16px] text-rd-ink">{a.label}</span>
            <span className="text-[15px] text-rd-ink-2 tabular-nums">{a.time}</span>
          </label>
        ))}
        <p className="text-[14px] leading-[1.55] text-rd-muted">{t.reminders.quiet[locale]}</p>
        <Button onClick={saveAartis} disabled={pending} className="justify-self-start">
          {t.reminders.save[locale]}
        </Button>
        <Status note={aartiNote} />
      </fieldset>

      <section className="grid gap-3" aria-labelledby="channels-h">
        <h2 id="channels-h" className="font-head text-[18px] font-bold text-maroon">
          {t.reminders.channels[locale]}
        </h2>
        <p className="text-[14px] leading-[1.55] text-rd-muted">{t.reminders.consentNote[locale]}</p>

        {channels.push && pushKey ? (
          <div className="grid gap-2 rounded-2xl border border-rd-line bg-white p-4">
            <p className="flex items-center gap-2 font-semibold text-rd-ink">
              <Icon icon={Notification03Icon} size={20} className="text-sindoor-dark" />
              {t.reminders.push[locale]}
            </p>
            <p className="text-[14px] leading-[1.55] text-rd-ink-2">{t.reminders.pushWhy[locale]}</p>
            {devices > 0 ? <p className="text-[14px] text-rd-muted">{fill(t.reminders.pushDevices[locale], { n: devices })}</p> : null}
            {push === "unsupported" ? <p className="text-[15px] text-rd-ink-2">{t.reminders.pushUnsupported[locale]}</p> : null}
            {push === "blocked" ? <p className="text-[15px] text-sindoor-dark">{t.reminders.pushBlocked[locale]}</p> : null}
            {push === "off" ? (
              <Button onClick={pushOn} disabled={pending} className="justify-self-start">
                {t.reminders.pushOn[locale]}
              </Button>
            ) : null}
            {push === "on" ? (
              <Button variant="outline" onClick={pushOff} disabled={pending} className="justify-self-start">
                {t.reminders.pushOff[locale]}
              </Button>
            ) : null}
          </div>
        ) : null}

        {channels.email ? (
          <div className="grid gap-2 rounded-2xl border border-rd-line bg-white p-4">
            <p className="flex items-center gap-2 font-semibold text-rd-ink">
              <Icon icon={Mail01Icon} size={20} className="text-sindoor-dark" />
              {t.reminders.email[locale]}
            </p>
            {hasEmail ? (
              <label className="flex min-h-12 items-center gap-3">
                <input type="checkbox" role="switch" className="size-5 accent-sindoor" checked={emailOn} disabled={pending} onChange={(e) => setEmail(e.target.checked)} />
                <span className="text-[16px]">{emailOn ? t.reminders.on[locale] : t.reminders.off[locale]}</span>
              </label>
            ) : (
              <p className="text-[15px] text-rd-ink-2">{t.reminders.emailNeeds[locale]}</p>
            )}
          </div>
        ) : null}
        <Status note={channelNote} />
      </section>
    </div>
  );
}
