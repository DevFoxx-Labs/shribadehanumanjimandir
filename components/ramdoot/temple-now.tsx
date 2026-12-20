"use client";

import { aartiLabels, templeTimings } from "@/content/temple/timings";
import { formatClock, formatLongDate } from "@/lib/format";
import type { Locale, Localized } from "@/lib/i18n";
import { getStatus, type TimingConfig } from "@/lib/timings";
import { useNow } from "@/lib/use-now";
import { cn } from "@/lib/utils";

/**
 * Live "open now / next aarti" line for the Plan Darshan cards. Computed on the client from the
 * timings engine (the static HTML never carries a stale state); the box reserves its height so
 * the first tick causes no layout shift.
 */
type Key = "open" | "closed" | "closedToday" | "aartiNow" | "nextAarti" | "today" | "tomorrow";

/** `config`: the server passes the schedule with staff date rules (lib/data/public.ts); the repo file is the fallback. */
export function TempleNow({ locale, labels: s, detailed = false, config = templeTimings }: { locale: Locale; labels: Record<Key, Localized<string>>; detailed?: boolean; config?: TimingConfig }) {
  const now = useNow();
  const status = now ? getStatus(config, now) : null;

  let tone = "bg-cream-2 text-rd-muted";
  let line = "\u00a0";
  let detail = "\u00a0";
  if (status) {
    if (status.today.closed) {
      tone = "bg-cream-2 text-rd-ink-2";
      line = s.closedToday[locale];
    } else if (status.currentAartiId) {
      tone = "bg-peach text-sindoor-dark";
      line = s.aartiNow[locale];
    } else if (status.open) {
      tone = "bg-[#e9f4ec] text-tulsi";
      line = s.open[locale];
    } else {
      tone = "bg-cream-2 text-rd-ink-2";
      line = s.closed[locale];
    }
    const next = status.nextAarti;
    if (next) {
      const day = next.daysAhead === 0 ? s.today[locale] : next.isTomorrow ? s.tomorrow[locale] : "";
      detail = `${s.nextAarti[locale]}: ${aartiLabels[next.id]?.[locale] ?? next.id}, ${day ? `${day} ` : ""}${formatClock(next.time)}`;
    }
  }

  const date = now ? formatLongDate(now, locale) : "\u00a0";
  const note = status?.today.notes.map((n) => n[locale]).join(" · ") || "\u00a0";
  if (detailed) {
    // Darshan page: date, open/closed, next aarti and today's special note; every line reserved up front.
    return (
      <div role="status" aria-live="polite" className="grid gap-2">
        <p className="text-[14.5px] font-semibold text-rd-ink-2">{date}</p>
        <p className={cn("flex min-h-10 items-center gap-2 self-start rounded-full px-4 text-[15.5px] font-bold", tone)}>
          {status?.open && !status.today.closed ? <span aria-hidden className="size-2.5 rounded-full bg-current motion-safe:animate-pulse" /> : null}
          {line}
        </p>
        <p className="text-[14.5px] text-rd-ink-2">{detail}</p>
        <p className="min-h-[1.6em] text-[14px] font-semibold text-sindoor-dark">{note}</p>
      </div>
    );
  }

  return (
    <div role="status" aria-live="polite" className={cn("flex min-h-[64px] flex-col justify-center rounded-2xl px-4 py-2.5 text-center sm:flex-row sm:items-center sm:justify-center sm:gap-4", tone)}>
      <span className="flex items-center justify-center gap-2 text-[15.5px] font-bold">
        {status?.open && !status.today.closed ? <span aria-hidden className="size-2.5 rounded-full bg-current motion-safe:animate-pulse" /> : null}
        {line}
      </span>
      <span className="text-[14.5px] text-rd-ink-2">{detail}</span>
    </div>
  );
}
