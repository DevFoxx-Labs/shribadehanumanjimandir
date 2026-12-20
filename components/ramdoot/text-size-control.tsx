"use client";

import { useSyncExternalStore } from "react";
import { TEXT_SIZE_KEY } from "@/lib/text-size";
import { cn } from "@/lib/utils";

const sizes = ["md", "lg", "xl"] as const;
type Size = (typeof sizes)[number];

/** The size lives on <html>: it survives client-side navigation (the root layout never re-renders). */
const root = () => document.documentElement;
const read = (): Size => {
  const v = root().dataset.textSize;
  return v === "lg" || v === "xl" ? v : "md";
};
const listeners = new Set<() => void>();
function subscribe(fn: () => void) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

function apply(size: Size) {
  const el = root();
  if (size === "md") delete el.dataset.textSize;
  else el.dataset.textSize = size;
  try {
    if (size === "md") localStorage.removeItem(TEXT_SIZE_KEY);
    else localStorage.setItem(TEXT_SIZE_KEY, size);
  } catch {
    // Storage blocked (private mode): the size still applies to this page.
  }
  listeners.forEach((fn) => fn());
}

/**
 * TextSizeControl (DESIGN §7, Plan B9): A− / A+ for the whole page (three steps, `zoom` on
 * <main> in globals.css so px-based type scales and reflows). The choice is remembered on this
 * device only (`rd-text-size`), and reset by going back to the normal size.
 */
export function TextSizeControl({ label, smaller, larger, tone = "light" }: { label: string; smaller: string; larger: string; tone?: "light" | "dark" }) {
  const size = useSyncExternalStore(subscribe, read, () => "md" as Size);
  const i = sizes.indexOf(size);
  const btn = cn(
    "flex size-11 items-center justify-center rounded-full border text-[14px] font-semibold transition-colors disabled:opacity-40 sm:size-9",
    tone === "dark" ? "border-white/30 text-on-dark-head hover:bg-white/10" : "border-rd-line bg-white text-rd-ink-2 hover:bg-cream-2",
  );
  return (
    <div role="group" aria-label={label} className="flex items-center gap-1.5">
      <button type="button" className={btn} onClick={() => apply(sizes[i - 1])} disabled={i <= 0} aria-label={smaller}>
        A−
      </button>
      <button type="button" className={btn} onClick={() => apply(sizes[i + 1])} disabled={i >= sizes.length - 1} aria-label={larger}>
        A+
      </button>
    </div>
  );
}
