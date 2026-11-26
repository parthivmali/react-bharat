import { getStateByCode, type IndianState } from "../data/states.js";
import { compact, fail, ok, type ValidationResult } from "./common.js";

const STANDARD_RE = /^([A-Z]{2})([0-9]{2})([A-Z]{1,3})([0-9]{4})$/;
const BH_RE = /^[0-9]{2}BH[0-9]{4}[A-Z]{1,2}$/;

export type VehicleNumberType = "standard" | "bh";

export function validateVehicleNumber(input: unknown): ValidationResult {
  const value = compact(input);
  if (!value) return fail("Vehicle number is required");
  if (BH_RE.test(value)) return ok(value);
  const m = STANDARD_RE.exec(value);
  if (!m) return fail("Invalid vehicle number (e.g. GJ 01 AB 1234 or 22 BH 1234 AA)");
  if (!getStateByCode(m[1]!)) return fail(`Unknown state code "${m[1]!}"`);
  return ok(value);
}

export function isValidVehicleNumber(input: unknown): boolean {
  return validateVehicleNumber(input).valid;
}

/** "standard" (e.g. GJ01AB1234), "bh" (Bharat series, e.g. 22BH1234AA) or null when invalid. */
export function getVehicleNumberType(input: unknown): VehicleNumberType | null {
  const r = validateVehicleNumber(input);
  if (!r.normalized) return null;
  return BH_RE.test(r.normalized) ? "bh" : "standard";
}

/**
 * "gj01ab1234" → "GJ 01 AB 1234", "22bh1234aa" → "22 BH 1234 AA".
 * Splits runs of letters and digits, so it also works on partial input while typing.
 */
export function formatVehicleNumber(input: string): string {
  return (compact(input).replace(/[^A-Z0-9]/g, "").match(/[A-Z]+|[0-9]+/g) ?? []).join(" ");
}

/** The registering state for a standard number. BH-series numbers have no state, so this returns null. */
export function getVehicleState(input: unknown): IndianState | null {
  const r = validateVehicleNumber(input);
  if (!r.normalized || BH_RE.test(r.normalized)) return null;
  return getStateByCode(r.normalized.slice(0, 2)) ?? null;
}
