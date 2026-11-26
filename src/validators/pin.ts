import { getStateByCode } from "../data/states.js";
import { fail, ok, type ValidationResult } from "./common.js";

const PIN_RE = /^[1-9][0-9]{5}$/;

// States/UTs served by each first digit (names come from the shared states table).
const REGIONS: readonly string[] = [
  "",
  "DL HR PB HP JK LA CH",
  "UP UK",
  "RJ GJ DD",
  "MH MP GA CG",
  "AP TS KA",
  "TN KL PY LD",
  "WB OD AS AR MN ML MZ NL TR SK AN",
  "BR JH",
];

export function validatePIN(input: unknown): ValidationResult {
  const value =
    typeof input === "string" || typeof input === "number" ? String(input).replace(/\s/g, "") : "";
  if (!value) return fail("PIN code is required");
  if (!/^\d+$/.test(value)) return fail("PIN code can contain digits only");
  if (value.length !== 6) return fail("PIN code must be 6 digits");
  if (!PIN_RE.test(value)) return fail("PIN code cannot start with 0");
  return ok(value);
}

export function isValidPIN(input: unknown): boolean {
  return validatePIN(input).valid;
}

/**
 * Returns the postal region for a PIN from its first digit, or null when invalid.
 * getPINRegion("380001") → "Rajasthan, Gujarat, Dadra and Nagar Haveli and Daman and Diu"
 * getPINRegion("900001") → "Army Postal Service"
 */
export function getPINRegion(input: unknown): string | null {
  const r = validatePIN(input);
  if (!r.normalized) return null;
  const digit = Number(r.normalized.charAt(0));
  if (digit === 9) return "Army Postal Service";
  return REGIONS[digit]!.split(" ")
    .map((c) => getStateByCode(c)!.name)
    .join(", ");
}
