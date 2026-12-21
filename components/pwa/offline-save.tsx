"use client";

import { CloudDownloadIcon, Delete02Icon, SmartPhone01Icon } from "@hugeicons/core-free-icons";
import { useEffect, useState, useSyncExternalStore } from "react";
import { Icon } from "@/components/icon";
import { Button } from "@/components/ui/button";
import { offlineText as t } from "@/content/pwa/text";
import type { Locale } from "@/lib/i18n";
import { cn } from "@/lib/utils";

/** Must match OFFLINE in public/sw.js. */
const CACHE = "rd-offline-v1";

type State = "checking" | "unsupported" | "off" | "saving" | "on";
const noopSubscribe = () => () => {};
const supportedNow = () => "serviceWorker" in navigator && "caches" in window;
const iosHintNow = () =>
  /iPhone|iPad|iPod/.test(navigator.userAgent) &&
  !window.matchMedia("(display-mode: standalone)").matches &&
  (navigator as Navigator & { standalone?: boolean }).standalone !== true;
type Note = { ok: boolean; text: string } | null;
type InstallEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };

/**
 * Plan I (PWA): opt-in offline copies of the path texts. Nothing is cached until the devotee
 * presses Save; the service worker then keeps only public path pages + static files (sw.js).
 * Also offers "Add to home screen" where the browser allows it, with a hint on iPhone.
 */
export function OfflineSave({ locale, paths }: { locale: Locale; paths: string[] }) {
  const supported = useSyncExternalStore(noopSubscribe, supportedNow, () => true);
  const ios = useSyncExternalStore(noopSubscribe, iosHintNow, () => false);
  const [cacheState, setState] = useState<State>("checking");
  const state: State = supported ? cacheState : "unsupported";
  const [note, setNote] = useState<Note>(null);
  const [install, setInstall] = useState<InstallEvent | null>(null);

  useEffect(() => {
    let live = true;
    if (supportedNow()) {
      caches
        .has(CACHE)
        .then((has) => live && setState(has ? "on" : "off"))
        .catch(() => live && setState("unsupported"));
    }
    const onPrompt = (e: Event) => {
      e.preventDefault();
      setInstall(e as InstallEvent);
    };
    const onInstalled = () => setInstall(null);
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      live = false;
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  async function save() {
    setState("saving");
    setNote(null);
    try {
      const reg = await navigator.serviceWorker.register("/sw.js", { scope: "/" });
      await navigator.serviceWorker.ready;
      const worker = reg.active ?? (await navigator.serviceWorker.ready).active;
      if (!worker) throw new Error("no worker");
      const result = await new Promise<{ saved: number; total: number }>((resolve, reject) => {
        const timer = window.setTimeout(() => reject(new Error("timeout")), 90_000);
        const onMessage = (e: MessageEvent) => {
          if (e.data?.type !== "offline-saved") return;
          window.clearTimeout(timer);
          navigator.serviceWorker.removeEventListener("message", onMessage);
          resolve({ saved: Number(e.data.saved) || 0, total: Number(e.data.total) || 0 });
        };
        navigator.serviceWorker.addEventListener("message", onMessage);
        worker.postMessage({ type: "offline-save", paths });
      });
      if (result.saved === 0) {
        await caches.delete(CACHE);
        setState("off");
        setNote({ ok: false, text: t.card.failed[locale] });
        return;
      }
      setState("on");
      setNote(result.saved < result.total ? { ok: false, text: t.card.partial[locale] } : { ok: true, text: t.card.saved[locale] });
    } catch {
      setState((await caches.has(CACHE).catch(() => false)) ? "on" : "off");
      setNote({ ok: false, text: t.card.failed[locale] });
    }
  }

  async function remove() {
    await caches.delete(CACHE).catch(() => false);
    setState("off");
    setNote({ ok: true, text: t.card.removed[locale] });
  }

  async function addToHome() {
    if (!install) return;
    await install.prompt().catch(() => undefined);
    setInstall(null);
  }

  return (
    <section aria-labelledby="offline-title" className="rd-card p-5">
      <h2 id="offline-title" className="flex items-center gap-2 font-head text-[18px] font-bold text-maroon">
        <Icon icon={CloudDownloadIcon} size={20} className="text-saffron" />
        {t.card.title[locale]}
      </h2>
      <p className="mt-2 text-[14.5px] leading-[1.55] text-rd-ink-2">{t.card.lead[locale]}</p>
      <div className="mt-3 grid gap-2.5">
        {state === "unsupported" ? (
          <p className="text-[14.5px] text-rd-muted">{t.card.unsupported[locale]}</p>
        ) : state === "on" ? (
          <>
            <Button type="button" variant="outline" onClick={save} className="w-full">
              <Icon icon={CloudDownloadIcon} size={18} />
              {t.card.save[locale]}
            </Button>
            <Button type="button" variant="outline" onClick={remove} className="w-full">
              <Icon icon={Delete02Icon} size={18} />
              {t.card.remove[locale]}
            </Button>
          </>
        ) : (
          <Button type="button" onClick={save} disabled={state !== "off"} aria-busy={state === "saving"} className="w-full">
            <Icon icon={CloudDownloadIcon} size={18} />
            {state === "saving" ? t.card.saving[locale] : t.card.save[locale]}
          </Button>
        )}
        {install ? (
          <Button type="button" variant="gold" onClick={addToHome} className="w-full">
            <Icon icon={SmartPhone01Icon} size={18} />
            {t.install.button[locale]}
          </Button>
        ) : ios ? (
          <p className="text-[13.5px] leading-[1.5] text-rd-muted">{t.install.ios[locale]}</p>
        ) : null}
        <p role="status" className={cn("text-[14px]", !note && "sr-only", note?.ok ? "text-tulsi" : "text-sindoor-dark")}>
          {note?.text ?? ""}
        </p>
        <p className="text-[13px] leading-[1.5] text-rd-muted">{t.card.privacy[locale]}</p>
      </div>
    </section>
  );
}
