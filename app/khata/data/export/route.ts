import { connection } from "next/server";
import { currentDevotee, tryCommerceContext } from "@/lib/server/commerce";
import { summaryResponse } from "@/lib/server/receipt";
import { requestMeta } from "@/lib/server/staff";
import { brand } from "@/lib/site";
import { hit } from "@/server/auth/throttle";
import { exportData } from "@/server/devotee/rights";

/**
 * "Download my data" (Plan H2, DPDP s.11): ?format=json|pdf. The signed-in devotee's own data
 * only (the session decides whose; no id in the URL), 10 per hour, never cached or indexed.
 * Without a session or with commerce off: the same plain 404.
 */
const notFound = () => new Response("Not found", { status: 404, headers: { "Cache-Control": "no-store", "X-Robots-Tag": "noindex" } });

export async function GET(request: Request) {
  // Per request, always: without this the early 404 below is prerendered at build and served to everyone.
  await connection();
  const ctx = await tryCommerceContext();
  if (!ctx) return notFound();
  const devotee = await currentDevotee(ctx);
  if (!devotee) return notFound();
  const format = new URL(request.url).searchParams.get("format");
  if (format !== "json" && format !== "pdf") return new Response("Bad request", { status: 400 });
  const meta = await requestMeta();
  if (!(await hit(ctx.db, `export:devotee:${devotee.id}`, 10, 60 * 60, meta.now)).allowed) return new Response("Too many downloads", { status: 429, headers: { "Retry-After": "3600" } });
  try {
    const data = await exportData(ctx.db, devotee.id, meta.now);
    if (format === "pdf") return await summaryResponse(data, `${brand.name.hi} · ${brand.name.en}`);
    return new Response(JSON.stringify(data, null, 2), {
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Content-Disposition": 'attachment; filename="my-data.json"',
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
        "X-Robots-Tag": "noindex",
        "Referrer-Policy": "no-referrer",
      },
    });
  } catch (e) {
    console.error("[khata] export failed:", (e as Error).name);
    return new Response("Export failed", { status: 500, headers: { "Cache-Control": "no-store" } });
  }
}
