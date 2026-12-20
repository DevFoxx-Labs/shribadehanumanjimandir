"use client";

import { Moon02Icon, Share08Icon, Sun03Icon } from "@hugeicons/core-free-icons";
import { ToggleGroup } from "radix-ui";
import { Icon } from "@/components/icon";
import { cn } from "@/lib/utils";
import type { Messages } from "@/messages/hi";
import type { ReaderMode } from "@/components/ramdoot/verse-card";

export type TextSize = "md" | "lg" | "xl";
const sizes: TextSize[] = ["md", "lg", "xl"];

/**
 * ReaderToolbar (§3): sticky — segmented mode (पाठ+अर्थ / केवल पाठ / English meaning),
 * A− / A+ (3 steps, §7), night mode, share (Web Share API; hidden where unsupported).
 */
export function ReaderToolbar({
  mode,
  onModeChange,
  size,
  onSizeChange,
  night,
  onNightChange,
  onShare,
  m,
  sticky = true,
}: {
  mode: ReaderMode;
  onModeChange: (mode: ReaderMode) => void;
  size: TextSize;
  onSizeChange: (size: TextSize) => void;
  night: boolean;
  onNightChange: (night: boolean) => void;
  onShare?: () => void;
  m: Messages;
  sticky?: boolean;
}) {
  const i = sizes.indexOf(size);
  const iconBtn =
    "flex size-11 items-center justify-center rounded-full border border-rd-line bg-white text-[13px] font-semibold text-rd-ink-2 transition-colors hover:bg-cream-2 disabled:opacity-40 sm:size-9";
  return (
    <div className={cn("z-20 flex flex-wrap items-center gap-2.5 rounded-[14px] border border-rd-line bg-paper px-3.5 py-2.5", sticky && "sticky top-0")}>
      <ToggleGroup.Root
        type="single"
        value={mode}
        onValueChange={(v) => v && onModeChange(v as ReaderMode)}
        aria-label={m.reader.withMeaning}
        className="flex overflow-hidden rounded-full border border-rd-line text-[13px] font-semibold"
      >
        {(
          [
            ["meaning", m.reader.withMeaning],
            ["text", m.reader.textOnly],
            ["english", m.reader.english],
          ] as const
        ).map(([value, label]) => (
          <ToggleGroup.Item
            key={value}
            value={value}
            lang={value === "english" ? "en" : undefined}
            className="min-h-9 px-3 py-[7px] text-rd-ink-2 transition-colors data-[state=on]:bg-maroon data-[state=on]:text-on-dark-head"
          >
            {label}
          </ToggleGroup.Item>
        ))}
      </ToggleGroup.Root>
      <div className="ml-auto flex items-center gap-2 text-[13px] font-semibold text-rd-ink-2">
        <span className="hidden sm:inline">{m.reader.textSize}</span>
        <button type="button" className={iconBtn} onClick={() => onSizeChange(sizes[i - 1])} disabled={i <= 0} aria-label={m.reader.smaller}>
          A−
        </button>
        <button type="button" className={iconBtn} onClick={() => onSizeChange(sizes[i + 1])} disabled={i >= sizes.length - 1} aria-label={m.reader.larger}>
          A+
        </button>
        <button type="button" className={iconBtn} onClick={() => onNightChange(!night)} aria-pressed={night} aria-label={m.reader.night}>
          <Icon icon={night ? Sun03Icon : Moon02Icon} size={17} />
        </button>
        {onShare ? (
          <button type="button" className={iconBtn} onClick={onShare} aria-label={m.reader.share}>
            <Icon icon={Share08Icon} size={17} />
          </button>
        ) : null}
      </div>
    </div>
  );
}
