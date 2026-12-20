import { Suspense } from "react";
import { withdrawShringarAction } from "@/app/admin/actions";
import { ActionForm } from "@/components/admin/action-form";
import { ShringarUpload } from "@/components/admin/shringar-upload";
import { AdminLoading, AdminScreen, Empty, NotAllowed, Panel } from "@/components/admin/ui";
import { requireStaff } from "@/lib/server/staff";
import { storageConfigured } from "@/lib/server/storage";
import { istDate } from "@/lib/timings";
import { latestShringar } from "@/server/services/operations";

export const metadata = { title: "श्रृंगार चित्र · Shringar photo" };

export default function Page() {
  return (
    <Suspense fallback={<AdminLoading />}>
      <Screen />
    </Suspense>
  );
}

async function Screen() {
  const s = await requireStaff();
  if (!s.may("shringar.publish")) return <NotAllowed />;
  const recent = await latestShringar(s.ctx.db, 8);
  return (
    <AdminScreen title="श्रृंगार चित्र · Shringar photo">
      <Panel>
        {storageConfigured() ? (
          <ShringarUpload today={istDate(new Date()).date} />
        ) : (
          <p role="alert" className="rounded-xl bg-peach px-3.5 py-2.5 text-sindoor-dark">
            फ़ोटो भंडारण (R2) अभी सेट नहीं है · Photo storage (R2) is not configured yet.
          </p>
        )}
      </Panel>
      <Panel title="हाल के चित्र · Recent photos">
        {recent.length ? (
          <ul className="grid gap-3 sm:grid-cols-2">
            {recent.map((p) => (
              <li key={p.id} className="rounded-xl border border-rd-line p-2">
                {/* eslint-disable-next-line @next/next/no-img-element -- our own pre-sized media route */}
                <img src={`/media/${p.objectKey}-600.webp`} alt={`श्रृंगार ${p.forDate}`} width={p.width} height={p.height} loading="lazy" className="h-auto w-full rounded-lg" />
                <p className="mt-1.5 text-[14px] text-rd-ink-2">{p.forDate}</p>
                <ActionForm action={withdrawShringarAction} submit="हटाएँ · Withdraw" variant="quiet" className="mt-2">
                  <input type="hidden" name="id" value={p.id} />
                </ActionForm>
              </li>
            ))}
          </ul>
        ) : (
          <Empty>अभी कोई चित्र नहीं · No photos yet.</Empty>
        )}
      </Panel>
    </AdminScreen>
  );
}
