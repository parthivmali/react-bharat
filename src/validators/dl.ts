import { getStateByCode, type IndianState } from "../data/states.js";
import { compact, fail, ok, type ValidationResult } from "./common.js";

const DL_RE = /^([A-Z]{2})([0-9]{2})([0-9]{4})([0-9]{7})$/;

/**
 * Driving licence: state code + 2-digit RTO + 4-digit year of issue + 7 digits,
 * e.g. "MH12 20110012345" or "MH-12-2011-0012345".
 */
export function validateDrivingLicence(input: unknown): ValidationResult {
  const value = compact(input);
  if (!value) return fail("Driving licence number is required");
  if (value.length !== 15) return fail("Driving licence number must be 15 characters (e.g. MH12 20110012345)");
  const m = DL_RE.exec(value);
  if (!m) return fail("Invalid driving licence format (e.g. MH12 20110012345)");
  if (!getStateByCode(m[1]!)) return fail(`Unknown state code "${m[1]!}"`);
  const year = Number(m[3]);
  if (year < 1900 || year > new Date().getFullYear()) return fail(`Invalid year of issue "${m[3]!}"`);
  return ok(value);
}

export function isValidDrivingLicence(input: unknown): boolean {
  return validateDrivingLicence(input).valid;
}

export interface ParsedDrivingLicence {
  state: IndianState;
  rto: string;
  year: number;
  number: string;
}

export function parseDrivingLicence(input: unknown): ParsedDrivingLicence | null {
  const r = validateDrivingLicence(input);
  if (!r.normalized) return null;
  const v = r.normalized;
  return {
    state: getStateByCode(v.slice(0, 2))!,
    rto: v.slice(2, 4),
    year: Number(v.slice(4, 8)),
    number: v.slice(8),
  };
}
