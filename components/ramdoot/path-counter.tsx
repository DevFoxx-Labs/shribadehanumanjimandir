"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { Messages } from "@/messages/hi";

/** Goal presets from PAR-31: 7 (निवारण), 11 (शुभ), 100 (सत बार), 108 (महा सिद्धि). */
export const counterPresets = [7, 11, 100, 108] as const;

/**
 * PathCounter (§3, PAR-31): big "3 / 11", mala beads (filled = orange→maroon; a progress bar
 * above 21), "+ एक पाठ पूरा हुआ", optional goal presets. The count lives in memory only:
 * nothing is stored on the device, so no Cookie/Storage Policy entry is needed (DPDP rule).
 */
export function PathCounter({
  goal: initialGoal = 11,
  initial = 0,
  m,
  presets,
  goalLabel,
}: {
  goal?: number;
  initial?: number;
  m: Messages;
  /** Show goal chips; changing the goal resets the count. */
  presets?: readonly number[];
  goalLabel?: string;
}) {
  const [goal, setGoal] = useState(initialGoal);
  const [count, setCount] = useState(Math.min(initial, initialGoal));
  const done = count >= goal;
  return (
    <div className="rd-card p-5 text-center">
      <h3 className="font-head text-[18px] font-bold text-maroon">{m.counter.title}</h3>
      {presets ? (
        <div role="group" aria-label={goalLabel} className="mt-3 flex justify-center gap-1.5">
          {presets.map((p) => (
            <button
              key={p}
              type="button"
              aria-pressed={p === goal}
              onClick={() => {
                setGoal(p);
                setCount(0);
              }}
              className={cn(
                "min-h-11 min-w-11 rounded-full border px-3 text-[14px] font-semibold tabular-nums transition-colors sm:min-h-9",
                p === goal ? "border-sindoor bg-sindoor text-white" : "border-rd-line bg-white text-rd-ink-2 hover:bg-cream-2",
              )}
            >
              {p}
            </button>
          ))}
        </div>
      ) : null}
      <p className="mt-3 font-head text-[56px] font-bold leading-none text-sindoor-dark tabular-nums" aria-live="polite">
        {count} / {goal}
      </p>
      <small className="mt-1.5 block text-[13px] font-medium text-rd-muted">{m.counter.done}</small>
      {goal <= 21 ? (
        <div aria-hidden className="mx-auto my-3.5 flex max-w-[260px] flex-wrap justify-center gap-1.5">
          {Array.from({ length: goal }, (_, i) => (
            <i
              key={i}
              className={cn(
                "size-4 rounded-full transition-colors duration-300",
                i < count ? "bg-[radial-gradient(circle_at_35%_35%,#f6b13c,#b23d10)]" : "bg-rd-line",
              )}
            />
          ))}
        </div>
      ) : (
        <div aria-hidden className="mx-auto my-4 h-3 max-w-[260px] overflow-hidden rounded-full bg-rd-line">
          <div className="h-full rounded-full bg-linear-to-r from-marigold to-sindoor-dark transition-[width] duration-300" style={{ width: `${(count / goal) * 100}%` }} />
        </div>
      )}
      {done ? (
        <Button variant="outline" size="lg" className="w-full" onClick={() => setCount(0)}>
          {m.counter.reset}
        </Button>
      ) : (
        <Button size="lg" className="w-full" onClick={() => setCount((c) => Math.min(goal, c + 1))}>
          {m.counter.add}
        </Button>
      )}
      <p className="mt-2.5 text-[12.5px] text-rd-muted">{m.counter.note}</p>
    </div>
  );
}
