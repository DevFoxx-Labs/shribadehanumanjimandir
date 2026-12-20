"use client";

import { Delete02Icon, MinusSignIcon, PlusSignIcon, ShoppingBasket01Icon } from "@hugeicons/core-free-icons";
import Link from "next/link";
import { useEffect, useState } from "react";
import { quoteAction, type QuoteResult } from "@/app/tokri/actions";
import { Icon } from "@/components/icon";
import { buttonVariants } from "@/components/ui/button";
import { basketText as t, documentLabel, kindLabel } from "@/content/commerce/text";
import { removeLine, setLineQty, useBasket, type BasketLine } from "@/lib/basket";
import type { Locale } from "@/lib/i18n";
import { formatPaise } from "@/lib/money";
import { cn } from "@/lib/utils";

const tile: Record<BasketLine["kind"], string> = { seva: "bg-sindoor text-white", prasad: "bg-marigold text-brown", daan: "bg-gold text-[#3a1a0e]" };

/** Prices come only from the server (quoteAction); the basket in storage holds choices, never amounts. */
export function useQuote(lines: readonly BasketLine[]) {
  const [quote, setQuote] = useState<{ key: string; result: QuoteResult } | null>(null);
  const key = JSON.stringify(lines);
  useEffect(() => {
    if (lines.length === 0) return;
    let live = true;
    const timer = setTimeout(() => {
      quoteAction(JSON.parse(key)).then((result) => live && setQuote({ key, result }));
    }, 250);
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [key, lines.length]);
  return quote?.key === key ? quote.result : null;
}

export function BasketView({ locale, checkoutHref }: { locale: Locale; checkoutHref: string }) {
  const lines = useBasket();
  const quote = useQuote(lines);

  if (lines.length === 0) {
    return (
      <div className="rd-card grid justify-items-center gap-3 p-8 text-center">
        <Icon icon={ShoppingBasket01Icon} size={36} className="text-sindoor-dark" />
        <p className="font-head text-[20px] font-bold text-maroon">{t.empty[locale]}</p>
        <p className="text-[15.5px] text-rd-ink-2">{t.emptyHint[locale]}</p>
      </div>
    );
  }

  const failedAt = quote && !quote.ok ? quote.position : undefined;
  const docs = [...new Set(lines.map((l) => l.kind))].map((k) => documentLabel[k][locale]);

  return (
    <div className="grid gap-5">
      <ul className="grid gap-3">
        {lines.map((line, i) => {
          const priced = quote?.ok ? quote.lines[i] : null;
          return (
            <li key={`${line.kind}-${line.ref}-${i}`} className={cn("rd-card flex flex-wrap items-center gap-3 p-4", failedAt === i && "ring-2 ring-sindoor")}>
              <span className={cn("flex size-11 shrink-0 items-center justify-center rounded-xl text-[13px] font-bold", tile[line.kind])}>{kindLabel[line.kind][locale]}</span>
              <div className="min-w-0 flex-1">
                <p className="font-semibold text-rd-ink">{priced ? (locale === "hi" ? priced.titleHi : priced.titleEn) : kindLabel[line.kind][locale]}</p>
                <p className="text-[14.5px] text-rd-ink-2">{failedAt === i ? t.unavailable[locale] : priced ? `${formatPaise(priced.unitPaise, locale)} × ${priced.qty}` : t.pricing[locale]}</p>
              </div>
              <div role="group" aria-label={t.qty[locale]} className="flex items-center gap-1.5">
                <button type="button" onClick={() => setLineQty(i, line.qty - 1)} aria-label={t.less[locale]} className="flex size-11 items-center justify-center rounded-full border border-rd-line bg-white text-rd-ink-2 hover:bg-cream-2">
                  <Icon icon={MinusSignIcon} size={18} />
                </button>
                <span className="min-w-7 text-center font-semibold" aria-live="polite">
                  {line.qty}
                </span>
                <button type="button" onClick={() => setLineQty(i, line.qty + 1)} aria-label={t.more[locale]} className="flex size-11 items-center justify-center rounded-full border border-rd-line bg-white text-rd-ink-2 hover:bg-cream-2">
                  <Icon icon={PlusSignIcon} size={18} />
                </button>
              </div>
              <span className="w-24 text-right font-semibold text-maroon">{priced ? formatPaise(priced.amountPaise, locale) : "…"}</span>
              <button type="button" onClick={() => removeLine(i)} aria-label={t.remove[locale]} className="flex size-11 items-center justify-center rounded-full text-sindoor-dark hover:bg-peach">
                <Icon icon={Delete02Icon} size={20} />
              </button>
            </li>
          );
        })}
      </ul>
      <div className="rd-card grid gap-3 p-5">
        <p className="text-[15px] text-rd-ink-2">
          {t.youGet[locale]} {docs.join(", ")}
        </p>
        <p className="flex items-baseline justify-between font-head text-[22px] font-bold text-maroon">
          <span>{t.total[locale]}</span>
          <span>{quote?.ok ? formatPaise(quote.totalPaise, locale) : "…"}</span>
        </p>
        <Link href={checkoutHref} aria-disabled={!quote?.ok} className={cn(buttonVariants({ size: "lg" }), "w-full")}>
          {t.checkout[locale]}
        </Link>
        <p className="text-[13.5px] text-rd-muted">{t.expiredNote[locale]}</p>
      </div>
    </div>
  );
}
