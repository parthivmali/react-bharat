import { compact, simpleValidator, stripSpaces, type ValidationResult } from "./common.js";

type Validate = (input: unknown) => ValidationResult;

/** TAN: 4 letters, 5 digits, 1 letter, e.g. "DELA12345B". */
export const validateTAN: Validate = simpleValidator({
  label: "TAN",
  length: 10,
  pattern: /^[A-Z]{4}[0-9]{5}[A-Z]$/,
  clean: compact,
  example: "DELA12345B",
});
export const isValidTAN = (input: unknown): boolean => validateTAN(input).valid;

/** Voter ID (EPIC): 3 letters, 7 digits, e.g. "ABC1234567". */
export const validateVoterID: Validate = simpleValidator({
  label: "Voter ID",
  length: 10,
  pattern: /^[A-Z]{3}[0-9]{7}$/,
  clean: compact,
  example: "ABC1234567",
});
export const isValidVoterID = (input: unknown): boolean => validateVoterID(input).valid;

/** Passport: 1 letter, 7 digits, e.g. "A1234567". */
export const validatePassport: Validate = simpleValidator({
  label: "Passport number",
  length: 8,
  pattern: /^[A-Z][0-9]{7}$/,
  clean: stripSpaces,
  example: "A1234567",
});
export const isValidPassport = (input: unknown): boolean => validatePassport(input).valid;

/** UDYAM registration number, e.g. "UDYAM-MH-01-0012345". */
export function validateUDYAM(input: unknown): ValidationResult {
  const value = stripSpaces(input);
  if (!value) return { valid: false, error: "UDYAM number is required" };
  if (!/^UDYAM-[A-Z]{2}-[0-9]{2}-[0-9]{7}$/.test(value)) {
    return { valid: false, error: "Invalid UDYAM number (e.g. UDYAM-MH-01-0012345)" };
  }
  return { valid: true, normalized: value };
}
export const isValidUDYAM = (input: unknown): boolean => validateUDYAM(input).valid;
