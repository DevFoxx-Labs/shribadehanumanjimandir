// Run: pnpm test  (Node ≥ 23.6 loads the .ts module with built-in type stripping)
import assert from "node:assert/strict";
import { test } from "node:test";
import { addDays, getStatus, getTempleStatus, istDate, istSecondsOfDay, resolveDay, openingHoursSpec, splitCountdown, toSeconds, validateConfig } from "../lib/timings.ts";
import { aartiLabels, darshanLabels, templeTimings } from "../content/temple/timings.ts";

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

// ── Rules: weekdays, date ranges, closures, midnight (PRD v2 DARSHAN-10, §12) ──────────────
// 24 Nov 2026 is a Tuesday; 28 Nov 2026 a Saturday; 25 Nov a Wednesday.

const tueSatNote = { hi: "मंगलवार/शनिवार: विशेष चोला दर्शन", en: "Tuesday/Saturday: special chola darshan" };
const config = {
  base: schedule,
  weekdays: [
    {
      id: "tue-sat",
      weekdays: [2, 6],
      note: tueSatNote,
      darshan: [
        { id: "early", start: "04:00", end: "12:00" },
        { id: "afternoon", start: "13:00", end: "22:30" },
      ],
    },
  ],
  dates: [
    {
      id: "jayanti-24h",
      from: "2026-12-01",
      to: "2026-12-01",
      note: { hi: "आज 24 घंटे दर्शन", en: "24-hour darshan today" },
      darshan: [{ id: "all-day", start: "00:00", end: "24:00" }],
    },
    { id: "mela", from: "2026-12-10", to: "2026-12-12", darshan: [{ id: "mela-night", start: "20:00", end: "02:00" }] },
    { id: "grahan", from: "2026-12-20", to: "2026-12-20", closed: true, note: { hi: "ग्रहण: मंदिर बंद", en: "Eclipse: temple closed" } },
    { id: "grahan-tail", from: "2026-12-21", to: "2026-12-21", closed: true },
  ],
};
const at = (date, hhmm) => new Date(`${date}T${hhmm}:00+05:30`);

test("IST date and weekday, even when UTC is still the previous day", () => {
  assert.deepEqual(istDate(new Date("2026-11-23T20:00:00Z")), { date: "2026-11-24", weekday: 2 });
});

test("addDays crosses month and year ends", () => {
  assert.equal(addDays("2026-12-31", 1), "2027-01-01");
  assert.equal(addDays("2027-03-01", -1), "2027-02-28");
  assert.throws(() => addDays("2026-1-1", 1));
});

test("base schedule on a normal weekday; no notes", () => {
  const day = resolveDay(config, "2026-11-25");
  assert.deepEqual(day.ruleIds, []);
  assert.equal(day.darshan, schedule.darshan);
  assert.deepEqual(day.notes, []);
});

test("Tuesday/Saturday rule replaces darshan, keeps aarti, adds today's special", () => {
  for (const date of ["2026-11-24", "2026-11-28"]) {
    const day = resolveDay(config, date);
    assert.deepEqual(day.ruleIds, ["tue-sat"]);
    assert.equal(day.darshan[0].id, "early");
    assert.equal(day.aarti, schedule.aarti);
    assert.deepEqual(day.notes, [tueSatNote]);
  }
  assert.equal(getStatus(config, at("2026-11-24", "04:15")).currentSlotId, "early");
  assert.equal(getStatus(config, at("2026-11-25", "04:15")).open, false);
});

test("a date rule wins over the weekday rule on the same day", () => {
  // 1 Dec 2026 is a Tuesday: both rules match, the date rule is applied last.
  const day = resolveDay(config, "2026-12-01");
  assert.deepEqual(day.ruleIds, ["tue-sat", "jayanti-24h"]);
  assert.equal(day.darshan[0].id, "all-day");
  assert.equal(day.notes.length, 2);
  assert.equal(getStatus(config, at("2026-12-01", "02:30")).currentSlotId, "all-day");
  assert.equal(getStatus(config, at("2026-12-01", "23:59")).open, true);
});

test("a slot running past midnight is open after midnight, from yesterday's schedule", () => {
  assert.equal(getStatus(config, at("2026-12-10", "23:30")).currentSlotId, "mela-night");
  // 13 Dec is outside the range, but the 12 Dec slot still runs until 02:00.
  assert.equal(getStatus(config, at("2026-12-13", "01:30")).currentSlotId, "mela-night");
  assert.equal(getStatus(config, at("2026-12-13", "02:00")).open, false);
});

test("an aarti window that crosses midnight stays current after midnight", () => {
  const late = { base: { darshan: [], aarti: [{ id: "late", time: "23:45" }] } };
  assert.equal(getStatus(late, at("2026-11-25", "00:10")).currentAartiId, "late");
  assert.equal(getStatus(late, at("2026-11-25", "00:16")).currentAartiId, null);
});

test("a closure day has no darshan and no aarti; the note explains it", () => {
  const s = getStatus(config, at("2026-12-20", "10:00"));
  assert.equal(s.open, false);
  assert.equal(s.today.closed, true);
  assert.deepEqual(s.today.darshan, []);
  assert.equal(s.today.notes[0].en, "Eclipse: temple closed");
});

test("next aarti skips closed days and counts the days ahead", () => {
  // After 22:00 on 19 Dec: 20 and 21 Dec are closed → next is Mangala on 22 Dec.
  const s = getStatus(config, at("2026-12-19", "22:30"));
  assert.equal(s.nextAarti.id, "mangala");
  assert.equal(s.nextAarti.daysAhead, 3);
  assert.equal(s.nextAarti.isTomorrow, false);
  assert.equal(s.nextAarti.secondsUntil, 2 * 86400 + (86400 - toSeconds("22:30")) + toSeconds("04:30"));
});

test("next aarti is null when nothing is scheduled within the lookahead", () => {
  assert.equal(getStatus({ base: { darshan: [], aarti: [] } }, at("2026-11-25", "10:00")).nextAarti, null);
});

test("validateConfig accepts the sample and reports each kind of problem", () => {
  assert.deepEqual(validateConfig(config), []);
  const bad = {
    base: { darshan: [{ id: "x", start: "05:00", end: "05:00" }], aarti: [{ id: "y", time: "7:5" }] },
    weekdays: [{ id: "dup", weekdays: [7] }],
    dates: [{ id: "dup", from: "2026-12-05", to: "2026-12-01" }],
  };
  const problems = validateConfig(bad);
  assert.equal(problems.length, 5, problems.join("\n"));
});

test("the temple's own timing config is valid and every slot has a label", () => {
  assert.deepEqual(validateConfig(templeTimings), []);
  for (const slot of templeTimings.base.darshan) assert.ok(darshanLabels[slot.id], `label for darshan slot ${slot.id}`);
  for (const aarti of templeTimings.base.aarti) assert.ok(aartiLabels[aarti.id], `label for aarti ${aarti.id}`);
});

test("openingHoursSpec groups days by hours, applies weekday rules and marks closed dates", () => {
  const spec = openingHoursSpec({
    base: { darshan: [{ id: "d", start: "05:00", end: "22:00" }], aarti: [] },
    weekdays: [{ id: "tue", weekdays: [2], darshan: [{ id: "d", start: "04:00", end: "23:00" }] }],
    dates: [
      { id: "grahan", from: "2027-03-03", to: "2027-03-03", closed: true },
      { id: "mela", from: "2027-01-14", to: "2027-01-15", darshan: [{ id: "d", start: "03:00", end: "23:30" }] },
    ],
  });
  assert.equal(spec.length, 4);
  assert.deepEqual(spec[0], { "@type": "OpeningHoursSpecification", dayOfWeek: ["Sunday", "Monday", "Wednesday", "Thursday", "Friday", "Saturday"], opens: "05:00", closes: "22:00" });
  assert.deepEqual(spec[1].dayOfWeek, ["Tuesday"]);
  assert.equal(spec[1].opens, "04:00");
  assert.deepEqual(spec[2], { "@type": "OpeningHoursSpecification", validFrom: "2027-03-03", validThrough: "2027-03-03", opens: "00:00", closes: "00:00" });
  assert.equal(spec[3].validFrom, "2027-01-14");
});

test("openingHoursSpec of the temple's config covers all seven days", () => {
  const days = openingHoursSpec(templeTimings).flatMap((s) => s.dayOfWeek ?? []);
  assert.equal(new Set(days).size, 7);
});
