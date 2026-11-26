import { getStateByGSTCode, SPECIAL_GST_CODES } from "../data/states.js";
import { compact, fail, ok, type ValidationResult } from "./common.js";

const GSTIN_RE = /^[0-9]{2}[A-Z]{3}[ABCFGHJLPT][A-Z][0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/;
const CHARS = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ";

/** Computes the GSTIN check character for the first 14 characters. */
export function computeGSTINChecksum(first14: string): string {
  let sum = 0;
  for (let i = 0; i < 14; i++) {
    const product = CHARS.indexOf(first14.charAt(i)) * (i % 2 === 0 ? 1 : 2);
    sum += Math.floor(product / 36) + (product % 36);
  }
  return CHARS.charAt((36 - (sum % 36)) % 36);
}

export function validateGSTIN(input: unknown): ValidationResult {
  const value = compact(input);
  if (!value) return fail("GSTIN is required");
  if (value.length !== 15) return fail("GSTIN must be 15 characters (e.g. 27AAPFU0939F1ZV)");
  if (!GSTIN_RE.test(value)) return fail("Invalid GSTIN format (e.g. 27AAPFU0939F1ZV)");
  const stateCode = value.slice(0, 2);
  if (!getStateByGSTCode(stateCode) && !SPECIAL_GST_CODES[stateCode]) {
    return fail(`Invalid GSTIN state code "${stateCode}"`);
  }
  if (computeGSTINChecksum(value) !== value.charAt(14)) return fail("Invalid GSTIN checksum");
  return ok(value);
}

export function isValidGSTIN(input: unknown): boolean {
  return validateGSTIN(input).valid;
}

/** Returns the state/UT name for a GSTIN (from its first two digits), or null. */
export function getGSTINState(input: unknown): string | null {
  const r = validateGSTIN(input);
  if (!r.normalized) return null;
  const code = r.normalized.slice(0, 2);
  return getStateByGSTCode(code)?.name ?? SPECIAL_GST_CODES[code] ?? null;
}

/** Returns the PAN embedded in a valid GSTIN (characters 3–12), or null. */
export function getPANFromGSTIN(input: unknown): string | null {
  const r = validateGSTIN(input);
  return r.normalized ? r.normalized.slice(2, 12) : null;
}
