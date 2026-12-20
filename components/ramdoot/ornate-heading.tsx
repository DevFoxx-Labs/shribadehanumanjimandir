import { cn } from "@/lib/utils";

/**
 * Centred section title with gold flourishes (home design): ✦ hairline · title · hairline ✦,
 * optional lead. `tone="dark"` for maroon bands.
 */
export function OrnateHeading({
  id,
  title,
  lead,
  tone = "light",
  align = "center",
}: {
  id?: string;
  title: string;
  lead?: string;
  tone?: "light" | "dark";
  align?: "center" | "start";
}) {
  const dark = tone === "dark";
  const start = align === "start";
  const rule = cn("h-px w-8 sm:w-14", dark ? "from-transparent to-gold-light" : "from-transparent to-gold");
  return (
    <div className={start ? "text-left" : "text-center"}>
      <div className={cn("flex items-center gap-3", start ? "justify-start" : "justify-center")}>
        {start ? null : (
          <span aria-hidden className="flex items-center gap-1.5">
            <span className={cn("text-[11px]", dark ? "text-gold-light" : "text-gold")}>✦</span>
            <span className={cn(rule, "bg-linear-to-r")} />
          </span>
        )}
        <h2 id={id} className={cn("font-head text-[25px] font-bold leading-[1.3] sm:text-[32px]", dark ? "text-on-dark-head" : "text-maroon")}>
          {title}
        </h2>
        <span aria-hidden className="flex items-center gap-1.5">
          <span className={cn(rule, "bg-linear-to-l")} />
          <span className={cn("text-[11px]", dark ? "text-gold-light" : "text-gold")}>✦</span>
        </span>
      </div>
      {lead ? (
        <p className={cn("mt-2.5 max-w-[680px] text-[15.5px] leading-[1.7] sm:text-[16.5px]", dark ? "text-on-dark" : "text-rd-ink-2", !start && "mx-auto")}>{lead}</p>
      ) : null}
    </div>
  );
}
