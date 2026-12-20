"use client";

import { RadioGroup } from "radix-ui";
import { cn } from "@/lib/utils";

export type PackageOption = { id: string; title: string; body: string; price: string; popular?: string };

/**
 * PackageSelector (§3): 3 selectable cards (Radix RadioGroup — arrow keys, one tab stop).
 * Selected = sindoor border + peach bg + soft ring; radio dot top-right; "लोकप्रिय" tag.
 * The displayed price is for the user only — the server recomputes every amount (M7).
 */
export function PackageSelector({
  options,
  value,
  onValueChange,
  label,
}: {
  options: PackageOption[];
  value: string;
  onValueChange: (id: string) => void;
  label: string;
}) {
  return (
    <RadioGroup.Root aria-label={label} value={value} onValueChange={onValueChange} className="grid gap-3 pt-2 md:grid-cols-3">
      {options.map((o) => (
        <RadioGroup.Item
          key={o.id}
          value={o.id}
          className={cn(
            "group relative flex flex-col items-start rounded-[14px] border-[1.5px] border-rd-line bg-white p-4 text-left transition-[border-color,background-color,box-shadow] duration-200",
            "data-[state=checked]:border-sindoor data-[state=checked]:bg-peach data-[state=checked]:shadow-[0_0_0_4px_rgb(217_83_30/0.12)]",
            "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sindoor",
          )}
        >
          {o.popular ? <span className="absolute -top-2.5 left-3.5 rounded-full bg-tulsi px-2 py-0.5 text-[11px] font-semibold text-white">{o.popular}</span> : null}
          <span aria-hidden className="absolute right-3.5 top-3.5 size-5 rounded-full border-2 border-[#c9b79f] bg-white group-data-[state=checked]:border-[6px] group-data-[state=checked]:border-sindoor" />
          <b className="pr-7 font-head text-[18px] font-bold leading-snug text-maroon">{o.title}</b>
          <small className="mb-2.5 mt-1.5 block text-[13.5px] leading-normal text-rd-ink-2">{o.body}</small>
          <span className="mt-auto text-[22px] font-bold text-rd-ink">{o.price}</span>
        </RadioGroup.Item>
      ))}
    </RadioGroup.Root>
  );
}
