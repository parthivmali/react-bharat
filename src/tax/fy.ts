import { toDate } from "../format/date.js";

const label = (startYear: number): string => `${startYear}-${String((startYear + 1) % 100).padStart(2, "0")}`;

function fyStartYear(input?: Date | string | number): number {
  const d = input === undefined ? new Date() : toDate(input);
  if (Number.isNaN(d.getTime())) throw new RangeError("Invalid date");
  // Indian financial year runs April (month 3) to March.
  return d.getMonth() >= 3 ? d.getFullYear() : d.getFullYear() - 1;
}

/** Financial year (April–March) for a date, e.g. "2026-27". Defaults to today. */
export function getFinancialYear(date?: Date | string | number): string {
  return label(fyStartYear(date));
}

/** Assessment year for a date: the year after the financial year, e.g. "2027-28". */
export function getAssessmentYear(date?: Date | string | number): string {
  return label(fyStartYear(date) + 1);
}

/**
 * Start and end of a financial year in local time.
 * Accepts "2026-27", "2026-2027" or "FY 2026-27".
 * getFYRange("2026-27") → { start: 1 Apr 2026 00:00:00.000, end: 31 Mar 2027 23:59:59.999 }
 */
export function getFYRange(fy: string): { start: Date; end: Date } {
  const m = /^(?:FY\s*)?(\d{4})-(\d{2}|\d{4})$/i.exec(fy.trim());
  const start = m ? Number(m[1]) : NaN;
  const endYY = m ? Number(m[2]!.slice(-2)) : NaN;
  if (!m || endYY !== (start + 1) % 100 || (m[2]!.length === 4 && Number(m[2]) !== start + 1)) {
    throw new RangeError(`Invalid financial year "${fy}" (expected e.g. "2026-27")`);
  }
  return {
    start: new Date(start, 3, 1, 0, 0, 0, 0),
    end: new Date(start + 1, 2, 31, 23, 59, 59, 999),
  };
}
