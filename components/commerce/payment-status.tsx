"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { clearBasket } from "@/lib/basket";

/**
 * The success page waits for the signed webhook (the browser callback proves nothing): while
 * the checkout isn't paid it re-reads the server every 3 s for 2 minutes. Once paid, the basket
 * on this device is emptied.
 */
export function PaymentStatus({ paid, waitingLong }: { paid: boolean; waitingLong: string }) {
  const router = useRouter();
  const [tries, setTries] = useState(0);
  useEffect(() => {
    if (paid) {
      clearBasket();
      return;
    }
    if (tries >= 40) return;
    const id = setTimeout(() => {
      router.refresh();
      setTries((n) => n + 1);
    }, 3000);
    return () => clearTimeout(id);
  }, [paid, tries, router]);
  return !paid && tries >= 40 ? <p className="rounded-xl bg-peach px-3.5 py-2.5 text-sindoor-dark">{waitingLong}</p> : null;
}
