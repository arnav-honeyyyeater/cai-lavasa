import { isValidIsoDate, shiftIsoDate } from "@/lib/date-utils";

export interface IcsEventInput {
  id: string;
  slug?: string | null;
  title: string;
  eventDate: string; // YYYY-MM-DD (IST)
  startTime?: string | null; // HH:MM (IST)
  endTime?: string | null; // HH:MM (IST)
  venue?: string | null;
  summary: string;
  url?: string | null;
  dtStamp?: Date;
}

const TIME_HH_MM_RE = /^([01]\d|2[0-3]):([0-5]\d)$/;

/** Escapes TEXT values according to RFC 5545 Section 3.3.11. */
export function escapeIcsText(value: string): string {
  return value
    .replace(/\r\n/g, "\n")
    .replace(/\r/g, "\n")
    .replace(/\\/g, "\\\\")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,")
    .replace(/\n/g, "\\n");
}

/** Folds a single iCalendar content line at 75 UTF-8 octets using CRLF + SPACE. */
export function foldIcsLine(line: string): string {
  const encoder = new TextEncoder();
  if (encoder.encode(line).length <= 75) {
    return line;
  }

  const parts: string[] = [];
  let current = "";
  let currentBytes = 0;
  let limit = 75;

  for (const ch of line) {
    const chBytes = encoder.encode(ch).length;
    if (currentBytes + chBytes > limit && current.length > 0) {
      parts.push(current);
      current = ` ${ch}`;
      currentBytes = 1 + chBytes;
      limit = 75;
    } else {
      current += ch;
      currentBytes += chBytes;
    }
  }
  if (current.length > 0) {
    parts.push(current);
  }
  return parts.join("\r\n");
}

function formatUtcTimestamp(dt: Date): string {
  const yy = String(dt.getUTCFullYear()).padStart(4, "0");
  const mm = String(dt.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(dt.getUTCDate()).padStart(2, "0");
  const hh = String(dt.getUTCHours()).padStart(2, "0");
  const min = String(dt.getUTCMinutes()).padStart(2, "0");
  const ss = String(dt.getUTCSeconds()).padStart(2, "0");
  return `${yy}${mm}${dd}T${hh}${min}${ss}Z`;
}

/** Converts an IST YYYY-MM-DD + HH:MM pair into a UTC Date (IST = UTC+05:30). */
function istToUtcDate(dateStr: string, timeStr: string): Date {
  const [y, m, d] = dateStr.split("-").map(Number);
  const match = timeStr.match(TIME_HH_MM_RE);
  if (!match) {
    throw new Error(`Invalid HH:MM time: ${timeStr}`);
  }
  const hh = Number(match[1]);
  const mm = Number(match[2]);
  const utcMs = Date.UTC(y, m - 1, d, hh, mm, 0) - 330 * 60_000;
  return new Date(utcMs);
}

function parseValidTime(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  return TIME_HH_MM_RE.test(trimmed) ? trimmed : null;
}

/** Produces a safe ASCII attachment filename ending in .ics. */
export function buildIcsFilename(slugOrTitle: string): string {
  const slug = slugOrTitle
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 72);
  return `${slug || "cai-event"}.ics`;
}

/** Generates a complete RFC 5545 iCalendar payload with CRLF line endings. */
export function generateEventIcs(input: IcsEventInput): string {
  if (!isValidIsoDate(input.eventDate)) {
    throw new Error(`Invalid eventDate for .ics export: ${input.eventDate}`);
  }

  const startTime = parseValidTime(input.startTime);
  const endTime = parseValidTime(input.endTime);
  const dtStamp = formatUtcTimestamp(input.dtStamp ?? new Date());
  const uid = `${input.id.replace(/[^a-zA-Z0-9-]/g, "")}@cai-lavasa.christuniversity.in`;

  let dtStartLine: string;
  let dtEndLine: string;

  if (startTime) {
    const startUtc = istToUtcDate(input.eventDate, startTime);
    let endUtc: Date;
    if (endTime) {
      endUtc = istToUtcDate(input.eventDate, endTime);
      if (endUtc.getTime() <= startUtc.getTime()) {
        endUtc = new Date(startUtc.getTime() + 2 * 60 * 60_000);
      }
    } else {
      endUtc = new Date(startUtc.getTime() + 2 * 60 * 60_000);
    }
    dtStartLine = `DTSTART:${formatUtcTimestamp(startUtc)}`;
    dtEndLine = `DTEND:${formatUtcTimestamp(endUtc)}`;
  } else {
    const compactStart = input.eventDate.replace(/-/g, "");
    const compactEnd = shiftIsoDate(input.eventDate, 1).replace(/-/g, "");
    dtStartLine = `DTSTART;VALUE=DATE:${compactStart}`;
    dtEndLine = `DTEND;VALUE=DATE:${compactEnd}`;
  }

  const rawLines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//CAI Lavasa//Events Observatory//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${uid}`,
    `DTSTAMP:${dtStamp}`,
    dtStartLine,
    dtEndLine,
    `SUMMARY:${escapeIcsText(input.title.trim())}`,
    `DESCRIPTION:${escapeIcsText(input.summary.trim())}`,
  ];

  if (input.venue && input.venue.trim()) {
    rawLines.push(`LOCATION:${escapeIcsText(input.venue.trim())}`);
  }
  if (input.url && input.url.trim()) {
    rawLines.push(`URL:${input.url.trim().replace(/[\r\n]/g, "")}`);
  }

  rawLines.push("END:VEVENT", "END:VCALENDAR");

  return `${rawLines.map(foldIcsLine).join("\r\n")}\r\n`;
}
