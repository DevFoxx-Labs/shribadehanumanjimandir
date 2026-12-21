import { ArrowLeft02Icon } from "@hugeicons/core-free-icons";
import type { IconSvgElement } from "@hugeicons/react";
import Link from "next/link";
import type { ReactNode } from "react";
import { Icon } from "@/components/icon";
import { cn } from "@/lib/utils";

/**
 * Staff admin building blocks (Plan C4): mobile-first, big touch targets, Hindi first with
 * English after a "·". Light theme from the same tokens as the public site.
 */
export function AdminScreen({ title, back = true, children }: { title: string; back?: boolean; children: ReactNode }) {
  return (
    <div className="mx-auto w-full max-w-[720px] px-4 pb-16 pt-5">
      {back ? (
        <Link href="/admin" className="inline-flex min-h-11 items-center gap-1.5 text-[15px] font-semibold text-sindoor-dark">
          <Icon icon={ArrowLeft02Icon} size={18} />
          डैशबोर्ड · Dashboard
        </Link>
      ) : null}
      <h1 className="mt-2 font-head text-[26px] font-bold text-maroon sm:text-[30px]">{title}</h1>
      <div className="mt-5 grid gap-5">{children}</div>
    </div>
  );
}

export function Panel({ title, children, className }: { title?: string; children: ReactNode; className?: string }) {
  return (
    <section className={cn("rd-card p-4 sm:p-5", className)}>
      {title ? <h2 className="mb-3 font-head text-[19px] font-bold text-maroon">{title}</h2> : null}
      {children}
    </section>
  );
}

export function Tile({ href, icon, title, lead, alert = false }: { href: string; icon: IconSvgElement; title: string; lead: string; alert?: boolean }) {
  return (
    <Link href={href} className={cn("rd-card flex min-h-24 items-center gap-4 p-4 transition-colors hover:border-gold", alert && "border-2 border-[#c0392b] bg-[#fdecea]")}>
      <span aria-hidden className="grid size-12 shrink-0 place-items-center rounded-full bg-cream-2 text-sindoor-dark">
        <Icon icon={icon} size={24} />
      </span>
      <span>
        <span className="block font-head text-[19px] font-bold text-maroon">{title}</span>
        <span className={cn("block text-[14px] leading-snug", alert ? "font-semibold text-[#8a1f12]" : "text-rd-ink-2")}>{lead}</span>
      </span>
    </Link>
  );
}

export const inputClass = "min-h-12 w-full rounded-xl border border-rd-line bg-white px-3.5 text-[16px] text-rd-ink focus-visible:border-sindoor";

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="grid gap-1.5">
      <span className="text-[14.5px] font-semibold text-rd-ink">{label}</span>
      {children}
      {hint ? <span className="text-[13px] text-rd-muted">{hint}</span> : null}
    </label>
  );
}

export function NotAllowed() {
  return (
    <AdminScreen title="अनुमति नहीं · Not allowed">
      <Panel>
        <p className="text-[16px] text-rd-ink-2">आपकी भूमिका को यह काम करने की अनुमति नहीं है। · Your role can&apos;t do this.</p>
      </Panel>
    </AdminScreen>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="text-[15px] text-rd-muted">{children}</p>;
}

export function AdminLoading() {
  return <p className="mx-auto max-w-[720px] px-4 py-10 text-rd-muted">लोड हो रहा है… · Loading…</p>;
}
