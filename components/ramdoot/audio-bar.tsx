"use client";

import { DashboardSpeed02Icon, PauseIcon, PlayIcon, RepeatIcon } from "@hugeicons/core-free-icons";
import { useState } from "react";
import { Icon } from "@/components/icon";
import { cn } from "@/lib/utils";
import type { Messages } from "@/messages/hi";

/**
 * AudioBar (§3): brown rounded bar — marigold play/pause, title, verse position, time,
 * progress, repeat count (11×) and speed. `docked` = mobile, above the tab bar.
 * M1 has no audio file (owned/licensed recordings only, PRD §1.6) — the controls show
 * state only; M6 wires the <audio> element + Media Session API.
 */
export function AudioBar({
  title,
  position,
  elapsed,
  duration,
  progress,
  repeat,
  m,
  docked = false,
}: {
  title: string;
  position: string;
  elapsed: string;
  duration: string;
  progress: number;
  repeat: number;
  m: Messages;
  docked?: boolean;
}) {
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  return (
    <div className={cn("flex items-center gap-3 bg-brown text-on-dark-head sm:gap-4", docked ? "rounded-2xl px-3 py-2.5" : "rounded-[18px] px-4 py-3.5 sm:px-[18px]")}>
      <button
        type="button"
        onClick={() => setPlaying((p) => !p)}
        aria-pressed={playing}
        aria-label={playing ? m.audio.pause : m.audio.play}
        className={cn("flex shrink-0 items-center justify-center rounded-full bg-marigold text-brown transition-transform active:scale-95", docked ? "size-10" : "size-12")}
      >
        <Icon icon={playing ? PauseIcon : PlayIcon} size={docked ? 18 : 20} strokeWidth={2.2} />
      </button>
      <div className="min-w-0 flex-1">
        <b className="block truncate text-[14px] font-semibold sm:text-[15px]">{title}</b>
        <small className="block truncate text-[12.5px] text-on-dark-muted">
          {position} · {elapsed} / {duration}
        </small>
        <div className="mt-2 h-1 rounded bg-on-dark-head/20" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progress * 100)} aria-label={title}>
          <i className="block h-1 rounded bg-marigold" style={{ width: `${progress * 100}%` }} />
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-2.5 text-[13px] font-medium">
        <span className="flex items-center gap-1" title={`${repeat} ${m.audio.repeat}`}>
          <Icon icon={RepeatIcon} size={17} />
          <span className={docked ? "sr-only" : undefined}>
            {repeat} {m.audio.repeat}
          </span>
        </span>
        {!docked ? (
          <button
            type="button"
            onClick={() => setSpeed((s) => (s >= 1.5 ? 0.75 : s + 0.25))}
            aria-label={`${m.audio.speed} ${speed}×`}
            className="flex min-h-9 items-center gap-1 rounded-full px-2 hover:bg-white/10"
          >
            <Icon icon={DashboardSpeed02Icon} size={17} />
            {speed}×
          </button>
        ) : null}
      </div>
    </div>
  );
}
