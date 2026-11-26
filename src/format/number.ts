/** Rounds half away from zero, avoiding binary float artefacts (1.005 → 1.01). */
export function roundTo(value: number, decimals = 2): number {
  const factor = 10 ** decimals;
  const scaled = Number((Math.abs(value) * factor).toPrecision(15));
  const r = Math.round(scaled) / factor;
  return value < 0 && r !== 0 ? -r : r;
}

/** Inserts Indian digit grouping into a string of digits: "1234567" → "12,34,567". */
export function groupIndianDigits(digits: string): string {
  if (digits.length <= 3) return digits;
  const last3 = digits.slice(-3);
  const rest = digits.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ",");
  return `${rest},${last3}`;
}

/** Formats a number with Indian grouping: 1234567.891 → "12,34,567.89". */
export function formatIndianNumber(value: number, decimals = 0): string {
  if (!Number.isFinite(value)) throw new RangeError(`Cannot format non-finite number: ${value}`);
  const fixed = Math.abs(roundTo(value, decimals)).toFixed(decimals);
  const [int = "0", frac] = fixed.split(".");
  const sign = value < 0 && Number(fixed) !== 0 ? "-" : "";
  return sign + groupIndianDigits(int) + (frac ? `.${frac}` : "");
}
