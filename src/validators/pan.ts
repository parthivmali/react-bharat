import { compact, fail, ok, type ValidationResult } from "./common.js";

const PAN_RE = /^[A-Z]{3}[ABCFGHJLPT][A-Z][0-9]{4}[A-Z]$/;

const HOLDER_TYPES: Readonly<Record<string, string>> = {
  A: "Association of Persons",
  B: "Body of Individuals",
  C: "Company",
  F: "Firm",
  G: "Government",
  H: "Hindu Undivided Family",
  J: "Artificial Juridical Person",
  L: "Local Authority",
  P: "Individual",
  T: "Trust",
};

export function validatePAN(input: unknown): ValidationResult {
  const value = compact(input);
  if (!value) return fail("PAN is required");
  if (value.length !== 10) return fail("PAN must be 10 characters (e.g. ABCPE1234F)");
  if (!PAN_RE.test(value)) return fail("Invalid PAN format (e.g. ABCPE1234F)");
  return ok(value);
}

export function isValidPAN(input: unknown): boolean {
  return validatePAN(input).valid;
}

/** Returns the holder type from the 4th character, e.g. "Individual" or "Company". */
export function getPANHolderType(input: unknown): string | null {
  const r = validatePAN(input);
  return r.normalized ? (HOLDER_TYPES[r.normalized.charAt(3)] ?? null) : null;
}
