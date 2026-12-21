/**
 * Visit planner (Plan I, kit PRD YATRA-03): a 1- or 2-day order of the visit for a chosen date.
 * Every time comes from the timings engine (`resolveDay`, so closures, weekday and mela/date
 * rules apply); places come from the caller (content/temple/home.ts `prayagraj.places`). No
 * durations, distances or travel times are invented: the plan is an order, not a timetable.
 *
 * Pure: imports only ./timings.ts, so `node --test` loads it directly (tests/yatra-plan.test.mjs).
 */
import { addDays, resolveDay, toSeconds, type Bilingual, type TimingConfig } from "./timings.ts";

export type PlanStep =
  | { kind: "snan" }
  | { kind: "darshan"; start: string; end: string }
  | { kind: "aarti"; id: string; time: string }
  | { kind: "place"; id: string };

export type PlanDay = {
  date: string;
  weekday: number;
  closed: boolean;
  notes: Bilingual[];
  steps: PlanStep[];
};

export type VisitPlan = {
  days: PlanDay[];
  /** When a chosen day is closed: the next open day within two weeks, else null. */
  nextOpen: string | null;
};

export type PlanInput = {
  date: string;
  days: 1 | 2;
  /** Sangam snan first, early in the morning (the Sangam itself is then not listed as a place). */
  sangam: boolean;
  /** Nearby place ids in the order shown on /yatra; "triveni" is the Sangam. */
  places: readonly string[];
};

const NOON = 12 * 3600;
const LOOKAHEAD = 14;
export const SANGAM_PLACE = "triveni";

function dayPlan(config: TimingConfig, date: string, opts: { snan: boolean; places: readonly string[] }): PlanDay {
  const day = resolveDay(config, date);
  const base = { date, weekday: day.weekday, closed: day.closed, notes: day.notes };
  if (day.closed || !day.darshan.length) return { ...base, closed: true, steps: [] };
  const aartis = [...day.aarti].sort((a, b) => toSeconds(a.time) - toSeconds(b.time));
  const morning = aartis.filter((a) => toSeconds(a.time) < NOON);
  const later = aartis.filter((a) => toSeconds(a.time) >= NOON);
  const first = day.darshan[0];
  const steps: PlanStep[] = [];
  if (opts.snan) steps.push({ kind: "snan" });
  steps.push({ kind: "darshan", start: first.start, end: day.darshan[day.darshan.length - 1].end });
  for (const a of morning) steps.push({ kind: "aarti", id: a.id, time: a.time });
  for (const id of opts.places) steps.push({ kind: "place", id });
  for (const a of later) steps.push({ kind: "aarti", id: a.id, time: a.time });
  return { ...base, steps };
}

/** The plan for `input.date` (and the day after when `days` is 2). Throws on a malformed date. */
export function planVisit(config: TimingConfig, input: PlanInput): VisitPlan {
  const places = input.places.filter((id) => !(input.sangam && id === SANGAM_PLACE));
  const dates = input.days === 2 ? [input.date, addDays(input.date, 1)] : [input.date];
  // Two days: the first is snan + darshan + aarti, the second the nearby places.
  const days = dates.map((date, i) =>
    dayPlan(config, date, {
      snan: input.sangam && i === 0,
      places: input.days === 2 ? (i === 1 ? places : []) : places,
    }),
  );
  let nextOpen: string | null = null;
  if (days.some((d) => d.closed)) {
    for (let i = 1; i <= LOOKAHEAD; i++) {
      const date = addDays(input.date, i);
      const r = resolveDay(config, date);
      if (!r.closed && r.darshan.length && !dates.includes(date)) {
        nextOpen = date;
        break;
      }
    }
  }
  return { days, nextOpen };
}
