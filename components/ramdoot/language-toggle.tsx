import Link from "next/link";
import { localePath, type Locale } from "@/lib/i18n";
import { cn } from "@/lib/utils";

/**
 * हिं / En segmented toggle (GLB-05): links to the same page in the other language. No JS.
 * `tone="dark"` = gold outline for the maroon header.
 */
export function LanguageToggle({ locale, path, label, tone = "light" }: { locale: Locale; path: string; label: string; tone?: "light" | "dark" }) {
  const dark = tone === "dark";
  const items: { l: Locale; text: string; full: string }[] = [
    { l: "hi", text: "हिं", full: "हिन्दी" },
    { l: "en", text: "En", full: "English" },
  ];
  return (
    <nav aria-label={label} className={cn("flex overflow-hidden rounded-full border text-[13px] font-semibold", dark ? "border-gold-light/70" : "border-rd-line bg-paper")}>
      {items.map(({ l, text, full }) => {
        const on = l === locale;
        return (
          <Link
            key={l}
            href={localePath(l, path)}
            hrefLang={l === "hi" ? "hi-IN" : "en-IN"}
            lang={l}
            aria-label={full}
            aria-current={on ? "true" : undefined}
            className={cn(
              "flex min-h-9 min-w-10 items-center justify-center px-2.5 transition-colors",
              on ? (dark ? "bg-marigold text-brown" : "bg-sindoor text-white") : dark ? "text-on-dark-head hover:bg-white/10" : "text-rd-ink-2 hover:bg-cream-2",
            )}
          >
            {text}
          </Link>
        );
      })}
    </nav>
  );
}
