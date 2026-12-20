"use client";

import { formatIstTime, formatLongDate } from "@/lib/format";
import type { Locale } from "@/lib/i18n";
import { useNow } from "@/lib/use-now";

/** TopStrip (§3): 34 px maroon gradient bar, message + live IST date/time pill. */
export function TopStrip({ locale, jai, message }: { locale: Locale; jai: string; message: string }) {
  const now = useNow();
  return (
    <div className="h-[34px] overflow-hidden bg-linear-to-r from-maroon-dark to-maroon text-[13.5px] font-medium text-[#f8e3c4]">
      <div className="mx-auto flex h-full max-w-[1200px] items-center justify-between gap-4 px-4 xl:px-0">
        <p className="min-w-0 truncate">
          <span aria-hidden>🙏 </span>
          <b className="font-semibold text-marigold">{jai}</b> · {message}
        </p>
        {/* Fixed min-width so the pill does not shift layout when the time appears. */}
        <span className="hidden min-w-[13.5rem] shrink-0 rounded-full bg-white/10 px-2.5 py-[3px] text-center text-[12.5px] sm:inline-block" suppressHydrationWarning>
          {now ? `${formatLongDate(now, locale)} · ${formatIstTime(now)}` : " "}
        </span>
      </div>
    </div>
  );
}
