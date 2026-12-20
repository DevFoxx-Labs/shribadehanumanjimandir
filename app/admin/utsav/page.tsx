import { Suspense } from "react";
import { addUtsavDateAction, removeUtsavDateAction } from "@/app/admin/actions";
import { ActionForm } from "@/components/admin/action-form";
import { AdminLoading, AdminScreen, Empty, Field, inputClass, NotAllowed, Panel } from "@/components/admin/ui";
import { utsavBySlug, utsavList } from "@/content/temple/utsav";
import { requireStaff } from "@/lib/server/staff";
import { istDate } from "@/lib/timings";
import { listUtsavDates } from "@/server/services/operations";

export const metadata = { title: "उत्सव तिथियाँ · Festival dates" };

export default function Page() {
  return (
    <Suspense fallback={<AdminLoading />}>
      <Screen />
    </Suspense>
  );
}

/** Confirmed dates switch on the festival's "Add to calendar" file and Event rich result. */
async function Screen() {
  const s = await requireStaff();
  if (!s.may("utsav.dates")) return <NotAllowed />;
  const today = istDate(new Date()).date;
  const rows = await listUtsavDates(s.ctx.db, today);
  const choices = utsavList.filter((u) => !u.weekly);
  return (
    <AdminScreen title="उत्सव तिथियाँ · Festival dates">
      <Panel title="तिथि जोड़ें · Add a date">
        <ActionForm action={addUtsavDateAction} submit="सहेजें · Save">
          <Field label="उत्सव · Festival">
            <select name="slug" required className={inputClass}>
              {choices.map((u) => (
                <option key={u.slug} value={u.slug}>
                  {u.title.hi} · {u.title.en}
                </option>
              ))}
            </select>
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="तिथि · Date">
              <input type="date" name="date" required min={today} className={inputClass} />
            </Field>
            <Field label="अंतिम तिथि · End date" hint="कई दिन के पर्व के लिए · for multi-day festivals">
              <input type="date" name="endDate" min={today} className={inputClass} />
            </Field>
          </div>
        </ActionForm>
      </Panel>
      <Panel title="आगामी तिथियाँ · Upcoming dates">
        {rows.length ? (
          <ul className="grid gap-3">
            {rows.map((r) => (
              <li key={r.id} className="rounded-xl border border-rd-line p-3">
                <p className="font-semibold text-rd-ink">{utsavBySlug(r.slug)?.title.hi ?? r.slug}</p>
                <p className="text-[14.5px] text-rd-ink-2">
                  {r.date}
                  {r.endDate ? ` → ${r.endDate}` : ""}
                </p>
                <ActionForm action={removeUtsavDateAction} submit="हटाएँ · Remove" variant="quiet" className="mt-2">
                  <input type="hidden" name="id" value={r.id} />
                </ActionForm>
              </li>
            ))}
          </ul>
        ) : (
          <Empty>कोई तिथि नहीं · No dates yet.</Empty>
        )}
      </Panel>
    </AdminScreen>
  );
}
