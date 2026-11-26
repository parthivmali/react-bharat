import { fail, ok, type ValidationResult } from "./common.js";

const MOBILE_RE = /^[6-9]\d{9}$/;

/**
 * Strips +91, 91, a leading 0, spaces, hyphens and brackets.
 * Returns the remaining digits (which may or may not be a valid number).
 */
function strip(input: unknown): string {
  if (typeof input !== "string" && typeof input !== "number") return "";
  let v = String(input).replace(/[\s\-()]/g, "");
  if (v.startsWith("+91")) v = v.slice(3);
  else if (v.startsWith("0091")) v = v.slice(4);
  else if (v.length === 12 && v.startsWith("91")) v = v.slice(2);
  else if (v.length === 11 && v.startsWith("0")) v = v.slice(1);
  return v;
}

export function validateMobile(input: unknown): ValidationResult {
  const value = strip(input);
  if (!value) return fail("Mobile number is required");
  if (!/^\d+$/.test(value)) return fail("Mobile number can contain digits only");
  if (value.length !== 10) return fail("Mobile number must be 10 digits");
  if (!MOBILE_RE.test(value)) return fail("Mobile number must start with 6, 7, 8 or 9");
  return ok(value);
}

export function isValidMobile(input: unknown): boolean {
  return validateMobile(input).valid;
}

/** "+91 98765-43210" → "9876543210". Returns null when invalid. */
export function normalizeMobile(input: unknown): string | null {
  return validateMobile(input).normalized ?? null;
}

/** "9876543210" → "+91 98765 43210". Returns null when invalid. */
export function formatMobile(input: unknown): string | null {
  const n = normalizeMobile(input);
  return n ? `+91 ${n.slice(0, 5)} ${n.slice(5)}` : null;
}
