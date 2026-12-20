"use client";

import { ShoppingBasket01Icon } from "@hugeicons/core-free-icons";
import Link from "next/link";
import { Icon } from "@/components/icon";
import { useBasket } from "@/lib/basket";

/** Header basket chip (DESIGN §5 BasketChip): hidden while the basket is empty. */
export function BasketChip({ href, label }: { href: string; label: string }) {
  const lines = useBasket();
  const count = lines.reduce((n, l) => n + l.qty, 0);
  if (count === 0) return null;
  return (
    <Link href={href} className="relative flex size-11 items-center justify-center rounded-full text-on-dark-head hover:bg-white/10" aria-label={`${label}: ${count}`}>
      <Icon icon={ShoppingBasket01Icon} size={22} />
      <span aria-hidden className="absolute -right-0.5 -top-0.5 min-w-5 rounded-full bg-marigold px-1 text-center text-[12px] font-bold leading-5 text-brown">
        {count > 99 ? "99+" : count}
      </span>
    </Link>
  );
}
