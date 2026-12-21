import { SquareLock02Icon, Video01Icon } from "@hugeicons/core-free-icons";
import type { ReactNode } from "react";
import { Icon } from "@/components/icon";
import { Button } from "@/components/ui/button";
import type { Messages } from "@/messages/hi";

/**
 * BookingSummary (§3): sticky card — rows, total (maroon 22 px, top rule), payment chips,
 * pay button with a lock, the proof promise (tulsi) and a cream trust box.
 * Display only: amounts shown here are never sent as the price — the server computes it (M7).
 * The pay button stays disabled while FEATURE_SEVA_BOOKING is off (fail closed).
 * A real seva page passes its own `proof` promise (the seva's proof type and SLA), `notes`
 * (the cancellation rule shown before payment) and `actions` (टोकरी में जोड़ें · अभी भुगतान करें).
 */
export function BookingSummary({
  rows,
  total,
  m,
  trust,
  enabled,
  proof,
  notes,
  actions,
}: {
  rows: { label: string; value: string }[];
  total: string;
  m: Messages;
  trust: { name: string; regNo: string; has80G: boolean };
  enabled: boolean;
  proof?: string;
  notes?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <aside className="rd-card p-[22px] lg:sticky lg:top-5" aria-label={m.booking.summary}>
      <h3 className="mb-3 font-head text-[22px] font-bold text-maroon">{m.booking.summary}</h3>
      <dl>
        {rows.map((r) => (
          <div key={r.label} className="flex justify-between gap-3 py-[9px] text-[15px] font-medium text-rd-ink-2">
            <dt>{r.label}</dt>
            <dd className="text-right font-bold text-rd-ink">{r.value}</dd>
          </div>
        ))}
        <div className="mt-2 flex justify-between border-t-[1.5px] border-maroon pt-3 text-[22px] font-bold text-maroon">
          <dt className="font-head">{m.booking.total}</dt>
          <dd>{total}</dd>
        </div>
      </dl>
      <ul className="my-3.5 flex flex-wrap gap-1.5" aria-label="UPI, Card, NetBanking, Wallet">
        {["UPI", "Card", "NetBanking", "Wallet"].map((p) => (
          <li key={p} lang="en" className="rounded-lg border border-rd-line bg-white px-2.5 py-1 text-[12.5px] font-semibold">
            {p}
          </li>
        ))}
      </ul>
      {actions ?? (
        <Button size="lg" className="w-full" disabled={!enabled} aria-describedby={enabled ? undefined : "booking-off"}>
          <Icon icon={SquareLock02Icon} size={18} />
          {total} {m.booking.pay}
        </Button>
      )}
      {!enabled ? (
        <p id="booking-off" className="mt-2 text-[13px] font-medium text-rd-muted">
          {m.booking.disabled}
        </p>
      ) : null}
      <p className="mt-3 flex items-center gap-2.5 text-[14px] font-medium text-tulsi">
        <Icon icon={Video01Icon} size={18} />
        {proof ?? m.booking.proof}
      </p>
      {notes ? <div className="mt-3 text-[13.5px] leading-[1.6] text-rd-ink-2">{notes}</div> : null}
      <div className="mt-3.5 rounded-[12px] bg-cream-2 px-3.5 py-3 text-[13.5px] leading-[1.6] text-rd-ink-2">
        <b className="text-rd-ink">{m.booking.operator}:</b> {trust.name} · {m.booking.regNo} {trust.regNo}
        {trust.has80G ? <> · {m.booking.eightyG}</> : null}
        <br />
        {m.booking.pujari}
      </div>
    </aside>
  );
}
