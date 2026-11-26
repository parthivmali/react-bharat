import { normalizeIFSCKey } from "./keys.js";
import { createLookup, fetchJSON, type Lookup, type LookupOptions } from "./core.js";

export interface IFSCLookupResult {
  ifsc: string;
  bank: string;
  branch: string;
  address: string;
  city: string;
  state: string;
  upi: boolean;
  neft: boolean;
  rtgs: boolean;
  imps: boolean;
}

interface RazorpayIFSCResponse {
  IFSC?: string;
  BANK?: string;
  BRANCH?: string;
  ADDRESS?: string;
  CITY?: string;
  STATE?: string;
  UPI?: boolean;
  NEFT?: boolean;
  RTGS?: boolean;
  IMPS?: boolean;
}

/** Default fetcher: the public Razorpay IFSC API (https://ifsc.razorpay.com). */
export async function razorpayIFSCFetcher(ifsc: string, signal: AbortSignal): Promise<IFSCLookupResult | null> {
  const json = (await fetchJSON(`https://ifsc.razorpay.com/${ifsc}`, signal)) as RazorpayIFSCResponse | null;
  if (!json || typeof json !== "object" || !json.BANK) return null;
  return {
    ifsc: json.IFSC ?? ifsc,
    bank: json.BANK,
    branch: json.BRANCH ?? "",
    address: json.ADDRESS ?? "",
    city: json.CITY ?? "",
    state: json.STATE ?? "",
    upi: json.UPI === true,
    neft: json.NEFT === true,
    rtgs: json.RTGS === true,
    imps: json.IMPS === true,
  };
}

/**
 * Creates a cached IFSC lookup. By default it calls the public Razorpay IFSC API;
 * pass `fetcher` to use your own backend.
 */
export function createIFSCLookup(options?: LookupOptions<IFSCLookupResult>): Lookup<IFSCLookupResult> {
  return createLookup(normalizeIFSCKey, razorpayIFSCFetcher, options);
}
