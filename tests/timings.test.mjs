// Run: pnpm test  (Node ≥ 23.6 loads the .ts module with built-in type stripping)
import assert from "node:assert/strict";
import { test } from "node:test";
import { getTempleStatus, istSecondsOfDay, splitCountdown, toSeconds } from "../lib/timings.ts";

const schedule = {
  darshan: [
    { id: "morning", start: "05:00", end: "12:00" },
    { id: "afternoon", start: "13:00", end: "17:30" },
    { id: "evening", start: "17:30", end: "21:00" },
    { id: "night", start: "21:00", end: "22:30" },
  ],
  aarti: [
    { id: "mangala", time: "04:30" },
    { id: "shringar", time: "07:00" },
    { id: "sandhya", time: "18:30" },
    { id: "shayan", time: "22:00" },
  ],
};

/** An instant given as IST wall-clock time on 24 Nov 2026. */
const ist = (hhmm, day = 24) => new Date(`2026-11-${day}T${hhmm}:00+05:30`);

test("IST seconds of day ignores the machine time zone", () => {
  assert.equal(istSecondsOfDay(ist("00:00")), 0);
  assert.equal(istSecondsOfDay(new Date("2026-11-24T00:00:00Z")), 5.5 * 3600);
});

test("open during a darshan slot, with the slot id", () => {
  const s = getTempleStatus(schedule, ist("18:05"));
  assert.equal(s.open, true);
  assert.equal(s.currentSlotId, "evening");
});

test("closed during the midday rest and after closing", () => {
  assert.equal(getTempleStatus(schedule, ist("12:30")).open, false);
  assert.equal(getTempleStatus(schedule, ist("23:00")).open, false);
  assert.equal(getTempleStatus(schedule, ist("04:59")).open, false);
});

test("slot end is exclusive, start inclusive", () => {
  assert.equal(getTempleStatus(schedule, ist("12:00")).open, false);
  assert.equal(getTempleStatus(schedule, ist("13:00")).currentSlotId, "afternoon");
});

test("next aarti countdown — the reference example (18:05:09 → 00:24:51)", () => {
  const now = new Date(ist("18:05").getTime() + 9_000);
  const s = getTempleStatus(schedule, now);
  assert.equal(s.nextAarti.id, "sandhya");
  assert.equal(s.nextAarti.isTomorrow, false);
  assert.deepEqual(splitCountdown(s.nextAarti.secondsUntil), { h: 0, m: 24, s: 51 });
});

test("after the last aarti the next one is tomorrow's first", () => {
  const s = getTempleStatus(schedule, ist("22:15"));
  assert.equal(s.nextAarti.id, "mangala");
  assert.equal(s.nextAarti.isTomorrow, true);
  assert.equal(s.nextAarti.secondsUntil, (24 * 3600 - toSeconds("22:15")) + toSeconds("04:30"));
});

test("an aarti in progress is marked current for 30 minutes", () => {
  assert.equal(getTempleStatus(schedule, ist("18:40")).currentAartiId, "sandhya");
  assert.equal(getTempleStatus(schedule, ist("19:00")).currentAartiId, null);
});

test("invalid times throw instead of silently mis-computing", () => {
  assert.throws(() => toSeconds("6:3"));
  assert.throws(() => toSeconds("25:00"));
});
