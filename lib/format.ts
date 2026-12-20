/**
 * Formatting rules from DESIGN.md §6: times "6:30 PM", dates "24 नवंबर 2026",
 * prices "₹ 2,100" (Indian digit grouping: 1,08,432). Always in IST.
 */
import type { Locale } from "@/lib/i18n";

const TZ = "Asia/Kolkata";

/** "18:30" → "6:30 PM" (same in both languages, as the references show). */
export function formatClock(hhmm: string): string {
  const [h, m] = hhmm.split(":").map(Number);
  const suffix = h >= 12 ? "PM" : "AM";
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${hour12}:${String(m).padStart(2, "0")} ${suffix}`;
}

/** "05:00"–"12:00" → "5:00 AM – 12:00 PM". */
export function formatRange(start: string, end: string): string {
  return `${formatClock(start)} – ${formatClock(end)}`;
}

export function formatINR(amount: number): string {
  return `₹ ${amount.toLocaleString("en-IN")}`;
}

export function formatNumber(value: number): string {
  return value.toLocaleString("en-IN");
}

/** "मंगलवार, 24 नवंबर 2026" / "Tuesday, 24 November 2026". */
export function formatLongDate(date: Date, locale: Locale, withWeekday = true): string {
  return new Intl.DateTimeFormat(locale === "hi" ? "hi-IN" : "en-IN", {
    weekday: withWeekday ? "long" : undefined,
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: TZ,
  }).format(date);
}

/** 24-hour "18:05" in IST, for the top strip. */
export function formatIstTime(date: Date): string {
  return new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: TZ }).format(date);
}
