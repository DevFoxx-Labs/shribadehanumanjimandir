/**
 * The one timings engine (PRD v2 DARSHAN-10): every surface that shows a darshan or aarti
 * time (top strip, today card, /darshan, /aarti, JSON-LD opening hours, reminders) resolves
 * it here. A day's schedule = base weekly schedule → weekday rules (e.g. Tue/Sat) → date
 * rules (melas, festivals, closures), later rules winning; a closure on a day is final.
 *
 * Pure and dependency-free (no "@/" imports) so `node --test` loads it directly
 * (tests/timings.test.mjs). All times are IST wall-clock "HH:MM"; dates are IST "YYYY-MM-DD".
 * India has no DST, so IST = UTC+05:30 all year.
 */

export type Bilingual = { hi: string; en: string };

/** `end` ≤ `start` means the slot runs past midnight into the next day ("21:00"–"01:00"). "24:00" is allowed as an end. */
export type DarshanSlot = { id: string; start: string; end: string };
export type AartiSlot = { id: string; time: string };
export type Schedule = { darshan: readonly DarshanSlot[]; aarti: readonly AartiSlot[] };

type RuleBody = {
  id: string;
  /** Replaces the darshan slots on matching days (omit to keep the earlier ones). */
  darshan?: readonly DarshanSlot[];
  /** Replaces the aarti list on matching days (omit to keep the earlier ones). */
  aarti?: readonly AartiSlot[];
  /** Temple closed the whole day (e.g. grahan / eclipse): no darshan, no aarti. Final for that day. */
  closed?: boolean;
  /** "Today's special" line shown on the today card and timing pages. */
  note?: Bilingual;
};
/** Weekdays in IST: 0 = Sunday … 6 = Saturday. */
export type WeekdayRule = RuleBody & { weekdays: readonly number[] };
/** Inclusive IST date range "YYYY-MM-DD". */
export type DateRule = RuleBody & { from: string; to: string };

export type TimingConfig = {
  base: Schedule;
  weekdays?: readonly WeekdayRule[];
  dates?: readonly DateRule[];
};

export type ResolvedDay = Schedule & {
  date: string;
  weekday: number;
  closed: boolean;
  notes: Bilingual[];
  /** Rules applied to this day, in order (for admin previews and debugging). */
  ruleIds: string[];
};

export type TempleStatus = {
  open: boolean;
  /** Darshan slot running now (today's, or yesterday's slot that runs past midnight), or null. */
  currentSlotId: string | null;
  /** Aarti whose 30-minute window contains now (the "अभी" pill). */
  currentAartiId: string | null;
  nextAarti: { id: string; time: string; secondsUntil: number; isTomorrow: boolean; daysAhead: number } | null;
  /** Today's resolved schedule: closure flag and special notes. */
  today: ResolvedDay;
};

const IST_OFFSET_SECONDS = 5.5 * 3600;
const DAY = 86400;
const AARTI_WINDOW_SECONDS = 30 * 60;
/** How far ahead to look for the next aarti when the coming days are closed. */
const LOOKAHEAD_DAYS = 14;

export function toSeconds(hhmm: string): number {
  const match = /^(\d{1,2}):(\d{2})$/.exec(hhmm);
  if (!match) throw new Error(`Invalid time "${hhmm}" (expected HH:MM)`);
  const h = Number(match[1]);
  const m = Number(match[2]);
  if (h > 24 || m > 59 || (h === 24 && m > 0)) throw new Error(`Invalid time "${hhmm}"`);
  return h * 3600 + m * 60;
}

/** Seconds since IST midnight. */
export function istSecondsOfDay(now: Date): number {
  const utc = Math.floor(now.getTime() / 1000);
  return (((utc + IST_OFFSET_SECONDS) % DAY) + DAY) % DAY;
}

/** IST calendar date and weekday of an instant. */
export function istDate(now: Date): { date: string; weekday: number } {
  const shifted = new Date(now.getTime() + IST_OFFSET_SECONDS * 1000);
  return { date: shifted.toISOString().slice(0, 10), weekday: shifted.getUTCDay() };
}

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

/** "2026-12-31" + 1 → "2027-01-01". */
export function addDays(date: string, days: number): string {
  if (!DATE_RE.test(date)) throw new Error(`Invalid date "${date}" (expected YYYY-MM-DD)`);
  const t = Date.UTC(Number(date.slice(0, 4)), Number(date.slice(5, 7)) - 1, Number(date.slice(8, 10)));
  return new Date(t + days * DAY * 1000).toISOString().slice(0, 10);
}

function weekdayOf(date: string): number {
  return new Date(`${addDays(date, 0)}T00:00:00Z`).getUTCDay();
}

const overnight = (slot: DarshanSlot) => toSeconds(slot.end) <= toSeconds(slot.start);

/** The schedule for one IST date after every matching rule (weekday rules first, then date rules). */
export function resolveDay(config: TimingConfig, date: string): ResolvedDay {
  const weekday = weekdayOf(date);
  const day: ResolvedDay = { date, weekday, darshan: config.base.darshan, aarti: config.base.aarti, closed: false, notes: [], ruleIds: [] };
  const rules: RuleBody[] = [
    ...(config.weekdays ?? []).filter((r) => r.weekdays.includes(weekday)),
    ...(config.dates ?? []).filter((r) => r.from <= date && date <= r.to),
  ];
  for (const rule of rules) {
    day.ruleIds.push(rule.id);
    if (rule.note) day.notes.push(rule.note);
    if (rule.closed) day.closed = true;
    if (rule.darshan) day.darshan = rule.darshan;
    if (rule.aarti) day.aarti = rule.aarti;
  }
  if (day.closed) {
    day.darshan = [];
    day.aarti = [];
  }
  return day;
}

const byTime = (a: AartiSlot, b: AartiSlot) => toSeconds(a.time) - toSeconds(b.time);

/** Open/closed, current slot, current aarti and the next aarti for an instant, with all rules applied. */
export function getStatus(config: TimingConfig, now: Date): TempleStatus {
  const s = istSecondsOfDay(now);
  const { date } = istDate(now);
  const today = resolveDay(config, date);
  const yesterday = resolveDay(config, addDays(date, -1));

  const current =
    today.darshan.find((slot) => s >= toSeconds(slot.start) && (overnight(slot) || s < toSeconds(slot.end))) ??
    yesterday.darshan.find((slot) => overnight(slot) && s < toSeconds(slot.end)) ??
    null;

  const todays = [...today.aarti].sort(byTime);
  const running =
    todays.find((a) => s >= toSeconds(a.time) && s < toSeconds(a.time) + AARTI_WINDOW_SECONDS) ??
    // An aarti late yesterday whose window runs past midnight (e.g. 23:45).
    yesterday.aarti.find((a) => toSeconds(a.time) + AARTI_WINDOW_SECONDS > DAY && s < toSeconds(a.time) + AARTI_WINDOW_SECONDS - DAY) ??
    null;

  let nextAarti: TempleStatus["nextAarti"] = null;
  const later = todays.find((a) => toSeconds(a.time) > s);
  if (later) {
    nextAarti = { id: later.id, time: later.time, secondsUntil: toSeconds(later.time) - s, isTomorrow: false, daysAhead: 0 };
  } else {
    for (let ahead = 1; ahead <= LOOKAHEAD_DAYS && !nextAarti; ahead++) {
      const first = [...resolveDay(config, addDays(date, ahead)).aarti].sort(byTime)[0];
      if (first) {
        nextAarti = { id: first.id, time: first.time, secondsUntil: (ahead - 1) * DAY + (DAY - s) + toSeconds(first.time), isTomorrow: ahead === 1, daysAhead: ahead };
      }
    }
  }

  return { open: current !== null, currentSlotId: current?.id ?? null, currentAartiId: running?.id ?? null, nextAarti, today };
}

/** Status from a plain schedule with no rules (component gallery and older callers). */
export function getTempleStatus(schedule: Schedule, now: Date): TempleStatus {
  return getStatus({ base: schedule }, now);
}

/**
 * Problems in a config, as readable strings (empty = valid). The admin timings editor (Plan C4)
 * refuses to save a config with problems; tests use it too.
 */
export function validateConfig(config: TimingConfig): string[] {
  const problems: string[] = [];
  const checkSchedule = (where: string, darshan?: readonly DarshanSlot[], aarti?: readonly AartiSlot[]) => {
    for (const slot of darshan ?? []) {
      try {
        if (toSeconds(slot.start) === toSeconds(slot.end)) problems.push(`${where}: darshan "${slot.id}" starts and ends at the same time`);
      } catch (e) {
        problems.push(`${where}: darshan "${slot.id}": ${(e as Error).message}`);
      }
    }
    for (const a of aarti ?? []) {
      try {
        toSeconds(a.time);
      } catch (e) {
        problems.push(`${where}: aarti "${a.id}": ${(e as Error).message}`);
      }
    }
  };
  checkSchedule("base", config.base.darshan, config.base.aarti);
  const ids = new Set<string>();
  for (const rule of [...(config.weekdays ?? []), ...(config.dates ?? [])]) {
    if (ids.has(rule.id)) problems.push(`duplicate rule id "${rule.id}"`);
    ids.add(rule.id);
    checkSchedule(`rule "${rule.id}"`, rule.darshan, rule.aarti);
  }
  for (const rule of config.weekdays ?? []) {
    if (rule.weekdays.some((d) => !Number.isInteger(d) || d < 0 || d > 6)) problems.push(`rule "${rule.id}": weekdays must be 0–6`);
  }
  for (const rule of config.dates ?? []) {
    if (!DATE_RE.test(rule.from) || !DATE_RE.test(rule.to)) problems.push(`rule "${rule.id}": dates must be YYYY-MM-DD`);
    else if (rule.from > rule.to) problems.push(`rule "${rule.id}": "from" is after "to"`);
  }
  return problems;
}

/** 1491 → { h: 0, m: 24, s: 51 } */
export function splitCountdown(totalSeconds: number): { h: number; m: number; s: number } {
  const t = Math.max(0, Math.floor(totalSeconds));
  return { h: Math.floor(t / 3600), m: Math.floor((t % 3600) / 60), s: t % 60 };
}

const SCHEMA_DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

/**
 * schema.org OpeningHoursSpecification list for the HinduTemple JSON-LD (Plan B8), from a
 * config only: base darshan slots, then weekday rules (later rules win), grouped by identical
 * hours; each date rule becomes a validFrom/validThrough entry, and a closed date is
 * opens = closes = "00:00" (the schema.org convention for "closed").
 */
export function openingHoursSpec(config: TimingConfig): Record<string, unknown>[] {
  const byHours = new Map<string, { days: string[]; opens: string; closes: string }>();
  SCHEMA_DAYS.forEach((day, i) => {
    let slots = config.base.darshan;
    for (const rule of config.weekdays ?? []) if (rule.weekdays.includes(i) && rule.darshan) slots = rule.darshan;
    for (const s of slots) {
      const key = `${s.start}-${s.end}`;
      const entry = byHours.get(key) ?? { days: [], opens: s.start, closes: s.end };
      entry.days.push(day);
      byHours.set(key, entry);
    }
  });
  const spec = (extra: Record<string, unknown>) => ({ "@type": "OpeningHoursSpecification", ...extra });
  const weekly = [...byHours.values()].map((e) => spec({ dayOfWeek: e.days, opens: e.opens, closes: e.closes }));
  const special = (config.dates ?? []).flatMap((r) =>
    r.closed
      ? [spec({ validFrom: r.from, validThrough: r.to, opens: "00:00", closes: "00:00" })]
      : (r.darshan ?? []).map((s) => spec({ validFrom: r.from, validThrough: r.to, opens: s.start, closes: s.end })),
  );
  return [...weekly, ...special];
}
