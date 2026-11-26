import { normalizePINKey } from "./keys.js";
import { createLookup, fetchJSON, type Lookup, type LookupOptions } from "./core.js";

export interface PINLookupResult {
  pin: string;
  district: string;
  state: string;
  /** Names of the post offices served by this PIN. */
  offices: string[];
}

interface IndiaPostResponse {
  Status?: string;
  PostOffice?: { Name?: string; District?: string; State?: string }[] | null;
}

/** Default fetcher: the public India Post API (https://api.postalpincode.in). */
export async function indiaPostFetcher(pin: string, signal: AbortSignal): Promise<PINLookupResult | null> {
  const json = (await fetchJSON(`https://api.postalpincode.in/pincode/${pin}`, signal)) as IndiaPostResponse[] | null;
  const entry = Array.isArray(json) ? json[0] : undefined;
  const offices = entry?.Status === "Success" ? (entry.PostOffice ?? []) : [];
  const first = offices[0];
  if (!first) return null;
  return {
    pin,
    district: first.District ?? "",
    state: first.State ?? "",
    offices: offices.map((o) => o.Name ?? "").filter(Boolean),
  };
}

/**
 * Creates a cached PIN code lookup. By default it calls the public India Post API;
 * pass `fetcher` to use your own backend.
 */
export function createPINLookup(options?: LookupOptions<PINLookupResult>): Lookup<PINLookupResult> {
  return createLookup(normalizePINKey, indiaPostFetcher, options);
}
