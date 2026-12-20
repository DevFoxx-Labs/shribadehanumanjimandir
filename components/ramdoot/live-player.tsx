"use client";

import { EyeIcon, Notification01Icon, Notification03Icon } from "@hugeicons/core-free-icons";
import { useState } from "react";
import { Art } from "@/components/ramdoot/art";
import { Icon } from "@/components/icon";
import { formatClock } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Messages } from "@/messages/hi";

/**
 * LivePlayer (§3, DARSHAN-03): 16:9 rounded video, red LIVE badge with a pulsing dot, viewer
 * pill, title + today's shringar line, then the aarti schedule with bell toggles.
 * M1: no stream (needs the temple's permission + a provider, PRD §1.5) — a still stands in
 * and the badge is hidden unless `live`. Reminder toggles are local state; real reminders
 * need opt-in consent recorded in the ledger (DPDP) and arrive with NOTIFY in M6.
 */
export function LivePlayer({
  title,
  shringar,
  viewers,
  live,
  schedule,
  currentId,
  m,
}: {
  title: string;
  shringar: string;
  viewers: string;
  live: boolean;
  schedule: { id: string; label: string; time: string }[];
  currentId?: string | null;
  m: Messages;
}) {
  const [bells, setBells] = useState<Record<string, boolean>>({});
  return (
    <div>
      <div className="relative">
        <Art tone="night" className="aspect-video w-full" />
        {live ? (
          <span className="absolute left-2.5 top-2.5 flex items-center gap-1.5 rounded-[5px] bg-[#e02424] px-2 py-0.5 text-[12px] font-bold text-white" lang="en">
            <span aria-hidden className="size-1.5 animate-live-dot rounded-full bg-white" />
            {m.live.badge}
          </span>
        ) : (
          <span className="absolute inset-x-3 bottom-3 rounded-full bg-black/45 px-3 py-1 text-center text-[12.5px] font-medium text-white">{m.live.offline}</span>
        )}
        {live ? (
          <span className="absolute right-2.5 top-2.5 flex items-center gap-1 rounded-[5px] bg-black/50 px-2 py-0.5 text-[12px] font-semibold text-white">
            <Icon icon={EyeIcon} size={14} />
            {viewers} {m.live.viewers}
          </span>
        ) : null}
      </div>
      <h3 className="mt-3 font-head text-[19px] font-bold text-maroon">{title}</h3>
      <p className="mb-2.5 text-[13.5px] text-rd-muted">
        {m.live.shringar}: {shringar}
      </p>
      <ul className="grid gap-1.5">
        {schedule.map((s) => {
          const on = !!bells[s.id];
          const current = s.id === currentId;
          return (
            <li key={s.id} className={cn("flex items-center justify-between gap-3 rounded-[12px] border border-rd-line bg-paper py-1.5 pl-3 pr-1.5 text-[14.5px] font-medium", current && "border-sindoor bg-peach")}>
              <span>
                {s.label}
                {current ? <span className="font-semibold text-sindoor-dark"> · {m.timings.now}</span> : null}
              </span>
              <b className="ml-auto text-sindoor-dark">{formatClock(s.time)}</b>
              <button
                type="button"
                aria-pressed={on}
                aria-label={`${on ? m.live.reminderOn : m.live.reminderOff}: ${s.label}`}
                onClick={() => setBells((b) => ({ ...b, [s.id]: !on }))}
                className={cn("flex size-11 items-center justify-center rounded-full transition-colors", on ? "bg-sindoor text-white" : "bg-cream-2 text-sindoor")}
              >
                <Icon icon={on ? Notification03Icon : Notification01Icon} size={17} />
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
