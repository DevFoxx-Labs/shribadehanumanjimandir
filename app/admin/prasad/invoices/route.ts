import { requestMeta, requireStaff } from "@/lib/server/staff";
import { ForbiddenError } from "@/server/authz";
import { hit } from "@/server/auth/throttle";
import { fyOf } from "@/server/daan/rules";
import { invoicesCsv } from "@/server/prasad/orders";

/**
 * Prasad sales register CSV (Plan G4): ?fy=2026-27 (default: the current year). Staff session
 * with 2FA, role ledger.export (checked again in the service), throttled, audited, never cached.
 */
export async function GET(request: Request) {
  const s = await requireStaff();
  if (!s.may("ledger.export")) return new Response("Not allowed", { status: 403 });
  const meta = await requestMeta();
  const fy = new URL(request.url).searchParams.get("fy") ?? fyOf(meta.now);
  if (!/^\d{4}-\d{2}$/.test(fy)) return new Response("Bad request", { status: 400 });
  if (!(await hit(s.ctx.db, `export:staff:${s.actor.id}`, 20, 60 * 60, meta.now)).allowed) return new Response("Too many exports", { status: 429, headers: { "Retry-After": "3600" } });
  try {
    const csv = await invoicesCsv(s.ctx.db, s.actor, fy, meta);
    return new Response(`\uFEFF${csv}`, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="prasad-invoices-${fy}.csv"`,
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff",
        "X-Robots-Tag": "noindex",
      },
    });
  } catch (e) {
    if (e instanceof ForbiddenError) return new Response("Not allowed", { status: 403 });
    console.error("[admin] prasad export failed:", (e as Error).name);
    return new Response("Export failed", { status: 500 });
  }
}
