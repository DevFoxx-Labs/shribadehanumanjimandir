import { cn } from "@/lib/utils";

export type ReaderMode = "meaning" | "text" | "english";

/**
 * VerseCard (§3): numbered sindoor circle on the left edge, type label (दोहा/चौपाई), verse
 * centred in the sacred face, dashed divider, then "अर्थ:". The active verse gets a 2 px
 * marigold border, a soft ring and a highlighter. `night` = reading night mode.
 */
export function VerseCard({
  n,
  kind,
  lines,
  meaning,
  meaningLabel,
  active = false,
  activeLabel,
  mode = "meaning",
  night = false,
  compact = false,
}: {
  n: number;
  kind: string;
  lines: readonly string[];
  meaning?: string;
  meaningLabel: string;
  active?: boolean;
  activeLabel?: string;
  mode?: ReaderMode;
  night?: boolean;
  compact?: boolean;
}) {
  return (
    <article
      aria-current={active ? "true" : undefined}
      className={cn(
        "relative rounded-[18px] border shadow-rd-card",
        compact ? "p-4" : "px-5 py-6 sm:px-[30px] sm:py-7",
        night ? "border-white/10 bg-[#24130a]" : "border-rd-line bg-paper",
        active && "border-2 border-marigold shadow-[0_0_0_6px_rgb(246_177_60/0.15)]",
      )}
    >
      {!compact ? (
        <span aria-hidden className="absolute -left-3.5 top-6 flex size-[30px] items-center justify-center rounded-full bg-sindoor text-[13px] font-bold text-white shadow-[0_0_0_4px_var(--color-cream)]">
          {n}
        </span>
      ) : null}
      <p className={cn("mb-2 text-[12.5px] font-semibold text-sindoor", !compact && "pl-2 sm:pl-0")}>
        {kind}
        {compact ? ` ${n}` : ""}
        {active && activeLabel ? ` · ${activeLabel}` : ""}
      </p>
      <p lang="hi" className={cn("text-center font-sacred leading-[1.7]", compact ? "text-[20px]" : "text-[20px] sm:text-[27px] sm:leading-[1.75]", night ? "text-on-dark-head" : "text-maroon-dark")}>
        {lines.map((line, i) => (
          <span key={i} className="block">
            <span className={active ? "rd-highlight" : undefined}>{line}</span>
          </span>
        ))}
      </p>
      {mode !== "text" && meaning ? (
        <p className={cn("mt-3.5 border-t border-dashed pt-3.5 leading-[1.75]", compact ? "text-[13.5px]" : "text-[15px] sm:text-[16.5px]", night ? "border-white/15 text-on-dark" : "border-rd-line text-rd-ink-2")}>
          <b className={cn("font-semibold", night ? "text-on-dark-head" : "text-rd-ink")}>{meaningLabel}</b> {meaning}
        </p>
      ) : null}
    </article>
  );
}
