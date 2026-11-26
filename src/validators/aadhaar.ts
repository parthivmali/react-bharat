import { fail, ok, type ValidationResult } from "./common.js";

// Verhoeff checksum, with its tables computed instead of stored:
// d() is multiplication in the dihedral group D5, p() applies the
// permutation (0 1 5 8 9 4 2 7)(3 6) i times, inv() is the D5 inverse.
const P1 = [1, 5, 7, 6, 2, 8, 3, 0, 9, 4];

const d = (j: number, k: number): number =>
  j < 5 ? ((j + k) % 5) + (k < 5 ? 0 : 5) : ((j - k + 5) % 5) + (k < 5 ? 5 : 0);

function p(i: number, digit: number): number {
  let x = digit;
  for (let n = i % 8; n > 0; n--) x = P1[x]!;
  return x;
}

const inv = (j: number): number => (j < 5 ? (5 - j) % 5 : j);

function verhoeff(digits: string, offset: number): number {
  let c = 0;
  const n = digits.length;
  for (let i = 0; i < n; i++) c = d(c, p(i + offset, Number(digits.charAt(n - 1 - i))));
  return c;
}

/** True when the digit string passes the Verhoeff checksum. */
export function verhoeffCheck(digits: string): boolean {
  return /^\d+$/.test(digits) && verhoeff(digits, 0) === 0;
}

/** Computes the Verhoeff check digit to append to a digit string. */
export function verhoeffGenerate(digits: string): number {
  return inv(verhoeff(digits, 1));
}

export function validateAadhaar(input: unknown): ValidationResult {
  const value = typeof input === "string" ? input.replace(/[\s-]/g, "") : "";
  if (!value) return fail("Aadhaar number is required");
  if (!/^\d{12}$/.test(value)) return fail("Aadhaar number must be 12 digits");
  if (value.charAt(0) === "0" || value.charAt(0) === "1") {
    return fail("Aadhaar number cannot start with 0 or 1");
  }
  if (!verhoeffCheck(value)) return fail("Invalid Aadhaar number (checksum failed)");
  return ok(value);
}

export function isValidAadhaar(input: unknown): boolean {
  return validateAadhaar(input).valid;
}

/** Formats as "1234 5678 9012". Works on partial input too. */
export function formatAadhaar(input: string): string {
  return input.replace(/\D/g, "").slice(0, 12).replace(/(\d{4})(?=\d)/g, "$1 ");
}

/** Masks all but the last four digits: "XXXX XXXX 9012". */
export function maskAadhaar(input: string, maskChar = "X"): string {
  const digits = input.replace(/\D/g, "");
  if (digits.length < 4) return formatAadhaar(digits);
  return formatAadhaar(digits).replace(/\d(?=(?:\s?\d){4})/g, maskChar);
}
