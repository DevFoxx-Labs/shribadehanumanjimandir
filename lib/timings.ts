/**
 * Temple status logic (PRD HOME-01, DARSHAN): open/closed from today's darshan slots and
 * the next aarti with a countdown. Pure and dependency-free (no "@/" imports) so
 * `node --test` can load it directly — see tests/timings.test.mjs.
 * All times are IST wall-clock "HH:MM" strings; India has no DST, so IST = UTC+05:30.
 * Festival / date overrides (TimingOverride) arrive with the CMS in M5.
 */

export type DarshanSlot = { id: string; start: string; end: string };
export type AartiSlot = { id: string; time: string };
export type Schedule = { darshan: readonly DarshanSlot[]; aarti: readonly AartiSlot[] };

export type TempleStatus = {
  open: boolean;
  /** Darshan slot running now, or null when closed. */
  currentSlotId: string | null;
  /** Aarti slot whose time equals or follows now within its 30-minute window (the "अभी" pill). */
  currentAartiId: string | null;
  nextAarti: { id: string; time: string; secondsUntil: number; isTomorrow: boolean } | null;
};

const IST_OFFSET_SECONDS = 5.5 * 3600;
const DAY = 86400;
const AARTI_WINDOW_SECONDS = 30 * 60;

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

export function getTempleStatus(schedule: Schedule, now: Date): TempleStatus {
  const s = istSecondsOfDay(now);

  const current = schedule.darshan.find((slot) => s >= toSeconds(slot.start) && s < toSeconds(slot.end)) ?? null;

  const aartis = [...schedule.aarti].sort((a, b) => toSeconds(a.time) - toSeconds(b.time));
  const running = aartis.find((a) => s >= toSeconds(a.time) && s < toSeconds(a.time) + AARTI_WINDOW_SECONDS) ?? null;

  let nextAarti: TempleStatus["nextAarti"] = null;
  const later = aartis.find((a) => toSeconds(a.time) > s);
  if (later) {
    nextAarti = { id: later.id, time: later.time, secondsUntil: toSeconds(later.time) - s, isTomorrow: false };
  } else if (aartis.length > 0) {
    const first = aartis[0];
    nextAarti = { id: first.id, time: first.time, secondsUntil: DAY - s + toSeconds(first.time), isTomorrow: true };
  }

  return { open: current !== null, currentSlotId: current?.id ?? null, currentAartiId: running?.id ?? null, nextAarti };
}

/** 1491 → { h: 0, m: 24, s: 51 } */
export function splitCountdown(totalSeconds: number): { h: number; m: number; s: number } {
  const t = Math.max(0, Math.floor(totalSeconds));
  return { h: Math.floor(t / 3600), m: Math.floor((t % 3600) / 60), s: t % 60 };
}
