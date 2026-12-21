"use client";

import { Calendar03Icon, Fire03Icon, Location01Icon, Clock01Icon, InformationCircleIcon, WaterfallDown01Icon } from "@hugeicons/core-free-icons";
import { useMemo, useState, useSyncExternalStore } from "react";
import { Icon } from "@/components/icon";
import { aartiLabels } from "@/content/temple/timings";
import { yatra } from "@/content/temple/yatra";
import { formatClock, formatLongDate, formatRange } from "@/lib/format";
import type { Locale } from "@/lib/i18n";
import { addDays, istDate, type TimingConfig } from "@/lib/timings";
import { planVisit, type PlanStep } from "@/lib/yatra-plan";
import { cn } from "@/lib/utils";

const t = yatra.planner;
type Place = { id: string; title: { hi: string; en: string } };

const noopSubscribe = () => () => {};
const dateOf = (iso: string) => new Date(`${iso}T06:30:00Z`); // noon IST: safe for formatting

function StepLine({ step, locale, places }: { step: PlanStep; locale: Locale; places: Place[] }) {
  switch (step.kind) {
    case "snan":
      return (
        <>
          <Icon icon={WaterfallDown01Icon} size={19} className="mt-0.5 shrink-0 text-saffron" />
          <span>{t.snan[locale]}</span>
        </>
      );
    case "darshan":
      return (
        <>
          <Icon icon={Clock01Icon} size={19} className="mt-0.5 shrink-0 text-saffron" />
          <span>
            {t.darshan[locale]}: <span className="font-semibold text-rd-ink">{formatRange(step.start, step.end)}</span>
          </span>
        </>
      );
    case "aarti":
      return (
        <>
          <Icon icon={Fire03Icon} size={19} className="mt-0.5 shrink-0 text-saffron" />
          <span>
            {aartiLabels[step.id]?.[locale] ?? step.id}: <span className="font-semibold text-rd-ink">{formatClock(step.time)}</span>
          </span>
        </>
      );
    case "place": {
      const p = places.find((x) => x.id === step.id);
      return (
        <>
          <Icon icon={Location01Icon} size={19} className="mt-0.5 shrink-0 text-saffron" />
          <span>
            {t.place[locale]} <span className="font-semibold text-rd-ink">{p ? p.title[locale] : step.id}</span>
          </span>
        </>
      );
    }
  }
}

/**
 * Plan I (YATRA-03): the visit planner on /yatra#yojana. Runs in the browser on the timings
 * config the page was built with (same source as every other time on the site). The date
 * starts empty on the server and is set to today (IST) after mount, so the static HTML never
 * carries a stale "today".
 */
export function VisitPlanner({ locale, config, places }: { locale: Locale; config: TimingConfig; places: Place[] }) {
  // Today (IST) on the client only; "" while server-rendering, so the static HTML has no stale date.
  const min = useSyncExternalStore(noopSubscribe, () => istDate(new Date()).date, () => "");
  const [picked, setDate] = useState<string | null>(null);
  const date = picked ?? min;
  const [days, setDays] = useState<1 | 2>(1);
  const [sangam, setSangam] = useState(false);

  const plan = useMemo(() => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
    try {
      return planVisit(config, { date, days, sangam, places: places.map((p) => p.id) });
    } catch {
      return null;
    }
  }, [config, date, days, sangam, places]);

  return (
    <div className="grid gap-5 lg:grid-cols-[320px_1fr]">
      <form className="rd-card grid content-start gap-4 p-5" onSubmit={(e) => e.preventDefault()}>
        <label className="grid gap-1.5">
          <span className="font-semibold text-rd-ink">{t.date[locale]}</span>
          <input
            type="date"
            value={date}
            min={min || undefined}
            max={min ? addDays(min, 365) : undefined}
            onChange={(e) => setDate(e.target.value)}
            className="h-12 rounded-xl border border-rd-line bg-paper px-3 text-[16px] text-rd-ink focus-visible:outline-2 focus-visible:outline-sindoor"
          />
        </label>
        <fieldset className="grid gap-1.5">
          <legend className="mb-1.5 font-semibold text-rd-ink">{t.days[locale]}</legend>
          <div className="grid grid-cols-2 gap-2">
            {([1, 2] as const).map((n) => (
              <label
                key={n}
                className={cn(
                  "flex h-11 cursor-pointer items-center justify-center rounded-full border text-[15px] font-semibold has-focus-visible:outline-2 has-focus-visible:outline-sindoor",
                  days === n ? "border-sindoor bg-sindoor text-white" : "border-rd-line bg-paper text-rd-ink-2",
                )}
              >
                <input type="radio" name="days" value={n} checked={days === n} onChange={() => setDays(n)} className="sr-only" />
                {n === 1 ? t.oneDay[locale] : t.twoDays[locale]}
              </label>
            ))}
          </div>
        </fieldset>
        <label className="flex min-h-11 cursor-pointer items-center gap-3 text-[15.5px] text-rd-ink">
          <input type="checkbox" checked={sangam} onChange={(e) => setSangam(e.target.checked)} className="size-5 accent-sindoor" />
          {t.sangam[locale]}
        </label>
        <p className="text-[13.5px] leading-[1.5] text-rd-muted">{t.noTimes[locale]}</p>
      </form>

      <div aria-live="polite" className="grid min-h-[220px] content-start gap-4">
        {plan
          ? plan.days.map((d, i) => (
              <section key={d.date} aria-label={`${t.day[locale]} ${i + 1}`} className="rd-card p-5">
                <h3 className="flex items-center gap-2 font-head text-[18px] font-bold text-maroon">
                  <Icon icon={Calendar03Icon} size={20} className="text-saffron" />
                  {plan.days.length > 1 ? `${t.day[locale]} ${i + 1} · ` : ""}
                  {formatLongDate(dateOf(d.date), locale)}
                </h3>
                {d.notes.map((n) => (
                  <p key={n.en} className="mt-2 flex gap-2 rounded-xl bg-peach px-3 py-2 text-[14.5px] text-sindoor-dark">
                    <Icon icon={InformationCircleIcon} size={18} className="mt-0.5 shrink-0" />
                    {n[locale]}
                  </p>
                ))}
                {d.closed ? (
                  <p className="mt-3 font-semibold text-sindoor-dark">
                    {t.closed[locale]}
                    {plan.nextOpen ? (
                      <span className="mt-1 block font-normal text-rd-ink-2">
                        {t.nextOpen[locale]}{" "}
                        <button type="button" onClick={() => setDate(plan.nextOpen!)} className="min-h-11 font-semibold text-sindoor-dark underline">
                          {formatLongDate(dateOf(plan.nextOpen), locale)}
                        </button>
                      </span>
                    ) : null}
                  </p>
                ) : (
                  <ol className="mt-3 grid gap-2.5 text-[15px] leading-[1.55] text-rd-ink-2">
                    {d.steps.map((s, j) => (
                      <li key={`${s.kind}-${j}`} className="flex gap-2.5">
                        <StepLine step={s} locale={locale} places={places} />
                      </li>
                    ))}
                  </ol>
                )}
                {sangam && i === 0 && !d.closed ? <p className="mt-3 text-[13.5px] leading-[1.5] text-rd-muted">{t.sangamNote[locale]}</p> : null}
              </section>
            ))
          : null}
      </div>
    </div>
  );
}
