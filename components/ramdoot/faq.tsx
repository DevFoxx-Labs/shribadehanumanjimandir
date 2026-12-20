import type { ReactNode } from "react";

/**
 * FAQ (§3): 2-column cards, question 600 17 px, +/− in sindoor, answer below.
 * Native <details> — accessible, no JS; `openFirst` opens the first card like the reference.
 * `more` is an optional follow-up (e.g. a link to the page with the details).
 */
export function Faq({ items, openFirst = true }: { items: { q: string; a: string; more?: ReactNode }[]; openFirst?: boolean }) {
  return (
    <div className="grid items-start gap-3.5 md:grid-cols-2">
      {items.map((it, i) => (
        <details key={it.q} open={openFirst && i === 0} className="group rd-card px-5 py-[18px]">
          <summary className="flex cursor-pointer list-none items-start justify-between gap-2.5 text-[16px] font-semibold text-rd-ink sm:text-[17px] [&::-webkit-details-marker]:hidden">
            {it.q}
            <span aria-hidden className="text-[22px] leading-none text-sindoor">
              <span className="group-open:hidden">+</span>
              <span className="hidden group-open:inline">−</span>
            </span>
          </summary>
          <p className="mt-2 text-[15px] leading-[1.6] text-rd-ink-2">{it.a}</p>
          {it.more ? <div className="mt-2">{it.more}</div> : null}
        </details>
      ))}
    </div>
  );
}
