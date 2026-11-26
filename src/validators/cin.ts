import { getStateByCode } from "../data/states.js";
import { compact, simpleValidator, type ValidationResult } from "./common.js";

export const validateCIN: (input: unknown) => ValidationResult = simpleValidator({
  label: "CIN",
  length: 21,
  pattern: /^[LU][0-9]{5}[A-Z]{2}[0-9]{4}[A-Z]{3}[0-9]{6}$/,
  clean: compact,
  example: "U72200KA2010PTC052345",
});

export function isValidCIN(input: unknown): boolean {
  return validateCIN(input).valid;
}

const COMPANY_TYPES: Readonly<Record<string, string>> = {
  PLC: "Public Limited Company",
  PTC: "Private Limited Company",
  OPC: "One Person Company",
  GOI: "Government of India Company",
  SGC: "State Government Company",
  FLC: "Financial Lease Company",
  FTC: "Subsidiary of a Foreign Company",
  GAP: "General Association Public",
  GAT: "General Association Private",
  NPL: "Not-for-Profit Licensed Company",
  ULL: "Public Unlimited Liability Company",
  ULT: "Private Unlimited Liability Company",
};

export interface ParsedCIN {
  /** True for "L" (listed), false for "U" (unlisted). */
  listed: boolean;
  /** Five-digit industry (NIC) code. */
  industryCode: string;
  /** State/UT name, or the raw two-letter code when it is not in the state map. */
  state: string;
  stateCode: string;
  year: number;
  /** Three-letter type code, e.g. "PTC". */
  companyType: string;
  /** Readable company type, e.g. "Private Limited Company", or null when unknown. */
  companyTypeName: string | null;
  registrationNumber: string;
}

export function parseCIN(input: unknown): ParsedCIN | null {
  const r = validateCIN(input);
  if (!r.normalized) return null;
  const v = r.normalized;
  const stateCode = v.slice(6, 8);
  const companyType = v.slice(12, 15);
  return {
    listed: v.charAt(0) === "L",
    industryCode: v.slice(1, 6),
    state: getStateByCode(stateCode)?.name ?? stateCode,
    stateCode,
    year: Number(v.slice(8, 12)),
    companyType,
    companyTypeName: COMPANY_TYPES[companyType] ?? null,
    registrationNumber: v.slice(15),
  };
}
