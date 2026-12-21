/**
 * Seva booking rules (PRD SEVA-11/15, Plan E2/E5), pure functions so the booking page, the
 * catalogue entry and the cancel/reschedule service all use the same ones. Every date is an
 * IST calendar day "YYYY-MM-DD"; every time is a real instant (UTC Date).
 */
export const BOOKING_WINDOW_DAYS = 14;
/** Event-linked sevas (UTSAV-12) can be booked further ahead: a festival is known in advance. */
export const EVENT_WINDOW_DAYS = 90;
export const MAX_FAMILY_NAMES = 5;
export const WISH_MAX = 200;
/** Self-service reschedules per booking; after that, through the office. */
export const MAX_SELF_RESCHEDULES = 1;

const DAY_MS = 24 * 60 * 60 * 1000;
const IST_OFFSET_MS = 330 * 60 * 1000;
export const isoDay = /^\d{4}-\d{2}-\d{2}$/;

export function istDay(now: Date): string {
  return new Date(now.getTime() + IST_OFFSET_MS).toISOString().slice(0, 10);
}

export function addDays(day: string, n: number): string {
  return new Date(Date.parse(`${day}T00:00:00Z`) + n * DAY_MS).toISOString().slice(0, 10);
}

/** 0 = Sunday … 6 = Saturday. */
export function weekdayOf(day: string): number {
  return new Date(`${day}T00:00:00Z`).getUTCDay();
}

export function validDay(day: unknown): day is string {
  return typeof day === "string" && isoDay.test(day) && !Number.isNaN(Date.parse(`${day}T00:00:00Z`)) && new Date(`${day}T00:00:00Z`).toISOString().slice(0, 10) === day;
}

/** The instant a seva starts on `day` (IST). */
export function startsAt(day: string, startMinute: number): Date {
  return new Date(Date.parse(`${day}T00:00:00Z`) - IST_OFFSET_MS + startMinute * 60_000);
}

export function maskToWeekdays(mask: number): number[] {
  return [0, 1, 2, 3, 4, 5, 6].filter((d) => (mask & (1 << d)) !== 0);
}

export function weekdaysToMask(days: readonly number[]): number {
  return days.reduce((m, d) => (Number.isInteger(d) && d >= 0 && d <= 6 ? m | (1 << d) : m), 0);
}

export type DayRule = { startMinute: number; weekdayMask: number; utsavSlug: string | null; bookingCutoffHours: number };

/** Booking for `day` closes this long before the start. */
export function bookingClosesAt(rule: DayRule, day: string): Date {
  return new Date(startsAt(day, rule.startMinute).getTime() - rule.bookingCutoffHours * 3600_000);
}

/**
 * The days a devotee may pick (before capacity): within the window, an allowed weekday (or a
 * live festival date for an event-linked seva) and not yet past the booking cut-off. Days past
 * the cut-off are left out entirely (DESIGN §4.2: hidden, not greyed).
 */
export function candidateDays(rule: DayRule, now: Date, utsavDays: readonly string[] = []): string[] {
  const today = istDay(now);
  const window = rule.utsavSlug ? EVENT_WINDOW_DAYS : BOOKING_WINDOW_DAYS;
  const last = addDays(today, window - 1);
  const pool = rule.utsavSlug ? [...new Set(utsavDays)].filter((d) => validDay(d) && d >= today && d <= last).sort() : Array.from({ length: window }, (_, i) => addDays(today, i)).filter((d) => (rule.weekdayMask & (1 << weekdayOf(d))) !== 0);
  return pool.filter((d) => bookingClosesAt(rule, d).getTime() > now.getTime());
}

export function isBookableDay(rule: DayRule, day: string, now: Date, utsavDays: readonly string[] = []): boolean {
  return validDay(day) && candidateDays(rule, now, utsavDays).includes(day);
}

/** Self-service changes (cancel, reschedule) close this long before the start (rule shown before payment). */
export function selfServiceOpen(booking: { startsAt: Date; cancelCutoffHours: number }, now: Date): boolean {
  return now.getTime() < booking.startsAt.getTime() - booking.cancelCutoffHours * 3600_000;
}

/** Whole paise, rounded down: never refund more than was paid. */
export function refundFor(amountPaise: number, percent: number): number {
  if (!Number.isSafeInteger(amountPaise) || amountPaise <= 0 || !Number.isInteger(percent) || percent < 0 || percent > 100) throw new Error("bad refund input");
  return Math.floor((amountPaise * percent) / 100);
}

/** When the proof is due (PRD SEVA-13 SLA): start + SLA hours. Past it and not sent = red on the dashboard. */
export function proofDueAt(startsAtValue: Date, slaHours: number): Date {
  return new Date(startsAtValue.getTime() + slaHours * 3600_000);
}
