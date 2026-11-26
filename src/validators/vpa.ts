import { fail, ok, type ValidationResult } from "./common.js";

const VPA_RE = /^[a-z0-9][a-z0-9._-]{1,255}@[a-z][a-z0-9]{1,63}$/;

/** Validates a UPI ID / VPA such as "name@okhdfcbank". Normalized to lowercase. */
export function validateVPA(input: unknown): ValidationResult {
  const value = typeof input === "string" ? input.trim().toLowerCase() : "";
  if (!value) return fail("UPI ID is required");
  if (!value.includes("@")) return fail("UPI ID must contain @ (e.g. name@bank)");
  if (!VPA_RE.test(value)) return fail("Invalid UPI ID (e.g. name@bank)");
  return ok(value);
}

export function isValidVPA(input: unknown): boolean {
  return validateVPA(input).valid;
}
