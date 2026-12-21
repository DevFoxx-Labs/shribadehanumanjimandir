"use client";

import { RadioGroup } from "radix-ui";
import type { Locale } from "@/lib/i18n";
import { cn } from "@/lib/utils";

/** A calendar day in IST, as "YYYY-MM-DD". */
export type DayKey = string;

export function istDayKey(date: Date): DayKey {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit" }).format(date);
}

function addDays(key: DayKey, n: number): DayKey {
  const d = new Date(`${key}T12:00:00+05:30`);
  d.setUTCDate(d.getUTCDate() + n);
  return istDayKey(d);
}

/**
 * DatePicker, weekday-restricted (§3): 7 day tiles from `startDay`. Allowed weekdays are
 * highlighted ("विशेष" / "आज"), selected = sindoor fill, disallowed = 45 % opacity and not
 * selectable. The server re-checks the weekday and slot capacity on booking (M7).
 */
export function WeekdayDatePicker({
  startDay,
  allowedWeekdays,
  value,
  onValueChange,
  locale,
  labels,
  label,
}: {
  startDay: DayKey;
  /** 0 = Sunday … 6 = Saturday (IST). */
  allowedWeekdays: number[];
  value: DayKey | null;
  onValueChange: (day: DayKey) => void;
  locale: Locale;
  labels: { special: string; today: string };
  label: string;
}) {
  const fmtWeekday = new Intl.DateTimeFormat(locale === "hi" ? "hi-IN" : "en-IN", { weekday: "short", timeZone: "Asia/Kolkata" });
  const days = Array.from({ length: 7 }, (_, i) => {
    const key = addDays(startDay, i);
    const date = new Date(`${key}T12:00:00+05:30`);
    const weekday = date.getUTCDay();
    return { key, weekday, dayNum: Number(key.slice(8)), weekdayLabel: fmtWeekday.format(date), allowed: allowedWeekdays.includes(weekday), isToday: i === 0 };
  });

  return (
    <RadioGroup.Root aria-label={label} value={value ?? ""} onValueChange={onValueChange} className="grid grid-cols-4 gap-2 sm:grid-cols-7">
      {days.map((d) => (
        <RadioGroup.Item
          key={d.key}
          value={d.key}
          disabled={!d.allowed}
          aria-label={`${d.weekdayLabel} ${d.dayNum}${d.allowed ? ` · ${d.isToday ? labels.today : labels.special}` : ""}`}
          className={cn(
            "flex min-h-[76px] flex-col items-center justify-center rounded-[12px] border border-rd-line bg-white px-1.5 py-2.5 text-center text-[12.5px] font-medium text-rd-muted transition-colors",
            d.allowed && "border-[#f1cf9f] bg-peach text-rd-ink-2",
            "data-[state=checked]:border-sindoor data-[state=checked]:bg-sindoor data-[state=checked]:text-white",
            "disabled:cursor-not-allowed disabled:opacity-45",
            "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sindoor",
          )}
        >
          <span>{d.weekdayLabel}</span>
          <b className="block text-[22px] font-bold leading-tight text-rd-ink in-data-[state=checked]:text-white">{d.dayNum}</b>
          {d.allowed ? <em className="block text-[11px] font-semibold not-italic text-sindoor-dark in-data-[state=checked]:text-white">{d.isToday ? labels.today : labels.special}</em> : null}
        </RadioGroup.Item>
      ))}
    </RadioGroup.Root>
  );
}

/**
 * SevaDayPicker (DESIGN §4.2): the bookable days the server returned (allowed weekdays or a
 * festival's dates, inside the window, before the cut-off; days past the cut-off are not in the
 * list at all). A full day stays visible as "भर गया" and can't be picked. Same tile look as
 * WeekdayDatePicker. The server checks the day and holds the place again at checkout.
 */
export function SevaDayPicker({
  days,
  value,
  onValueChange,
  locale,
  labels,
  label,
}: {
  days: { date: DayKey; left: number }[];
  value: DayKey | null;
  onValueChange: (day: DayKey) => void;
  locale: Locale;
  labels: { full: string; left: (n: number) => string };
  label: string;
}) {
  const fmtWeekday = new Intl.DateTimeFormat(locale === "hi" ? "hi-IN" : "en-IN", { weekday: "short", timeZone: "Asia/Kolkata" });
  const fmtMonth = new Intl.DateTimeFormat(locale === "hi" ? "hi-IN" : "en-IN", { month: "short", timeZone: "Asia/Kolkata" });
  return (
    <RadioGroup.Root aria-label={label} value={value ?? ""} onValueChange={onValueChange} className="grid grid-cols-3 gap-2 sm:grid-cols-5 lg:grid-cols-7">
      {days.map((d) => {
        const date = new Date(`${d.date}T12:00:00+05:30`);
        const full = d.left <= 0;
        const note = full ? labels.full : d.left <= 5 ? labels.left(d.left) : "";
        return (
          <RadioGroup.Item
            key={d.date}
            value={d.date}
            disabled={full}
            aria-label={`${fmtWeekday.format(date)} ${Number(d.date.slice(8))} ${fmtMonth.format(date)}${note ? ` · ${note}` : ""}`}
            className={cn(
              "flex min-h-[84px] flex-col items-center justify-center rounded-[12px] border border-[#f1cf9f] bg-peach px-1.5 py-2.5 text-center text-[12.5px] font-medium text-rd-ink-2 transition-colors",
              "data-[state=checked]:border-sindoor data-[state=checked]:bg-sindoor data-[state=checked]:text-white",
              "disabled:cursor-not-allowed disabled:border-rd-line disabled:bg-white disabled:opacity-60",
              "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sindoor",
            )}
          >
            <span>{fmtWeekday.format(date)}</span>
            <b className="block text-[22px] font-bold leading-tight text-rd-ink in-data-[state=checked]:text-white">{Number(d.date.slice(8))}</b>
            <span className="text-[11.5px]">{fmtMonth.format(date)}</span>
            {note ? <em className={cn("block text-[11px] font-semibold not-italic in-data-[state=checked]:text-white", full ? "text-rd-muted" : "text-sindoor-dark")}>{note}</em> : null}
          </RadioGroup.Item>
        );
      })}
    </RadioGroup.Root>
  );
}
