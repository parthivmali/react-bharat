import { compact, simpleValidator, type ValidationResult } from "./common.js";

export const validateIFSC: (input: unknown) => ValidationResult = simpleValidator({
  label: "IFSC",
  length: 11,
  pattern: /^[A-Z]{4}0[A-Z0-9]{6}$/,
  clean: compact,
  example: "SBIN0000300",
});

export function isValidIFSC(input: unknown): boolean {
  return validateIFSC(input).valid;
}

/** Returns the four-letter bank code from a valid IFSC, e.g. "SBIN". */
export function getBankCode(input: unknown): string | null {
  const r = validateIFSC(input);
  return r.normalized ? r.normalized.slice(0, 4) : null;
}
