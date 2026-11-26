import { validateVPA } from "../validators/vpa.js";

export { validateVPA, isValidVPA } from "../validators/vpa.js";

export interface UPIPaymentParams {
  /** Payee UPI ID (VPA), e.g. "shop@okicici". */
  pa: string;
  /** Payee name. */
  pn?: string;
  /** Amount in rupees. */
  am?: number | string;
  /** Currency. Defaults to "INR". */
  cu?: string;
  /** Transaction note. */
  tn?: string;
  /** Transaction reference ID. */
  tr?: string;
  /** Merchant category code. */
  mc?: string;
}

const ORDER = ["pa", "pn", "am", "cu", "tn", "tr", "mc"] as const;

/**
 * Builds a UPI deep link ("upi://pay?pa=...") that any UPI app can open.
 * Turn it into a QR code with any QR library (for example `qrcode`).
 */
export function buildUPIUrl(params: UPIPaymentParams): string {
  const vpa = validateVPA(params.pa);
  if (!vpa.normalized) throw new TypeError(vpa.error);
  let am: string | undefined;
  if (params.am !== undefined && params.am !== "") {
    const n = Number(params.am);
    if (!Number.isFinite(n) || n <= 0) throw new RangeError(`Invalid UPI amount: ${params.am}`);
    am = n.toFixed(2);
  }
  const values: Record<string, string | undefined> = { ...params, pa: vpa.normalized, am, cu: params.cu ?? "INR" };
  const query = ORDER.filter((k) => values[k] !== undefined && values[k] !== "")
    .map((k) => `${k}=${encodeURIComponent(values[k]!)}`)
    .join("&");
  return `upi://pay?${query}`;
}

/** Parses a "upi://pay?..." link. Returns null when it is not a valid UPI payment link. */
export function parseUPIUrl(url: string): (UPIPaymentParams & Record<string, string | number | undefined>) | null {
  const m = /^upi:\/\/pay\?(.*)$/i.exec(url.trim());
  if (!m) return null;
  const out: Record<string, string | number | undefined> = {};
  for (const pair of m[1]!.split("&")) {
    if (!pair) continue;
    const i = pair.indexOf("=");
    const key = decodeURIComponent(i < 0 ? pair : pair.slice(0, i));
    const raw = i < 0 ? "" : pair.slice(i + 1).replace(/\+/g, " ");
    try {
      out[key] = decodeURIComponent(raw);
    } catch {
      out[key] = raw;
    }
  }
  const vpa = validateVPA(out.pa);
  if (!vpa.normalized) return null;
  if (out.am !== undefined) out.am = Number(out.am);
  return { ...out, pa: vpa.normalized };
}
