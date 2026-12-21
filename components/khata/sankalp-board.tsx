"use client";

import { useRouter } from "next/navigation";
import { AlertDialog } from "radix-ui";
import Link from "next/link";
import { useState, useTransition } from "react";
import { countPathAction, dropSankalpAction, startSankalpAction } from "@/app/khata/actions";
import { Button } from "@/components/ui/button";
import { khataText as t } from "@/content/commerce/khata-text";
import { SANKALP_GOALS } from "@/content/path/sankalp";
import { localePath, type Locale } from "@/lib/i18n";
import { cn } from "@/lib/utils";

type Row = { id: string; pathSlug: string; goal: number; count: number; completedAt: string | null };
type Note = { ok: boolean; text: string } | null;

const GOALS = SANKALP_GOALS;

function Status({ note }: { note: Note }) {
  if (!note) return null;
  return (
    <p role={note.ok ? "status" : "alert"} className={cn("rounded-xl px-3.5 py-2.5 text-[15px]", note.ok ? "bg-[#e9f4ec] text-tulsi" : "bg-peach text-sindoor-dark")}>
      {note.text}
    </p>
  );
}

/** PRD PATH-04 (P2): path sankalps on the account; every change is one server action. */
export function SankalpBoard({ locale, paths, open, done, preselect }: { locale: Locale; paths: { slug: string; title: string }[]; open: Row[]; done: Row[]; preselect: string | null }) {
  const router = useRouter();
  const [slug, setSlug] = useState(preselect && paths.some((p) => p.slug === preselect) ? preselect : (paths[0]?.slug ?? ""));
  const [goal, setGoal] = useState<number>(11);
  const [note, setNote] = useState<Note>(null);
  const [dropId, setDropId] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const title = (s: string) => paths.find((p) => p.slug === s)?.title ?? s;
  const fail = (error: keyof typeof t.errors) => setNote({ ok: false, text: (t.errors[error] ?? t.errors.generic)[locale] });

  const begin = () =>
    start(async () => {
      setNote(null);
      const r = await startSankalpAction({ pathSlug: slug, goal });
      if (r.ok) router.refresh();
      else fail(r.error);
    });
  const count = (id: string) =>
    start(async () => {
      setNote(null);
      const r = await countPathAction(id);
      if (!r.ok) return fail(r.error);
      if (r.sankalp.done) setNote({ ok: true, text: t.sankalp.complete[locale] });
      router.refresh();
    });
  const drop = () =>
    start(async () => {
      const id = dropId;
      setDropId(null);
      if (!id) return;
      const r = await dropSankalpAction(id);
      if (r.ok) router.refresh();
      else fail(r.error);
    });

  return (
    <div className="grid gap-5">
      <section className="rd-card grid gap-3 p-5" aria-labelledby="new-sankalp-h">
        <h2 id="new-sankalp-h" className="font-head text-[20px] font-bold text-maroon">
          {t.sankalp.start[locale]}
        </h2>
        <label className="grid gap-1.5">
          <span className="text-[14.5px] font-semibold">{t.sankalp.path[locale]}</span>
          <select value={slug} onChange={(e) => setSlug(e.target.value)} className="h-12 w-full rounded-xl border border-rd-line bg-white px-3.5 text-[16px]">
            {paths.map((p) => (
              <option key={p.slug} value={p.slug}>
                {p.title}
              </option>
            ))}
          </select>
        </label>
        <div role="group" aria-label={t.sankalp.goal[locale]} className="flex flex-wrap gap-2">
          {GOALS.map((g) => (
            <button
              key={g}
              type="button"
              aria-pressed={g === goal}
              onClick={() => setGoal(g)}
              className={cn(
                "min-h-11 min-w-12 rounded-full border px-3 text-[15px] font-semibold tabular-nums",
                g === goal ? "border-sindoor bg-sindoor text-white" : "border-rd-line bg-white text-rd-ink-2 hover:bg-cream-2",
              )}
            >
              {g}
            </button>
          ))}
        </div>
        <Button onClick={begin} disabled={pending || !slug} className="justify-self-start">
          {t.sankalp.begin[locale]}
        </Button>
      </section>

      <Status note={note} />

      <section className="grid gap-3" aria-labelledby="open-sankalp-h">
        <h2 id="open-sankalp-h" className="font-head text-[20px] font-bold text-maroon">
          {t.sankalp.open[locale]}
        </h2>
        {open.length === 0 ? <p className="text-[15px] text-rd-muted">{t.sankalp.none[locale]}</p> : null}
        {open.map((s) => (
          <article key={s.id} className="rd-card grid gap-3 p-5">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h3 className="font-head text-[18px] font-bold text-maroon">{title(s.pathSlug)}</h3>
              <Link href={localePath(locale, `/path/${s.pathSlug}`)} className="text-[14.5px] font-semibold text-sindoor-dark underline">
                {t.sankalp.read[locale]}
              </Link>
            </div>
            <p className="font-head text-[40px] font-bold leading-none text-sindoor-dark tabular-nums" aria-live="polite">
              {s.count} / {s.goal}
            </p>
            <div aria-hidden className="h-3 overflow-hidden rounded-full bg-rd-line">
              <div className="h-full rounded-full bg-linear-to-r from-marigold to-sindoor-dark" style={{ width: `${(s.count / s.goal) * 100}%` }} />
            </div>
            <div className="flex flex-wrap gap-2.5">
              <Button size="lg" onClick={() => count(s.id)} disabled={pending}>
                {t.sankalp.add[locale]}
              </Button>
              <Button variant="outline" onClick={() => setDropId(s.id)} disabled={pending}>
                {t.sankalp.drop[locale]}
              </Button>
            </div>
          </article>
        ))}
        <p className="text-[13.5px] text-rd-muted">{t.sankalp.note[locale]}</p>
      </section>

      {done.length ? (
        <section className="rd-card grid gap-2 p-5" aria-labelledby="done-sankalp-h">
          <h2 id="done-sankalp-h" className="font-head text-[20px] font-bold text-maroon">
            {t.sankalp.done[locale]}
          </h2>
          <ul className="grid gap-1.5">
            {done.map((s) => (
              <li key={s.id} className="flex justify-between gap-3 border-b border-rd-line pb-1.5 text-[15px] last:border-b-0">
                <span>{title(s.pathSlug)}</span>
                <span className="tabular-nums text-rd-ink-2">
                  {s.goal} · {s.completedAt ? new Date(s.completedAt).toLocaleDateString(locale === "hi" ? "hi-IN" : "en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium" }) : ""}
                </span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <AlertDialog.Root open={dropId !== null} onOpenChange={(o) => !o && setDropId(null)}>
        <AlertDialog.Portal>
          <AlertDialog.Overlay className="fixed inset-0 z-50 bg-black/50" />
          <AlertDialog.Content className="fixed top-1/2 left-1/2 z-50 flex max-h-[90vh] w-[min(92vw,420px)] -translate-x-1/2 -translate-y-1/2 flex-col rounded-2xl bg-white shadow-xl">
            <AlertDialog.Title className="px-5 pt-5 font-head text-[20px] font-bold text-maroon">{t.sankalp.drop[locale]}?</AlertDialog.Title>
            <AlertDialog.Description className="overflow-y-auto px-5 py-3 text-[15px] text-rd-ink-2">{t.sankalp.dropConfirm[locale]}</AlertDialog.Description>
            <div className="flex flex-wrap justify-end gap-2.5 border-t border-rd-line px-5 py-4">
              <AlertDialog.Cancel asChild>
                <Button variant="outline">{t.data.cancel[locale]}</Button>
              </AlertDialog.Cancel>
              <Button onClick={drop} disabled={pending}>
                {t.sankalp.drop[locale]}
              </Button>
            </div>
          </AlertDialog.Content>
        </AlertDialog.Portal>
      </AlertDialog.Root>
    </div>
  );
}
