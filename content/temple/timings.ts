/**
 * The temple's darshan and aarti schedule: the ONE source for every timing on the site
 * (PRD v2 DARSHAN-10). Read it through lib/timings.ts (`getStatus`, `resolveDay`).
 *
 * Values are from the owner's home-page design (2026-12-20): open daily 5:00 AM – 10:00 PM,
 * Mangala aarti 5:30 AM, Sandhya aarti 7:00 PM. Still to be confirmed by the temple office
 * (docs/owner-todo.md); festival and mela overrides go into `dates` (Plan C4 moves this to the DB).
 */
import type { Localized } from "@/lib/i18n";
import type { TimingConfig } from "@/lib/timings";

export const templeTimings = {
  base: {
    darshan: [{ id: "daily", start: "05:00", end: "22:00" }],
    aarti: [
      { id: "mangala", time: "05:30" },
      { id: "sandhya", time: "19:00" },
    ],
  },
  weekdays: [
    {
      id: "tue-sat",
      weekdays: [2, 6],
      note: { hi: "आज मंगलवार/शनिवार — हनुमान जी का विशेष दिन, प्रातः जल्दी पहुँचें", en: "Tuesday/Saturday — Hanuman ji's special day; come early" },
    },
  ],
  dates: [],
} satisfies TimingConfig;

export const darshanLabels: Record<string, Localized<string>> = {
  daily: { hi: "दर्शन", en: "Darshan" },
};

export const aartiLabels: Record<string, Localized<string>> = {
  mangala: { hi: "मंगला आरती", en: "Mangala Aarti" },
  sandhya: { hi: "संध्या आरती", en: "Sandhya Aarti" },
};
