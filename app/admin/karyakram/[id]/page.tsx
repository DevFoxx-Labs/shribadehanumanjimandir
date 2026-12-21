import { notFound } from "next/navigation";
import { Suspense } from "react";
import { cancelEventAction, publishEventAction, updateEventAction } from "@/app/admin/actions";
import { ActionForm } from "@/components/admin/action-form";
import { EventFields } from "@/components/admin/event-fields";
import { AdminLoading, AdminScreen, Empty, Field, inputClass, NotAllowed, Panel } from "@/components/admin/ui";
import { requireStaff } from "@/lib/server/staff";
import { brand } from "@/lib/site";
import { eventForStaff, istLocalString } from "@/server/events/events";

export const metadata = { title: "आयोजन · Event" };

export default function Page({ params }: PageProps<"/admin/karyakram/[id]">) {
  return (
    <Suspense fallback={<AdminLoading />}>
      <Screen params={params} />
    </Suspense>
  );
}

const statusLabel: Record<string, string> = {
  confirmed: "पक्का · Confirmed",
  waitlisted: "प्रतीक्षा · Waiting",
  cancelled: "स्वयं रद्द · Cancelled by devotee",
  event_cancelled: "आयोजन रद्द · Event cancelled",
};
const when = (d: Date) => new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" }).format(d);

/**
 * One event (Plan I batch 2): edit, open/close, cancel (everyone is told), and the sign-up list
 * in queue order with masked phones (the minimum to tally the day; no export).
 */
async function Screen({ params }: { params: Promise<{ id: string }> }) {
  if (!brand.features.events) notFound();
  const s = await requireStaff();
  if (!s.may("events.manage")) return <NotAllowed />;
  const { id } = await params;
  const data = await eventForStaff(s.ctx.db, s.actor, id);
  if (!data) notFound();
  const e = data.event;
  const active = e.confirmed + e.waitlisted > 0;
  const now = new Date();
  const editable = e.status !== "cancelled" && e.startsAt > now;
  let queue = 0;
  return (
    <AdminScreen title={`${e.titleHi} · ${e.titleEn}`}>
      <Panel>
        <p className="text-[15px] text-rd-ink-2">
          {when(e.startsAt)} · <strong className="text-maroon">{e.status === "open" ? "खुला · Open" : e.status === "draft" ? "ड्राफ़्ट · Draft" : "रद्द · Cancelled"}</strong> · पक्के · confirmed {e.confirmed}/{e.capacity}
          {e.waitlistMax ? ` · प्रतीक्षा · waiting ${e.waitlisted}/${e.waitlistMax}` : ""}
        </p>
        {e.status === "open" ? (
          <p className="mt-1 text-[14px]">
            सार्वजनिक पेज · Public page: <a className="font-semibold text-sindoor-dark underline" href={`/karyakram/${e.slug}`}>/karyakram/{e.slug}</a>
          </p>
        ) : null}
        {e.status === "cancelled" && e.cancelReason ? <p className="mt-1 text-[14px] text-sindoor-dark">कारण · Reason: {e.cancelReason}</p> : null}
      </Panel>

      {editable ? (
        <Panel title={e.status === "open" ? "पंजीकरण बंद करें (ड्राफ़्ट) · Hide (back to draft)" : "प्रकाशित करें · Publish"}>
          {e.status === "open" && active ? (
            <p className="text-[14.5px] text-rd-ink-2">लोगों ने पंजीकरण किया है: छिपाने के बजाय आयोजन रद्द करें · People have signed up: cancel the event instead of hiding it.</p>
          ) : (
            <ActionForm action={publishEventAction} submit={e.status === "open" ? "ड्राफ़्ट में ले जाएँ · Back to draft" : "प्रकाशित करें · Publish"} variant={e.status === "open" ? "quiet" : "primary"}>
              <input type="hidden" name="id" value={e.id} />
              <input type="hidden" name="open" value={e.status === "open" ? "false" : "true"} />
            </ActionForm>
          )}
        </Panel>
      ) : null}

      {editable ? (
        <Panel title="बदलें · Edit">
          <ActionForm action={updateEventAction} submit="सहेजें · Save">
            <input type="hidden" name="id" value={e.id} />
            <EventFields
              locked={active}
              d={{
                slug: e.slug,
                kind: e.kind,
                titleHi: e.titleHi,
                titleEn: e.titleEn,
                descriptionHi: e.descriptionHi,
                descriptionEn: e.descriptionEn,
                placeHi: e.placeHi ?? "",
                placeEn: e.placeEn ?? "",
                utsavSlug: e.utsavSlug ?? "",
                startsAt: istLocalString(e.startsAt),
                endsAt: e.endsAt ? istLocalString(e.endsAt) : "",
                closesAt: istLocalString(e.closesAt),
                capacity: String(e.capacity),
                waitlistMax: String(e.waitlistMax),
              }}
            />
          </ActionForm>
        </Panel>
      ) : null}

      <Panel title={`पंजीकरण (क्रम से) · Sign-ups (queue order) · ${data.registrations.length}`}>
        {data.registrations.length === 0 ? <Empty>अभी कोई पंजीकरण नहीं · No sign-ups yet</Empty> : null}
        <ol className="grid gap-1.5">
          {data.registrations.map((r) => (
            <li key={r.id} className="flex flex-wrap justify-between gap-2 border-b border-rd-line pb-1.5 text-[15px] last:border-b-0">
              <span>
                {r.status === "waitlisted" ? `${++queue}. ` : ""}
                <strong className="text-rd-ink">{r.name}</strong> <span className="text-rd-muted">{r.phone}</span>
              </span>
              <span className="text-rd-ink-2">{statusLabel[r.status] ?? r.status}</span>
            </li>
          ))}
        </ol>
      </Panel>

      {e.status !== "cancelled" ? (
        <Panel title="आयोजन रद्द करें · Cancel the event">
          <p className="mb-3 text-[14.5px] text-rd-ink-2">यह अंतिम है। सभी पंजीकृत लोगों को कारण के साथ संदेश जाएगा · This is final. Everyone signed up is told, with the reason.</p>
          <ActionForm action={cancelEventAction} submit="आयोजन रद्द करें · Cancel the event" variant="quiet">
            <input type="hidden" name="id" value={e.id} />
            <Field label="कारण (संदेश में जाएगा) · Reason (goes in the message)">
              <input name="reason" required maxLength={200} className={inputClass} />
            </Field>
            <label className="flex min-h-11 items-center gap-3 text-[15px] text-rd-ink">
              <input type="checkbox" name="sure" value="yes" required className="size-5 accent-sindoor" />
              हाँ, रद्द करें और सबको बताएँ · Yes, cancel and tell everyone
            </label>
          </ActionForm>
        </Panel>
      ) : null}
    </AdminScreen>
  );
}
