"use client";

import type { IconSvgElement } from "@hugeicons/react";
import { Icon } from "@/components/icon";
import { formatClock, formatRange } from "@/lib/format";
import { getTempleStatus, type Schedule } from "@/lib/timings";
import { useNow } from "@/lib/use-now";

export type TimingRow = { id: string; label: string; start: string; end?: string };

/**
 * TimingCard (§3): paper card, icon title, dashed rows (label left, time right in sindoor-dark),
 * a tulsi "अभी" pill on the slot running now (computed live in IST).
 */
export function TimingCard({
  title,
  icon,
  rows,
  schedule,
  kind,
  nowLabel,
}: {
  title: string;
  icon: IconSvgElement;
  rows: TimingRow[];
  schedule: Schedule;
  kind: "darshan" | "aarti";
  nowLabel: string;
}) {
  const now = useNow();
  const status = now ? getTempleStatus(schedule, now) : null;
  const currentId = kind === "darshan" ? status?.currentSlotId : status?.currentAartiId;

  return (
    <div className="rd-card p-5 sm:p-6">
      <h3 className="mb-3 flex items-center gap-2.5 font-head text-[19px] font-bold text-maroon sm:text-[22px]">
        <Icon icon={icon} size={22} className="text-sindoor" />
        {title}
      </h3>
      <dl>
        {rows.map((r) => (
          <div key={r.id} className="flex items-center justify-between gap-3 border-b border-dashed border-rd-line py-3 text-[15px] font-medium last:border-0 sm:text-[16px]">
            <dt className="flex flex-wrap items-center gap-2">
              {r.label}
              {currentId === r.id ? <span className="rounded-full bg-tulsi px-2 py-0.5 text-[11px] font-semibold leading-snug text-white">{nowLabel}</span> : null}
            </dt>
            <dd className="shrink-0 text-right font-bold text-sindoor-dark">{r.end ? formatRange(r.start, r.end) : formatClock(r.start)}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
