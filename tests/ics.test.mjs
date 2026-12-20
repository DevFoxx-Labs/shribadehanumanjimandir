// Run: pnpm test (Node ≥ 23.6 loads the .ts module with built-in type stripping)
import assert from "node:assert/strict";
import { test } from "node:test";
import { buildIcs, escapeText, foldLine } from "../lib/ics.ts";

const stamp = "20261220T000000Z";

test("all-day event: DTEND is the exclusive day after the last day, lines end in CRLF", () => {
  const ics = buildIcs({ uid: "a@x", title: "Hanuman Jayanti", date: "2027-04-20" }, stamp);
  assert.match(ics, /DTSTART;VALUE=DATE:20270420\r\n/);
  assert.match(ics, /DTEND;VALUE=DATE:20270421\r\n/);
  assert.ok(ics.startsWith("BEGIN:VCALENDAR\r\n") && ics.endsWith("END:VCALENDAR\r\n"));
  assert.ok(!/[^\r]\n/.test(ics), "every newline is CRLF");
});

test("multi-day range crosses month and year ends", () => {
  assert.match(buildIcs({ uid: "b@x", title: "Mela", date: "2026-12-30", endDate: "2027-01-31" }, stamp), /DTEND;VALUE=DATE:20270201/);
});

test("weekly recurrence emits one RRULE", () => {
  const ics = buildIcs({ uid: "c@x", title: "Tue/Sat", date: "2026-12-22", weekly: ["TU", "SA"] }, stamp);
  assert.match(ics, /RRULE:FREQ=WEEKLY;BYDAY=TU,SA\r\n/);
});

test("text values are escaped so they can't inject properties", () => {
  assert.equal(escapeText("a,b;c\\d\nEND:VEVENT"), "a\\,b\\;c\\\\d\\nEND:VEVENT");
  const ics = buildIcs({ uid: "d@x", title: "x\r\nBEGIN:VALARM", date: "2027-01-01" }, stamp);
  assert.ok(!ics.includes("\r\nBEGIN:VALARM"), "a newline in the title never starts a new line");
});

test("long Devanagari lines fold at ≤ 75 octets without splitting a character", () => {
  const folded = foldLine(`SUMMARY:${"हनुमान जयंती ".repeat(12)}`);
  for (const part of folded.split("\r\n")) assert.ok(new TextEncoder().encode(part).length <= 75);
  assert.equal(folded.replace(/\r\n /g, ""), `SUMMARY:${"हनुमान जयंती ".repeat(12)}`);
});

test("invalid dates and stamps are refused", () => {
  assert.throws(() => buildIcs({ uid: "e@x", title: "t", date: "2027-02-30" }, stamp));
  assert.throws(() => buildIcs({ uid: "e@x", title: "t", date: "2027-01-02", endDate: "2027-01-01" }, stamp));
  assert.throws(() => buildIcs({ uid: "e@x", title: "t", date: "2027-01-01" }, "yesterday"));
});
