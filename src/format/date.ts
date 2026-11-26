export type IndianDatePattern = "DD/MM/YYYY" | "DD-MMM-YYYY" | "D MMMM YYYY" | (string & {});

const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

const pad = (n: number): string => String(n).padStart(2, "0");

/**
 * Converts input to a Date. A date-only ISO string ("2026-11-26") is read as a
 * local date, not UTC midnight, so it never shifts a day in Indian or US time zones.
 */
export function toDate(input: Date | string | number): Date {
  if (input instanceof Date) return new Date(input.getTime());
  if (typeof input === "string") {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(input.trim());
    if (m) return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  }
  return new Date(input);
}

/**
 * Formats a date without a date library.
 * Tokens: YYYY, YY, MMMM (November), MMM (Nov), MM (11), M, DD (05), D (5).
 * formatIndianDate("2026-11-05") → "05/11/2026"
 * formatIndianDate("2026-11-05", "DD-MMM-YYYY") → "05-Nov-2026"
 * formatIndianDate("2026-11-05", "D MMMM YYYY") → "5 November 2026"
 */
export function formatIndianDate(
  input: Date | string | number,
  pattern: IndianDatePattern = "DD/MM/YYYY",
): string {
  const d = toDate(input);
  if (Number.isNaN(d.getTime())) throw new RangeError("Invalid date");
  const y = d.getFullYear();
  const mo = d.getMonth();
  const day = d.getDate();
  return pattern.replace(/YYYY|YY|MMMM|MMM|MM|M|DD|D/g, (token) => {
    switch (token) {
      case "YYYY":
        return String(y);
      case "YY":
        return pad(y % 100);
      case "MMMM":
        return MONTHS[mo]!;
      case "MMM":
        return MONTHS[mo]!.slice(0, 3);
      case "MM":
        return pad(mo + 1);
      case "M":
        return String(mo + 1);
      case "DD":
        return pad(day);
      default:
        return String(day);
    }
  });
}
