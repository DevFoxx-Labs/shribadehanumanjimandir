import type { ReactNode } from "react";

/** Ticker (§3): 44 px saffron→marigold band, maroon label pill, notices separated by ✦. Pauses on hover; static under reduced motion. */
export function Ticker({ label, notices }: { label: string; notices: string[] }) {
  const items = (hidden: boolean) =>
    notices.map((n, i) => (
      <span key={`${hidden ? "b" : "a"}${i}`} aria-hidden={hidden || undefined} className="flex shrink-0 items-center gap-2.5 pr-8">
        <span aria-hidden className="text-maroon">✦</span>
        {n}
      </span>
    ));
  return (
    <section aria-label={label} className="rd-ticker bg-linear-to-r from-marigold to-saffron text-[14px] font-medium text-[#3a1a0e] sm:text-[15px]">
      <div className="mx-auto flex h-11 max-w-[1200px] items-center gap-4 overflow-hidden px-4 xl:px-0">
        <b className="z-10 shrink-0 rounded-full bg-maroon px-3 py-1 text-[13px] font-semibold text-on-dark-head">{label}</b>
        <div className="min-w-0 flex-1 overflow-hidden" tabIndex={0}>
          <div className="rd-ticker-track flex w-max animate-ticker whitespace-nowrap">
            {items(false)}
            {items(true)}
          </div>
        </div>
      </div>
    </section>
  );
}

/** StatsBand (§3): brown band, 4 equal cells with thin dividers. */
export function StatsBand({ stats }: { stats: { value: string; label: string }[] }) {
  return (
    <section className="bg-brown text-on-dark-head">
      <dl className="mx-auto grid max-w-[1200px] grid-cols-2 sm:grid-cols-4">
        {stats.map((s, i) => (
          <div
            key={i}
            className="flex flex-col-reverse border-on-dark-head/12 px-3 py-5 text-center sm:border-r sm:px-6 sm:py-[26px] sm:last:border-r-0 max-sm:odd:border-r max-sm:[&:nth-child(-n+2)]:border-b"
          >
            <dt className="text-[13px] text-on-dark-muted sm:text-[14px]">{s.label}</dt>
            <dd className="font-head text-[26px] font-bold leading-tight sm:text-[36px]">{s.value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

/** MantraStrip (§3): maroon band, centred mantra in the sacred face + a small explanation. */
export function MantraStrip({ mantra, note, rounded = false }: { mantra: string; note?: string; rounded?: boolean }) {
  return (
    <div className={rounded ? "rounded-[14px] bg-maroon px-3 py-3 text-center" : "bg-maroon px-4 py-[18px] text-center"}>
      <p className="text-on-dark-head">
        <span lang="hi" className="font-sacred text-[20px] sm:text-[26px]">{mantra}</span>
        {note ? <small className="mt-1 block text-[14px] text-[#e9c9a2] sm:ml-2.5 sm:mt-0 sm:inline sm:text-[15px]">{note}</small> : null}
      </p>
    </div>
  );
}

/** Section wrapper: 1200 px container, 72 / 40 px vertical rhythm (§2.3). */
export function Section({ children, id, className = "" }: { children: ReactNode; id?: string; className?: string }) {
  return (
    <section id={id} className={`py-10 sm:py-[72px] ${className}`}>
      <div className="mx-auto max-w-[1200px] px-4 xl:px-0">{children}</div>
    </section>
  );
}
