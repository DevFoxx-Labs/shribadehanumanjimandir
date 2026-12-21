import { currentDevotee, tryCommerceContext } from "@/lib/server/commerce";
import { requestMeta } from "@/lib/server/staff";
import { brand } from "@/lib/site";
import { hit } from "@/server/auth/throttle";
import { ownTenbePdf } from "@/server/daan/tenbe";

/**
 * The signed-in donor's own Form 10BE (Plan I batch 3). Ownership comes from the session; another
 * donor's id gives the same 404 as an unknown one. The PDF was made by the income-tax portal and
 * uploaded by staff, so it is sent as a download in a sandbox, never rendered as a page of ours.
 */
const gone = () => new Response(null, { status: 404, headers: { "Cache-Control": "no-store", "X-Robots-Tag": "noindex" } });

export async function GET(_request: Request, { params }: RouteContext<"/khata/daan/10be/[id]">) {
  const ctx = await tryCommerceContext();
  if (!ctx || !brand.features.donations) return gone();
  const devotee = await currentDevotee(ctx);
  if (!devotee) return gone();
  const meta = await requestMeta();
  if (!(await hit(ctx.db, `tenbe:devotee:${devotee.id}`, 30, 60 * 60, meta.now)).allowed) return new Response(null, { status: 429, headers: { "Retry-After": "3600" } });
  const { id } = await params;
  const cert = await ownTenbePdf(ctx.db, devotee.id, id);
  if (!cert) return gone();
  return new Response(cert.pdf as BodyInit, {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="Form-10BE-${cert.fy}.pdf"`,
      "Content-Security-Policy": "sandbox; default-src 'none'",
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
      "X-Robots-Tag": "noindex",
      "Referrer-Policy": "no-referrer",
    },
  });
}
