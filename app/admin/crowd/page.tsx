import { Suspense } from "react";
import { crowdAction } from "@/app/admin/actions";
import { ActionForm } from "@/components/admin/action-form";
import { AdminLoading, AdminScreen, NotAllowed, Panel } from "@/components/admin/ui";
import { liveText } from "@/content/temple/live";
import { formatIstTime } from "@/lib/format";
import { requireStaff } from "@/lib/server/staff";
import { crowdLevels, currentCrowd } from "@/server/services/operations";

export const metadata = { title: "भीड़ · Crowd" };

export default function Page() {
  return (
    <Suspense fallback={<AdminLoading />}>
      <Screen />
    </Suspense>
  );
}

/** One tap per level. The public pages hide a level older than 6 hours. */
async function Screen() {
  const s = await requireStaff();
  if (!s.may("crowd.update")) return <NotAllowed />;
  const now = await currentCrowd(s.ctx.db);
  return (
    <AdminScreen title="भीड़ · Crowd">
      <Panel>
        <p className="text-[15px] text-rd-ink-2">
          अभी · Now:{" "}
          <strong className="text-maroon">{now ? `${liveText.crowd[now.level].hi} · ${liveText.crowd[now.level].en} (${formatIstTime(now.createdAt)})` : "—"}</strong>
        </p>
        <p className="mt-1 text-[13.5px] text-rd-muted">6 घंटे बाद अपने-आप छिप जाता है · Hidden automatically after 6 hours.</p>
      </Panel>
      <div className="grid gap-3 sm:grid-cols-2">
        {crowdLevels.map((level) => (
          <Panel key={level}>
            <ActionForm action={crowdAction} submit={`${liveText.crowd[level].hi} · ${liveText.crowd[level].en}`} variant={now?.level === level ? "primary" : "quiet"}>
              <input type="hidden" name="level" value={level} />
            </ActionForm>
          </Panel>
        ))}
      </div>
    </AdminScreen>
  );
}
