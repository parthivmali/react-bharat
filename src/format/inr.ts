import { formatIndianNumber, roundTo } from "./number.js";
import { rupeesToWords, type WordsLang } from "./words.js";

export type INRStyle = "symbol" | "code" | "plain" | "compact" | "words";

export interface FormatINROptions {
  /**
   * symbol: "₹12,34,567.00" (default) · code: "INR 12,34,567.00" · plain: "12,34,567.00"
   * compact: "₹12.35 L" · words: "Twelve Lakh ... Rupees"
   */
  style?: INRStyle;
  /** Decimal places. Defaults to 2 (and to at most 2 for compact). */
  decimals?: number;
  /** Language for style "words". Defaults to "en". */
  lang?: WordsLang;
}

const trimZeros = (s: string): string => (s.includes(".") ? s.replace(/0+$/, "").replace(/\.$/, "") : s);

function compact(amount: number, decimals: number): string {
  const abs = Math.abs(amount);
  const sign = amount < 0 ? "-" : "";
  const units: [number, string][] = [
    [1e7, " Cr"],
    [1e5, " L"],
    [1e3, "K"],
  ];
  for (const [size, suffix] of units) {
    if (abs >= size) return `${sign}₹${trimZeros(formatIndianNumber(roundTo(abs / size, decimals), decimals))}${suffix}`;
  }
  return `${sign}₹${trimZeros(formatIndianNumber(abs, decimals))}`;
}

/**
 * Formats an amount in Indian Rupees.
 * formatINR(1234567) → "₹12,34,567.00"
 * formatINR(1234567, { style: "words", lang: "hi" }) → "बारह लाख चौंतीस हज़ार पाँच सौ सड़सठ रुपये"
 */
export function formatINR(amount: number, options: FormatINROptions = {}): string {
  const { style = "symbol", decimals = 2, lang = "en" } = options;
  if (!Number.isFinite(amount)) throw new RangeError(`Cannot format non-finite amount: ${amount}`);
  switch (style) {
    case "words":
      return rupeesToWords(amount, lang);
    case "compact":
      return compact(amount, Math.min(decimals, 2));
    case "plain":
      return formatIndianNumber(amount, decimals);
    case "code":
      return `INR ${formatIndianNumber(amount, decimals)}`;
    default: {
      const s = formatIndianNumber(amount, decimals);
      return s.startsWith("-") ? `-₹${s.slice(1)}` : `₹${s}`;
    }
  }
}

/** Parses "₹12,34,567.50", "INR 1,000" or "12.5" into a number. Returns NaN when not a number. */
export function parseINR(input: string): number {
  const cleaned = input.replace(/₹|INR|Rs\.?|,|\s/gi, "");
  return cleaned && /^-?\d*\.?\d+$/.test(cleaned) ? Number(cleaned) : NaN;
}
