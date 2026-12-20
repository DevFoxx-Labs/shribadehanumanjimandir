import Link from "next/link";
import { localePath, type Locale } from "@/lib/i18n";
import { cn } from "@/lib/utils";

/** EN / हिन्दी segmented toggle (GLB-05): links to the same page in the other language. No JS. */
export function LanguageToggle({ locale, path, label }: { locale: Locale; path: string; label: string }) {
  const items: { l: Locale; text: string }[] = [
    { l: "en", text: "EN" },
    { l: "hi", text: "हिन्दी" },
  ];
  return (
    <nav aria-label={label} className="flex overflow-hidden rounded-full border border-rd-line bg-paper text-[12.5px] font-semibold">
      {items.map(({ l, text }) => {
        const on = l === locale;
        return (
          <Link
            key={l}
            href={localePath(l, path)}
            hrefLang={l === "hi" ? "hi-IN" : "en-IN"}
            lang={l}
            aria-current={on ? "true" : undefined}
            className={cn("flex min-h-8 items-center px-2.5 py-1.5 transition-colors", on ? "bg-sindoor text-white" : "text-rd-ink-2 hover:bg-cream-2")}
          >
            {text}
          </Link>
        );
      })}
    </nav>
  );
}
