import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { createEventAction } from "@/app/admin/actions";
import { ActionForm } from "@/components/admin/action-form";
import { EventFields, emptyEvent } from "@/components/admin/event-fields";
import { AdminLoading, AdminScreen, Empty, NotAllowed, Panel } from "@/components/admin/ui";
import { requireStaff } from "@/lib/server/staff";
import { brand } from "@/lib/site";
import { listEventsForStaff } from "@/server/events/events";

export const metadata = { title: "पंजीकरण आयोजन · Event sign-ups" };

export default function Page() {
  return (
    <Suspense fallback={<AdminLoading />}>
      <Screen />
    </Suspense>
  );
}

const statusLabel: Record<string, string> = { draft: "ड्राफ़्ट · Draft", open: "खुला · Open", cancelled: "रद्द · Cancelled" };
const when = (d: Date) => new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" }).format(d);

/** Plan I batch 2 (PRD UTSAV-13): staff create events, open them, and see sign-ups. */
async function Screen() {
  if (!brand.features.events) notFound();
  const s = await requireStaff();
  if (!s.may("events.manage")) return <NotAllowed />;
  const list = await listEventsForStaff(s.ctx.db, s.actor);
  return (
    <AdminScreen title="पंजीकरण आयोजन · Event sign-ups">
      <Panel title="आयोजन · Events">
        {list.length === 0 ? <Empty>अभी कोई आयोजन नहीं · No events yet</Empty> : null}
        <ul className="grid gap-2">
          {list.map((e) => (
            <li key={e.id}>
              <Link href={`/admin/karyakram/${e.id}`} className="flex flex-wrap items-baseline justify-between gap-2 rounded-xl border border-rd-line bg-white px-4 py-3 hover:bg-cream-2">
                <span className="font-semibold text-maroon">
                  {e.titleHi} · {e.titleEn}
                </span>
                <span className="text-[14px] text-rd-ink-2">
                  {when(e.startsAt)} · {statusLabel[e.status] ?? e.status} · {e.confirmed}/{e.capacity}
                  {e.waitlistMax ? ` · प्रतीक्षा · waiting ${e.waitlisted}/${e.waitlistMax}` : ""}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </Panel>
      <Panel title="नया आयोजन (ड्राफ़्ट) · New event (draft)">
        <p className="mb-3 text-[14px] text-rd-muted">पंजीकरण निःशुल्क है; यहाँ कोई शुल्क नहीं लिया जाता · Sign-ups are free; no fee is taken here.</p>
        <ActionForm action={createEventAction} submit="ड्राफ़्ट बनाएँ · Create draft">
          <EventFields d={emptyEvent} />
        </ActionForm>
      </Panel>
    </AdminScreen>
  );
}
