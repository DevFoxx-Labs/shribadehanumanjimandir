import { requestMeta, requireStaff } from "@/lib/server/staff";
import { exportCsv } from "@/server/daan/donations";
import { ForbiddenError } from "@/server/authz";
import { hit } from "@/server/auth/throttle";

/**
 * Accounts CSV exports (Plan F5): ?kind=ledger|10bd&fy=2026-27. Staff session with 2FA, role
 * ledger.export (checked again in the service), throttled, audited. The 10BD file carries full
 * PANs: it is served as a download, never cached, never indexed.
 */
export async function GET(request: Request) {
  const s = await requireStaff();
  if (!s.may("ledger.export")) return new Response("Not allowed", { status: 403 });
  const url = new URL(request.url);
  const kind = url.searchParams.get("kind");
  const fy = url.searchParams.get("fy") ?? "";
  if ((kind !== "ledger" && kind !== "10bd") || !/^\d{4}-\d{2}$/.test(fy)) return new Response("Bad request", { status: 400 });
  const meta = await requestMeta();
  if (!(await hit(s.ctx.db, `export:staff:${s.actor.id}`, 20, 60 * 60, meta.now)).allowed) return new Response("Too many exports", { status: 429, headers: { "Retry-After": "3600" } });
  try {
    const csv = await exportCsv(s.ctx.db, s.actor, kind, fy, s.ctx.key, meta);
    return new Response(`\uFEFF${csv}`, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${kind}-${fy}.csv"`,
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff",
        "X-Robots-Tag": "noindex",
      },
    });
  } catch (e) {
    if (e instanceof ForbiddenError) return new Response("Not allowed", { status: 403 });
    console.error("[admin] export failed:", (e as Error).name);
    return new Response("Export failed", { status: 500 });
  }
}
