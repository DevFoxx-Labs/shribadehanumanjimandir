import { Airplane01Icon, Bus01Icon, Car01Icon, Location01Icon, Navigation03Icon, Train01Icon } from "@hugeicons/core-free-icons";
import type { IconSvgElement } from "@hugeicons/react";
import { Icon } from "@/components/icon";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const reachIcons: Record<string, IconSvgElement> = { train: Train01Icon, plane: Airplane01Icon, bus: Bus01Icon, car: Car01Icon };

/**
 * MapCard (§3): map area with a sindoor pin label and an "open in Google Maps" button.
 * Privacy/CSP: no Google iframe on page load (it sets cookies and is a third-party request).
 * This is a static map facade; the link opens Google Maps in a new tab. A click-to-load embed
 * (CSP frame-src + Cookie Policy entry) is an M2 decision — see docs/known-gaps.md.
 */
export function MapCard({ pinLabel, openLabel, note, mapsUrl, notSet }: { pinLabel: string; openLabel: string; note: string; mapsUrl: string | null; notSet: string }) {
  return (
    <div>
      <div className="relative h-[260px] overflow-hidden rounded-[18px] border border-rd-line bg-[#efe3cc] sm:h-[360px]">
        {/* Stylised streets + river, pure CSS (no image or third-party request). */}
        <div aria-hidden className="absolute inset-x-0 bottom-0 h-[34%] bg-[#9cc0d6] [clip-path:polygon(0_30%,25%_12%,50%_26%,75%_8%,100%_18%,100%_100%,0_100%)]" />
        <div aria-hidden className="absolute bottom-[30%] left-[52%] top-0 w-6 -translate-x-1/2 rounded-b-full bg-[#9cc0d6]" />
        <div aria-hidden className="absolute inset-x-0 top-[33%] h-1.5 bg-white" />
        <div aria-hidden className="absolute inset-y-0 left-[30%] w-1.5 bg-white" />
        <div aria-hidden className="absolute inset-y-0 left-[75%] w-1.5 bg-white" />
        <div aria-hidden className="absolute inset-x-0 top-[16%] h-[3px] bg-[#f6e9d2]" />
        <div aria-hidden className="absolute inset-x-0 top-[50%] h-[3px] bg-[#f6e9d2]" />
        <span className="absolute left-[52%] top-[44%] flex -translate-x-1/2 -translate-y-full items-center gap-1.5 rounded-[12px] bg-sindoor px-3 py-2 text-[14px] font-semibold text-white shadow-[0_10px_20px_-8px_rgb(0_0_0/0.4)] after:absolute after:-bottom-4 after:left-1/2 after:-translate-x-1/2 after:border-8 after:border-transparent after:border-t-sindoor">
          <Icon icon={Location01Icon} size={16} />
          {pinLabel}
        </span>
        {mapsUrl ? (
          <a href={mapsUrl} target="_blank" rel="noopener noreferrer" className={cn(buttonVariants({ size: "sm" }), "absolute bottom-4 left-4")}>
            <Icon icon={Navigation03Icon} size={14} />
            {openLabel}
          </a>
        ) : (
          <span aria-disabled="true" title={notSet} className={cn(buttonVariants({ size: "sm" }), "absolute bottom-4 left-4")}>
            <Icon icon={Navigation03Icon} size={14} />
            {openLabel}
          </span>
        )}
      </div>
      <p className="mt-2 text-[12.5px] text-rd-muted">{note}</p>
    </div>
  );
}

/** HowToReach (§3): list with icon tiles and distances, then rule chips. */
export function HowToReach({
  title,
  items,
  rulesTitle,
  rules,
}: {
  title: string;
  items: { id: string; icon: string; label: string; value: string }[];
  rulesTitle: string;
  rules: string[];
}) {
  return (
    <div className="rd-card p-[22px]">
      <h3 className="mb-2.5 font-head text-[20px] font-bold text-maroon sm:text-[22px]">{title}</h3>
      <ul>
        {items.map((it) => (
          <li key={it.id} className="flex items-center gap-3 border-b border-dashed border-rd-line py-[11px] text-[15px] font-medium last:border-0 sm:text-[15.5px]">
            <span className="flex size-[38px] shrink-0 items-center justify-center rounded-[10px] bg-cream-2 text-sindoor">
              <Icon icon={reachIcons[it.icon] ?? Car01Icon} size={18} />
            </span>
            {it.label}
            <b className="ml-auto text-right text-sindoor-dark">{it.value}</b>
          </li>
        ))}
      </ul>
      <h3 className="mt-4 font-head text-[19px] font-bold text-maroon">{rulesTitle}</h3>
      <ul className="mt-3.5 flex flex-wrap gap-2">
        {rules.map((r) => (
          <li key={r} className="rounded-full bg-cream-2 px-3 py-1.5 text-[13.5px] font-medium text-rd-ink-2">
            {r}
          </li>
        ))}
      </ul>
    </div>
  );
}
