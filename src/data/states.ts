/**
 * The single source of truth for Indian states and union territories.
 * Reused by the GSTIN, vehicle, driving-licence and CIN validators and by
 * the <StateSelect/> component.
 */

export type StateType = "state" | "ut";

export interface IndianState {
  /** Official name. */
  name: string;
  /** Two-letter code used on vehicle registrations, driving licences and CINs. */
  code: string;
  /** Two-digit GST state code (first two digits of a GSTIN). */
  gstCode: string;
  /** "state" or "ut" (union territory). */
  type: StateType;
  /** Other two-letter codes in use (older RTO codes, ROC codes, ISO codes). */
  altCodes?: readonly string[];
  /** Older GST codes that are still valid for existing registrations. */
  altGstCodes?: readonly string[];
}

// Compact source table (keeps the validators bundle small):
// "code gstCode type(s|u) [altCodes,comma,separated] [altGstCodes]" → name
const RAW: readonly [string, string][] = [
  ["AN 35 u", "Andaman and Nicobar Islands"],
  ["AP 37 s - 28", "Andhra Pradesh"],
  ["AR 12 s", "Arunachal Pradesh"],
  ["AS 18 s", "Assam"],
  ["BR 10 s", "Bihar"],
  ["CH 04 u", "Chandigarh"],
  ["CG 22 s CT", "Chhattisgarh"],
  ["DD 26 u DN 25", "Dadra and Nagar Haveli and Daman and Diu"],
  ["DL 07 u", "Delhi"],
  ["GA 30 s", "Goa"],
  ["GJ 24 s", "Gujarat"],
  ["HR 06 s", "Haryana"],
  ["HP 02 s", "Himachal Pradesh"],
  ["JK 01 u", "Jammu and Kashmir"],
  ["JH 20 s", "Jharkhand"],
  ["KA 29 s", "Karnataka"],
  ["KL 32 s", "Kerala"],
  ["LA 38 u", "Ladakh"],
  ["LD 31 u", "Lakshadweep"],
  ["MP 23 s", "Madhya Pradesh"],
  ["MH 27 s", "Maharashtra"],
  ["MN 14 s", "Manipur"],
  ["ML 17 s", "Meghalaya"],
  ["MZ 15 s", "Mizoram"],
  ["NL 13 s", "Nagaland"],
  ["OD 21 s OR", "Odisha"],
  ["PY 34 u", "Puducherry"],
  ["PB 03 s", "Punjab"],
  ["RJ 08 s", "Rajasthan"],
  ["SK 11 s", "Sikkim"],
  ["TN 33 s", "Tamil Nadu"],
  ["TS 36 s TG", "Telangana"],
  ["TR 16 s", "Tripura"],
  ["UP 09 s", "Uttar Pradesh"],
  ["UK 05 s UA,UT,UR", "Uttarakhand"],
  ["WB 19 s", "West Bengal"],
];

export const STATES: readonly IndianState[] = RAW.map(([meta, name]) => {
  const [code = "", gstCode = "", t, alt, altGst] = meta.split(" ");
  const state: IndianState = { name, code, gstCode, type: t === "u" ? "ut" : "state" };
  if (alt && alt !== "-") state.altCodes = alt.split(",");
  if (altGst) state.altGstCodes = [altGst];
  return state;
});

/** GST codes that are valid in a GSTIN but are not a state or UT. */
export const SPECIAL_GST_CODES: Readonly<Record<string, string>> = {
  "97": "Other Territory",
  "99": "Centre Jurisdiction",
};

/** Finds a state or UT by its two-letter code, including older and alternative codes. */
export function getStateByCode(code: string): IndianState | undefined {
  const c = code.trim().toUpperCase();
  return STATES.find((s) => s.code === c || (s.altCodes?.includes(c) ?? false));
}

/** Finds a state or UT by its two-digit GST code. */
export function getStateByGSTCode(gstCode: string | number): IndianState | undefined {
  const c = String(gstCode).trim().padStart(2, "0");
  return STATES.find((s) => s.gstCode === c || (s.altGstCodes?.includes(c) ?? false));
}

/** Finds a state or UT by name (case-insensitive, "&" and "and" treated alike). */
export function getStateByName(name: string): IndianState | undefined {
  const n = normalizeName(name);
  return STATES.find((s) => normalizeName(s.name) === n);
}

function normalizeName(name: string): string {
  return name.toLowerCase().replace(/&/g, "and").replace(/\s+/g, " ").trim();
}
