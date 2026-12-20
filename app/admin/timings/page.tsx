import { Suspense } from "react";
import { addOverrideAction, removeOverrideAction } from "@/app/admin/actions";
import { ActionForm } from "@/components/admin/action-form";
import { AdminLoading, AdminScreen, Empty, Field, inputClass, NotAllowed, Panel } from "@/components/admin/ui";
import { aartiLabels, darshanLabels, templeTimings } from "@/content/temple/timings";
import { formatClock, formatRange } from "@/lib/format";
import { requireStaff } from "@/lib/server/staff";
import { istDate, resolveDay, type TimingConfig } from "@/lib/timings";
import { listActiveOverrides, overridesToDateRules } from "@/server/services/operations";

export const metadata = { title: "समय परिवर्तन · Timing change" };

export default function Page() {
  return (
    <Suspense fallback={<AdminLoading />}>
      <Screen />
    </Suspense>
  );
}

/**
 * Date rules on top of the regular schedule (closures, mela/festival hours, a note). Saving
 * refreshes every page that shows a time (cache tag "timings"). The preview uses the same
 * engine as the public site. The regular weekly schedule itself stays in the repo
 * (content/temple/timings.ts) for now (known gap).
 */
async function Screen() {
  const s = await requireStaff();
  if (!s.may("timings.override")) return <NotAllowed />;
  const today = istDate(new Date()).date;
  const rows = await listActiveOverrides(s.ctx.db, today);
  const config: TimingConfig = { ...templeTimings, dates: overridesToDateRules(rows) };
  const day = resolveDay(config, today);
  const summary = (d: ReturnType<typeof resolveDay>) =>
    d.closed ? "बंद · Closed" : `${d.darshan.map((x) => formatRange(x.start, x.end)).join(", ")} · ${d.aarti.map((a) => `${aartiLabels[a.id]?.hi ?? a.id} ${formatClock(a.time)}`).join(", ")}`;
  return (
    <AdminScreen title="समय परिवर्तन · Timing change">
      <Panel title="आज वेबसाइट पर · Today on the website">
        <p className="text-[15.5px] text-rd-ink">{summary(day)}</p>
        {day.notes.map((n) => (
          <p key={n.en} className="mt-1 text-[14px] text-rd-ink-2">{n.hi}</p>
        ))}
      </Panel>
      <Panel title="नया परिवर्तन · New change">
        <ActionForm action={addOverrideAction} submit="सहेजें · Save">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="आरंभ तिथि · From">
              <input type="date" name="fromDate" required min={today} className={inputClass} />
            </Field>
            <Field label="अंतिम तिथि · To" hint="एक दिन के लिए खाली छोड़ें · Leave empty for one day">
              <input type="date" name="toDate" min={today} className={inputClass} />
            </Field>
          </div>
          <fieldset className="grid gap-2">
            <legend className="mb-1 text-[14.5px] font-semibold text-rd-ink">प्रकार · Type</legend>
            {[
              ["closed", "मंदिर बंद (जैसे ग्रहण) · Temple closed (e.g. eclipse)"],
              ["hours", "बदला हुआ समय · Changed hours"],
              ["note", "केवल सूचना · Note only"],
            ].map(([value, label], i) => (
              <label key={value} className="flex min-h-11 items-center gap-2.5 text-[15.5px]">
                <input type="radio" name="mode" value={value} defaultChecked={i === 1} className="size-5 accent-sindoor" />
                {label}
              </label>
            ))}
          </fieldset>
          <fieldset className="grid gap-3 rounded-xl border border-rd-line p-3">
            <legend className="px-1 text-[14px] font-semibold text-rd-ink-2">बदला हुआ समय के लिए · For changed hours</legend>
            {templeTimings.base.darshan.map((slot) => (
              <div key={slot.id} className="grid grid-cols-2 gap-3">
                <Field label={`${darshanLabels[slot.id]?.hi ?? slot.id} खुलना · opens`}>
                  <input type="time" name={`darshan.${slot.id}.start`} defaultValue={slot.start} className={inputClass} />
                </Field>
                <Field label="बंद · closes">
                  <input type="time" name={`darshan.${slot.id}.end`} defaultValue={slot.end} className={inputClass} />
                </Field>
              </div>
            ))}
            <div className="grid grid-cols-2 gap-3">
              {templeTimings.base.aarti.map((a) => (
                <Field key={a.id} label={aartiLabels[a.id]?.hi ?? a.id} hint="खाली = उस दिन नहीं · empty = not held">
                  <input type="time" name={`aarti.${a.id}`} defaultValue={a.time} className={inputClass} />
                </Field>
              ))}
            </div>
          </fieldset>
          <Field label="सूचना (हिंदी) · Note (Hindi)" hint="वैकल्पिक; दोनों भाषाओं में · optional; both languages">
            <input name="noteHi" maxLength={160} lang="hi" className={inputClass} />
          </Field>
          <Field label="सूचना (अंग्रेज़ी) · Note (English)">
            <input name="noteEn" maxLength={160} lang="en" className={inputClass} />
          </Field>
        </ActionForm>
      </Panel>
      <Panel title="आगामी परिवर्तन · Upcoming changes">
        {rows.length ? (
          <ul className="grid gap-3">
            {rows.map((r) => (
              <li key={r.id} className="rounded-xl border border-rd-line p-3">
                <p className="font-semibold text-rd-ink">
                  {r.fromDate}
                  {r.toDate !== r.fromDate ? ` → ${r.toDate}` : ""}
                </p>
                <p className="text-[14.5px] text-rd-ink-2">{summary(resolveDay(config, r.fromDate))}</p>
                {r.noteHi ? <p className="text-[14px] text-rd-ink-2">{r.noteHi}</p> : null}
                <ActionForm action={removeOverrideAction} submit="हटाएँ · Remove" variant="quiet" className="mt-2">
                  <input type="hidden" name="id" value={r.id} />
                </ActionForm>
              </li>
            ))}
          </ul>
        ) : (
          <Empty>कोई परिवर्तन नहीं; नियमित समय लागू · None: the regular schedule applies.</Empty>
        )}
      </Panel>
    </AdminScreen>
  );
}
