import type { IconSvgElement } from "@hugeicons/react";
import type { ReactNode } from "react";
import { Icon } from "@/components/icon";
import { cn } from "@/lib/utils";

/**
 * Small building blocks shared by the inner pages (owner's page designs 2026-12-20).
 */

/** In-page section links (chips), e.g. "Timings · Location · How to reach". Plain anchors, no JS. */
export function SectionNav({ label, items }: { label: string; items: { id: string; label: string; icon: IconSvgElement }[] }) {
  return (
    <nav aria-label={label} className="mx-auto max-w-[1180px] px-4 pt-4 xl:px-0">
      <ul className="flex gap-2 overflow-x-auto pb-2 [scrollbar-width:thin] sm:flex-wrap sm:justify-center sm:overflow-visible">
        {items.map((it) => (
          <li key={it.id} className="shrink-0">
            <a
              href={`#${it.id}`}
              className="inline-flex min-h-11 items-center gap-2 rounded-full border border-rd-line bg-paper px-4 text-[14.5px] font-semibold text-rd-ink shadow-rd-card transition-colors hover:border-gold hover:text-sindoor-dark"
            >
              <Icon icon={it.icon} size={18} className="text-sindoor-dark" />
              {it.label}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** Card with a maroon title bar and icon (Visitor Guide panels). `id` makes it an anchor target. */
export function PanelCard({ id, icon, title, children, className }: { id?: string; icon: IconSvgElement; title: string; children: ReactNode; className?: string }) {
  const headingId = id ? `${id}-title` : undefined;
  return (
    <section id={id} aria-labelledby={headingId} className={cn("rd-card scroll-mt-24 overflow-hidden", className)}>
      <h2 id={headingId} className="flex items-center gap-3 bg-linear-to-r from-maroon to-maroon-dark px-5 py-3 font-head text-[19px] font-bold text-on-dark-head sm:text-[21px]">
        <Icon icon={icon} size={22} className="text-marigold" />
        {title}
      </h2>
      <div className="p-5 text-[15.5px] leading-[1.65] text-rd-ink-2">{children}</div>
    </section>
  );
}

/** Ticked list (✓ in a saffron circle). */
export function TickList({ items, tone = "tick" }: { items: string[]; tone?: "tick" | "cross" }) {
  return (
    <ul className="grid gap-2">
      {items.map((t) => (
        <li key={t} className="flex gap-2.5">
          <span
            aria-hidden
            className={cn(
              "mt-[3px] flex size-[18px] shrink-0 items-center justify-center rounded-full text-[11px] font-bold text-white",
              tone === "tick" ? "bg-saffron" : "bg-sindoor-dark",
            )}
          >
            {tone === "tick" ? "✓" : "✕"}
          </span>
          <span>{t}</span>
        </li>
      ))}
    </ul>
  );
}

/** Closing maroon band with a title, line and one action (link or anchor passed as children). */
export function CtaBand({ icon, title, lead, children }: { icon: IconSvgElement; title: string; lead: string; children: ReactNode }) {
  return (
    <section className="mx-auto max-w-[1180px] px-4 py-14 sm:py-16 xl:px-0">
      <div className="flex flex-col items-center gap-5 rounded-[26px] border border-gold/50 bg-linear-to-r from-maroon-dark via-maroon to-maroon-dark px-6 py-8 text-center text-on-dark shadow-rd-card sm:flex-row sm:text-left lg:px-10">
        <span className="flex size-14 shrink-0 items-center justify-center rounded-full bg-white/10 text-marigold ring-1 ring-gold/50">
          <Icon icon={icon} size={28} />
        </span>
        <div className="flex-1">
          <h2 className="font-head text-[22px] font-bold text-on-dark-head sm:text-[26px]">{title}</h2>
          <p className="mt-1 text-[15.5px] leading-[1.6]">{lead}</p>
        </div>
        {children}
      </div>
    </section>
  );
}

/** "॥ जय श्री हनुमान ॥" closing line above the footer. */
export function Invocation({ text }: { text: string }) {
  return (
    <p lang="hi" className="pb-10 text-center font-sacred text-[22px] text-sindoor-dark sm:text-[26px]">
      {text}
    </p>
  );
}
