const IST_FORMATTER = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Kolkata",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const MONTH_KEY_RE = /^\d{4}-\d{2}$/;

/** Canonical YYYY-MM-DD date string in Asia/Kolkata (IST). */
export function getTodayIstDate(now: Date = new Date()): string {
  return IST_FORMATTER.format(now);
}

/** Validates YYYY-MM-DD syntax and rejects impossible calendar dates like 2026-02-30. */
export function isValidIsoDate(value: string): boolean {
  if (!ISO_DATE_RE.test(value)) return false;
  const [y, m, d] = value.split("-").map(Number);
  if (m < 1 || m > 12 || d < 1 || d > 31) return false;
  const dt = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
  return (
    dt.getUTCFullYear() === y &&
    dt.getUTCMonth() === m - 1 &&
    dt.getUTCDate() === d
  );
}

/** Validates YYYY-MM syntax with month 01-12. */
export function isValidMonthKey(value: string): boolean {
  if (!MONTH_KEY_RE.test(value)) return false;
  const [, m] = value.split("-").map(Number);
  return m >= 1 && m <= 12;
}

/** Pure UTC-noon arithmetic returning YYYY-MM-DD shifted by deltaDays without TZ drift. */
export function shiftIsoDate(dateStr: string, deltaDays: number): string {
  const [y, m, d] = dateStr.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + deltaDays, 12, 0, 0));
  const yy = String(dt.getUTCFullYear()).padStart(4, "0");
  const mm = String(dt.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(dt.getUTCDate()).padStart(2, "0");
  return `${yy}-${mm}-${dd}`;
}

/** Extracts YYYY-MM from a YYYY-MM-DD date string. */
export function getMonthKey(dateStr: string): string {
  return dateStr.slice(0, 7);
}

/** Shifts a YYYY-MM month key across year boundaries. */
export function shiftMonthKey(monthKey: string, deltaMonths: number): string {
  const [y, m] = monthKey.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1 + deltaMonths, 1, 12, 0, 0));
  const yy = String(dt.getUTCFullYear()).padStart(4, "0");
  const mm = String(dt.getUTCMonth() + 1).padStart(2, "0");
  return `${yy}-${mm}`;
}

/** Returns first and last YYYY-MM-DD dates for a given YYYY-MM month key. */
export function getMonthBounds(monthKey: string): { start: string; end: string } {
  const [y, m] = monthKey.split("-").map(Number);
  const lastDay = new Date(Date.UTC(y, m, 0, 12, 0, 0)).getUTCDate();
  const yy = String(y).padStart(4, "0");
  const mm = String(m).padStart(2, "0");
  const dd = String(lastDay).padStart(2, "0");
  return { start: `${yy}-${mm}-01`, end: `${yy}-${mm}-${dd}` };
}

export interface CalendarCell {
  date: string;
  day: number;
  inMonth: boolean;
}

/** Builds a Monday-first calendar grid (35 or 42 cells) for the given YYYY-MM month key. */
export function buildMonthGrid(monthKey: string): CalendarCell[] {
  const [y, m] = monthKey.split("-").map(Number);
  const firstOfMonth = new Date(Date.UTC(y, m - 1, 1, 12, 0, 0));
  // Convert Sunday=0..Saturday=6 into Monday=0..Sunday=6
  const startOffset = (firstOfMonth.getUTCDay() + 6) % 7;
  const daysInMonth = new Date(Date.UTC(y, m, 0, 12, 0, 0)).getUTCDate();
  const totalCells = startOffset + daysInMonth > 35 ? 42 : 35;

  const firstIso = `${String(y).padStart(4, "0")}-${String(m).padStart(2, "0")}-01`;
  const cells: CalendarCell[] = [];
  for (let i = 0; i < totalCells; i += 1) {
    const date = shiftIsoDate(firstIso, i - startOffset);
    cells.push({
      date,
      day: Number(date.slice(8, 10)),
      inMonth: date.startsWith(monthKey),
    });
  }
  return cells;
}

/** Formats YYYY-MM-DD as "Tuesday, 29 December 2026". */
export function formatDisplayDate(dateStr: string): string {
  if (!isValidIsoDate(dateStr)) return dateStr;
  const [y, m, d] = dateStr.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
  return new Intl.DateTimeFormat("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(dt);
}

/** Formats YYYY-MM-DD as "29 Dec 2026". */
export function formatShortDate(dateStr: string): string {
  if (!isValidIsoDate(dateStr)) return dateStr;
  const [y, m, d] = dateStr.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(dt);
}

/** Formats YYYY-MM as "December 2026". */
export function formatMonthLabel(monthKey: string): string {
  if (!isValidMonthKey(monthKey)) return monthKey;
  const [y, m] = monthKey.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, 1, 12, 0, 0));
  return new Intl.DateTimeFormat("en-IN", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(dt);
}
