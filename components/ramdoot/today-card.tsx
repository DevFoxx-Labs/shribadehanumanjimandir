"use client";

import { Book02Icon, Calendar03Icon, Clock01Icon, GiftIcon, LiveStreaming02Icon } from "@hugeicons/core-free-icons";
import type { IconSvgElement } from "@hugeicons/react";
import { Icon } from "@/components/icon";
import { formatClock } from "@/lib/format";
import { getTempleStatus, splitCountdown, type Schedule } from "@/lib/timings";
import { useNow } from "@/lib/use-now";
import { cn } from "@/lib/utils";
import type { Messages } from "@/messages/hi";

type Labels = Record<string, { label: string; note?: string }>;

export type QuickAction = { id: string; label: string; icon: "live" | "booking" | "chalisa" | "prasad" };

const qaIcons: Record<QuickAction["icon"], IconSvgElement> = {
  live: LiveStreaming02Icon,
  booking: Calendar03Icon,
  chalisa: Book02Icon,
  prasad: GiftIcon,
};

/**
 * TodayCard (§3, HOME-01): live open/closed status (text, not colour alone — §7), next aarti box
 * with an hh:mm:ss countdown, 2×2 quick actions and a full-width button. `compact` = mobile row
 * with a countdown chip (DESIGN §4 mobile home).
 */
export function TodayCard({
  schedule,
  slotLabels,
  aartiLabels,
  actions,
  m,
  compact = false,
}: {
  schedule: Schedule;
  slotLabels: Labels;
  aartiLabels: Labels;
  actions: QuickAction[];
  m: Messages;
  compact?: boolean;
}) {
  const now = useNow();
  const status = now ? getTempleStatus(schedule, now) : null;
  const next = status?.nextAarti ?? null;
  const cd = next ? splitCountdown(next.secondsUntil) : null;
  const nextLabel = next ? aartiLabels[next.id] : null;
  const pad = (n: number) => String(n).padStart(2, "0");

  const statusLine = (
    <p role="status" className={cn("flex items-center gap-2.5 font-semibold", compact ? "text-[13.5px]" : "text-[15px]", status ? (status.open ? "text-tulsi" : "text-rd-muted") : "text-rd-muted")}>
      <span
        aria-hidden
        className={cn("size-2.5 shrink-0 rounded-full", status?.open ? "animate-live-dot bg-tulsi shadow-[0_0_0_5px_rgb(62_123_79/0.15)]" : "bg-rd-muted")}
      />
      {status ? (
        <>
          {status.open ? m.today.open : m.today.closed}
          {status.currentSlotId ? ` · ${slotLabels[status.currentSlotId]?.label ?? ""}` : null}
        </>
      ) : (
        m.today.checking
      )}
    </p>
  );

  if (compact) {
    return (
      <div className="flex flex-col gap-3">
        {statusLine}
        <div className="flex items-center gap-2.5 rounded-[14px] border border-[#f1cf9f] bg-linear-135 from-[#fff4e2] to-[#fbe3c4] px-3.5 py-3">
          <Icon icon={Clock01Icon} size={22} className="text-maroon" />
          <div className="min-w-0">
            <b className="block font-head text-[18px] font-bold text-maroon">{nextLabel?.label ?? m.today.nextAarti}</b>
            <small className="block truncate text-[12.5px] text-rd-ink-2">{next ? `${formatClock(next.time)}${nextLabel?.note ? ` · ${nextLabel.note}` : ""}` : " "}</small>
          </div>
          <span aria-label={m.today.countdownLabel} className="ml-auto min-w-[4.25rem] rounded-[10px] bg-maroon px-2.5 py-1.5 text-center text-[15px] font-bold tabular-nums text-on-dark-head">
            {cd ? (cd.h > 0 ? `${cd.h}:${pad(cd.m)}:${pad(cd.s)}` : `${pad(cd.m)}:${pad(cd.s)}`) : "--:--"}
          </span>
        </div>
        <div className="grid grid-cols-4 gap-2">
          {actions.map((a) => (
            <span key={a.id} aria-disabled="true" title={m.comingSoon} className="flex flex-col items-center gap-1.5 text-center text-[12px] font-semibold leading-tight text-rd-ink">
              <span className="flex size-14 items-center justify-center rounded-[18px] border border-rd-line bg-paper text-sindoor">
                <Icon icon={qaIcons[a.icon]} size={24} />
              </span>
              {a.label}
            </span>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="rd-card flex flex-col gap-3.5 p-[22px]">
      {statusLine}
      <div className="rounded-[14px] border border-[#f1cf9f] bg-linear-135 from-[#fff4e2] to-[#fbe3c4] p-4">
        <small className="text-[12.5px] font-semibold text-sindoor-dark">
          {m.today.nextAarti}
          {next?.isTomorrow ? ` · ${m.today.tomorrow}` : ""}
        </small>
        <b className="my-0.5 block font-head text-[22px] font-bold leading-snug text-maroon sm:text-[26px]">
          {nextLabel ? `${nextLabel.label} · ${formatClock(next!.time)}` : " "}
        </b>
        <span className="block min-h-[1.5em] text-[14px] font-medium text-rd-ink-2">{nextLabel?.note ?? ""}</span>
        <div className="mt-2.5 flex gap-2" role="timer" aria-label={m.today.countdownLabel}>
          {[
            [cd?.h, m.today.hours],
            [cd?.m, m.today.minutes],
            [cd?.s, m.today.seconds],
          ].map(([v, unit], i) => (
            <div key={i} className="min-w-[58px] rounded-[10px] border border-rd-line bg-white px-2.5 py-1.5 text-center text-[20px] font-bold tabular-nums leading-tight text-maroon">
              {v === undefined ? "--" : pad(v as number)}
              <small className="block text-[11px] font-medium text-rd-muted">{unit}</small>
            </div>
          ))}
        </div>
      </div>
      <div className="grid grid-cols-2 gap-2.5">
        {actions.map((a) => (
          <span key={a.id} aria-disabled="true" title={m.comingSoon} className="flex min-h-12 items-center gap-2.5 rounded-[14px] border border-rd-line bg-white p-3 text-[14.5px] font-semibold leading-tight">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-[10px] bg-cream-2 text-sindoor">
              <Icon icon={qaIcons[a.icon]} size={18} />
            </span>
            {a.label}
          </span>
        ))}
      </div>
      <span aria-disabled="true" title={m.comingSoon} className="inline-flex h-[52px] w-full items-center justify-center gap-2 rounded-full border-[1.5px] border-sindoor bg-sindoor px-[26px] text-[16.5px] font-semibold text-white">
        <Icon icon={Clock01Icon} size={17} />
        {m.today.fullTimings}
      </span>
    </div>
  );
}
