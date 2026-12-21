import { currentDevotee, tryCommerceContext } from "@/lib/server/commerce";
import { receiptResponse } from "@/lib/server/receipt";
import { requestMeta } from "@/lib/server/staff";
import { brand } from "@/lib/site";
import { hit } from "@/server/auth/throttle";
import { ownDonation } from "@/server/daan/donations";

/**
 * The signed-in donor's own receipt (Plan F3). Ownership comes from the session: another
 * donor's id gives the same 404 as an unknown one (no IDOR, nothing to probe).
 */
const gone = () => new Response(null, { status: 404, headers: { "Cache-Control": "no-store", "X-Robots-Tag": "noindex" } });

export async function GET(_request: Request, { params }: RouteContext<"/khata/daan/rasid/[id]">) {
  const ctx = await tryCommerceContext();
  if (!ctx || !brand.features.donations) return gone();
  const devotee = await currentDevotee(ctx);
  if (!devotee) return gone();
  const meta = await requestMeta();
  if (!(await hit(ctx.db, `rasid:devotee:${devotee.id}`, 60, 60 * 60, meta.now)).allowed) return new Response(null, { status: 429, headers: { "Retry-After": "3600" } });
  const { id } = await params;
  const receipt = /^[0-9a-f-]{36}$/.test(id) ? await ownDonation(ctx.db, devotee.id, id) : null;
  return receipt ? receiptResponse(receipt) : gone();
}
