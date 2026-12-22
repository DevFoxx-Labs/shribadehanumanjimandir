import { prasadText } from "@/content/commerce/prasad-text";
import { getDb } from "@/lib/server/db";
import { invoiceResponse } from "@/lib/server/receipt";
import { requestMeta } from "@/lib/server/staff";
import { brand, commerceReady } from "@/lib/site";
import { loadKey } from "@/server/auth/crypto";
import { hit } from "@/server/auth/throttle";
import { checkInvoiceToken, getInvoice, type InvoiceLine } from "@/server/prasad/orders";
import type { SupplierSnapshot } from "@/server/prasad/catalog";

/**
 * A prasad bill by signed link (Plan G4): /prasad/bill/<invoiceId>.<exp>.<sig>, valid 30 days
 * (the devotee's account has a permanent download: /khata/prasad). Drawn from the stored,
 * append-only invoice row. Anything wrong = the same 404, so links can't be probed.
 */
const gone = () =>
  new Response(`${prasadText.billGone.hi}\n${prasadText.billGone.en}`, {
    status: 404,
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store", "X-Robots-Tag": "noindex", "X-Content-Type-Options": "nosniff" },
  });

export async function GET(_request: Request, { params }: RouteContext<"/prasad/bill/[token]">) {
  if (!commerceReady(process.env) || !brand.features.prasadShop) return gone();
  const db = await getDb();
  if (!db) return gone();
  let key: Buffer;
  try {
    key = loadKey(process.env.AUTH_ENCRYPTION_KEY, process.env.AUTH_ENCRYPTION_KEY_PREVIOUS);
  } catch {
    return gone();
  }
  const meta = await requestMeta();
  if (!(await hit(db, `bill:ip:${meta.ipMasked ?? "none"}`, 60, 15 * 60, meta.now)).allowed) return new Response(null, { status: 429, headers: { "Retry-After": "900" } });
  const { token } = await params;
  const id = checkInvoiceToken(key, token, meta.now);
  const inv = id ? await getInvoice(db, id) : null;
  if (!inv) return gone();
  return invoiceResponse({ ...inv, supplier: inv.supplier as SupplierSnapshot, buyer: inv.buyer as { name: string; address: string } | null, lines: inv.lines as InvoiceLine[] });
}
