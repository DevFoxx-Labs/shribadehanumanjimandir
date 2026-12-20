import { Flag02Icon } from "@hugeicons/core-free-icons";
import Link from "next/link";
import { Icon } from "@/components/icon";
import { localePath, type Locale } from "@/lib/i18n";
import { brand } from "@/lib/site";
import { cn } from "@/lib/utils";

/** Circular sindoor disc with the dhwaja (BRAND_GUIDE §2). Placeholder until the final logo file exists. */
export function FlagMark({ size = 48, ring = true, className }: { size?: number; ring?: boolean; className?: string }) {
  return (
    <span
      aria-hidden
      className={cn("rd-mark-gradient inline-flex shrink-0 items-center justify-center rounded-full text-[#fff1c9]", ring && "shadow-[0_0_0_3px_#fff,0_0_0_4px_var(--color-gold-light)]", className)}
      style={{ width: size, height: size }}
    >
      <Icon icon={Flag02Icon} size={Math.round(size * 0.52)} strokeWidth={2} />
    </span>
  );
}

/** Horizontal lockup: mark + name + tagline. `tone="dark"` = reverse version for brown/maroon. */
export function BrandLockup({
  locale,
  tone = "light",
  compact = false,
  short = false,
}: {
  locale: Locale;
  tone?: "light" | "dark";
  compact?: boolean;
  short?: boolean;
}) {
  return (
    <Link href={localePath(locale, "/")} className="flex min-w-0 items-center gap-3" aria-label={`${brand.name[locale]} — ${locale === "hi" ? "होम" : "home"}`}>
      <FlagMark size={compact ? 40 : 48} ring={!compact} />
      <span className="min-w-0">
        <span className={cn("block font-head font-bold leading-tight", compact ? "truncate text-[17px] sm:text-[20px]" : "text-[20px] sm:text-[22px]", tone === "dark" ? "text-on-dark-head" : "text-maroon")}>
          {brand.name[locale]}
        </span>
        <span className={cn("mt-0.5 block font-medium", compact ? "truncate text-[11.5px] sm:text-[12.5px]" : "text-[12.5px]", tone === "dark" ? "text-on-dark-muted" : "text-rd-muted")}>
          {short ? brand.shortTagline[locale] : brand.tagline[locale]}
        </span>
      </span>
    </Link>
  );
}
