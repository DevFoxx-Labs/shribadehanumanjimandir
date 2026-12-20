import { cn } from "@/lib/utils";

/** Eyebrow + H2 (§3): centred eyebrow with gold hairlines, maroon H2, optional lead. */
export function SectionHeading({
  eyebrow,
  title,
  lead,
  align = "center",
  as: Tag = "h2",
  id,
}: {
  eyebrow: string;
  title: string;
  lead?: string;
  align?: "center" | "start";
  as?: "h1" | "h2";
  id?: string;
}) {
  const start = align === "start";
  return (
    <div className={start ? "text-left" : "text-center"}>
      <p className={cn("rd-eyebrow text-[12px] font-semibold text-sindoor sm:text-[13px]", start && "justify-start before:hidden")}>{eyebrow}</p>
      <Tag id={id} className={cn("mt-2 font-head text-[26px] font-bold leading-[1.3] text-maroon sm:text-[40px] sm:leading-[1.25]", Tag === "h1" && "sm:text-[44px] sm:leading-[1.2]")}>
        {title}
      </Tag>
      {lead ? <p className={cn("mt-3.5 max-w-[760px] text-[16px] leading-[1.7] text-rd-ink-2 sm:text-[17.5px] sm:leading-[1.75]", !start && "mx-auto")}>{lead}</p> : null}
    </div>
  );
}
