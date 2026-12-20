/**
 * iCalendar (RFC 5545) for "Add to calendar" (PRD UTSAV-11): built on our server, no third
 * party. All-day events only (festival dates; times come from the timings engine on the page).
 * Pure module: tests import it directly (no `@/` imports).
 */

export type IcsEvent = {
  /** Stable, globally unique id, e.g. "tue-sat@example.org". */
  uid: string;
  title: string;
  description?: string;
  /** First day, "YYYY-MM-DD" (local date of the event). */
  date: string;
  /** Last day inclusive, "YYYY-MM-DD"; defaults to `date`. */
  endDate?: string;
  /** Weekly recurrence, e.g. ["TU", "SA"]. */
  weekly?: ("MO" | "TU" | "WE" | "TH" | "FR" | "SA" | "SU")[];
  url?: string;
  location?: string;
};

const DATE = /^(\d{4})-(\d{2})-(\d{2})$/;

function compactDate(value: string): string {
  const m = DATE.exec(value);
  if (!m) throw new Error(`Invalid date "${value}" (expected YYYY-MM-DD)`);
  const d = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
  if (d.getUTCFullYear() !== Number(m[1]) || d.getUTCMonth() !== Number(m[2]) - 1 || d.getUTCDate() !== Number(m[3])) {
    throw new Error(`Invalid date "${value}"`);
  }
  return `${m[1]}${m[2]}${m[3]}`;
}

/** DTEND of an all-day event is exclusive: the day after the last day. */
function dayAfter(value: string): string {
  const [y, mo, d] = value.split("-").map(Number);
  const next = new Date(Date.UTC(y, mo - 1, d + 1));
  return next.toISOString().slice(0, 10).replace(/-/g, "");
}

/** Escape TEXT values (RFC 5545 §3.3.11): backslash, semicolon, comma, newline. */
export function escapeText(value: string): string {
  return value.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
}

/** Fold lines longer than 75 octets (UTF-8), never splitting a character (RFC 5545 §3.1). */
export function foldLine(line: string): string {
  const enc = new TextEncoder();
  const parts: string[] = [];
  let current = "";
  let bytes = 0;
  for (const ch of line) {
    const size = enc.encode(ch).length;
    const limit = parts.length === 0 ? 75 : 74; // continuation lines start with a space
    if (bytes + size > limit) {
      parts.push(current);
      current = "";
      bytes = 0;
    }
    current += ch;
    bytes += size;
  }
  parts.push(current);
  return parts.join("\r\n ");
}

/** A complete VCALENDAR with one VEVENT. `stamp` = DTSTAMP, UTC "YYYYMMDDTHHMMSSZ". */
export function buildIcs(event: IcsEvent, stamp: string, prodId = "-//Temple portal//Calendar//HI"): string {
  if (!/^\d{8}T\d{6}Z$/.test(stamp)) throw new Error(`Invalid DTSTAMP "${stamp}"`);
  const end = event.endDate ?? event.date;
  if (compactDate(end) < compactDate(event.date)) throw new Error("endDate is before date");
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    `PRODID:${prodId}`,
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${event.uid}`,
    `DTSTAMP:${stamp}`,
    `DTSTART;VALUE=DATE:${compactDate(event.date)}`,
    `DTEND;VALUE=DATE:${dayAfter(end)}`,
    ...(event.weekly?.length ? [`RRULE:FREQ=WEEKLY;BYDAY=${event.weekly.join(",")}`] : []),
    `SUMMARY:${escapeText(event.title)}`,
    ...(event.description ? [`DESCRIPTION:${escapeText(event.description)}`] : []),
    ...(event.location ? [`LOCATION:${escapeText(event.location)}`] : []),
    ...(event.url ? [`URL:${event.url}`] : []),
    "TRANSP:TRANSPARENT",
    "END:VEVENT",
    "END:VCALENDAR",
  ];
  return lines.map(foldLine).join("\r\n") + "\r\n";
}
