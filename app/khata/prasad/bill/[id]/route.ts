import { currentDevotee, tryCommerceContext } from "@/lib/server/commerce";
import { invoiceResponse } from "@/lib/server/receipt";
import { requestMeta } from "@/lib/server/staff";
import { brand } from "@/lib/site";
import { hit } from "@/server/auth/throttle";
import type { SupplierSnapshot } from "@/server/prasad/catalog";
import { ownInvoice, type InvoiceLine } from "@/server/prasad/orders";

/**
 * The signed-in devotee's own prasad bill (Plan G4). Ownership comes from the session: another
 * devotee's id gives the same 404 as an unknown one (no IDOR, nothing to probe).
 */
const gone = () => new Response(null, { status: 404, headers: { "Cache-Control": "no-store", "X-Robots-Tag": "noindex" } });

export async function GET(_request: Request, { params }: RouteContext<"/khata/prasad/bill/[id]">) {
  const ctx = await tryCommerceContext();
  if (!ctx || !brand.features.prasadShop) return gone();
  const devotee = await currentDevotee(ctx);
  if (!devotee) return gone();
  const meta = await requestMeta();
  if (!(await hit(ctx.db, `bill:devotee:${devotee.id}`, 60, 60 * 60, meta.now)).allowed) return new Response(null, { status: 429, headers: { "Retry-After": "3600" } });
  const { id } = await params;
  const inv = /^[0-9a-f-]{36}$/.test(id) ? await ownInvoice(ctx.db, devotee.id, id) : null;
  if (!inv) return gone();
  return invoiceResponse({ ...inv, supplier: inv.supplier as SupplierSnapshot, buyer: inv.buyer as { name: string; address: string } | null, lines: inv.lines as InvoiceLine[] });
}
