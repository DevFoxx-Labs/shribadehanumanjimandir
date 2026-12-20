"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { Messages } from "@/messages/hi";

/**
 * PathCounter (§3): big "3 / 11", mala beads (filled = orange→maroon), "+ एक पाठ पूरा हुआ".
 * M1 keeps the count in memory only. Saving it on the device (PATH-04) needs a Cookie/Storage
 * Policy entry first (DPDP rule: every storage key listed) — done with the path page in M4.
 */
export function PathCounter({ goal = 11, initial = 0, m }: { goal?: number; initial?: number; m: Messages }) {
  const [count, setCount] = useState(Math.min(initial, goal));
  const done = count >= goal;
  return (
    <div className="rd-card p-5 text-center">
      <h3 className="font-head text-[18px] font-bold text-maroon">{m.counter.title}</h3>
      <p className="mt-1 font-head text-[56px] font-bold leading-none text-sindoor-dark tabular-nums" aria-live="polite">
        {count} / {goal}
      </p>
      <small className="mt-1.5 block text-[13px] font-medium text-rd-muted">{m.counter.done}</small>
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
