import { Suspense } from "react";
import { AdminLoading, AdminScreen, NotAllowed, Panel } from "@/components/admin/ui";
import { formatIstTime, formatLongDate } from "@/lib/format";
import { requireStaff } from "@/lib/server/staff";
import { recentAudit } from "@/server/services/staff";

export const metadata = { title: "ऑडिट लॉग · Audit log" };

export default function Page() {
  return (
    <Suspense fallback={<AdminLoading />}>
      <Screen />
    </Suspense>
  );
}

/** The latest 100 entries of the append-only log (admin only). */
async function Screen() {
  const s = await requireStaff();
  if (!s.may("audit.view")) return <NotAllowed />;
  const rows = await recentAudit(s.ctx.db, s.actor);
  return (
    <AdminScreen title="ऑडिट लॉग · Audit log">
      <Panel>
        <ol className="grid gap-2">
          {rows.map((r) => (
            <li key={r.id} className="border-b border-rd-line pb-2 text-[14px] last:border-b-0">
              <span className="font-semibold text-rd-ink">{r.action}</span> <span className="text-rd-ink-2">· {r.entity}</span>
              <span className="block text-[13px] text-rd-muted">
                {formatLongDate(r.at, "hi", false)} {formatIstTime(r.at)} · {r.actorEmail ?? "system"}
                {r.ipMasked ? ` · ${r.ipMasked}` : ""}
              </span>
            </li>
          ))}
        </ol>
      </Panel>
    </AdminScreen>
  );
}
