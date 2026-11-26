export interface CalculateGSTInput {
  /** The amount. Exclusive of GST by default; set `inclusive` when it already includes GST. */
  amount: number;
  /** GST rate in percent. Any non-negative number is accepted, since slabs change. */
  rate: number;
  /** True when `amount` already includes GST. Default false. */
  inclusive?: boolean;
  /** True for inter-state supply (IGST). False (default) splits into CGST + SGST. */
  interState?: boolean;
}

export interface GSTBreakdown {
  base: number;
  gst: number;
  cgst: number;
  sgst: number;
  igst: number;
  total: number;
}

/** Converts to whole paise, rounding half away from zero without float artefacts. */
function toPaise(value: number): number {
  const p = Math.round(Number((Math.abs(value) * 100).toPrecision(15)));
  return value < 0 ? -p : p;
}

const fromPaise = (p: number): number => (p === 0 ? 0 : p / 100);

/**
 * Splits an amount into base, GST and its components, rounded to 2 decimals.
 * All arithmetic is done in whole paise, so base + gst === total and
 * cgst + sgst === gst always hold exactly.
 */
export function calculateGST({ amount, rate, inclusive = false, interState = false }: CalculateGSTInput): GSTBreakdown {
  if (!Number.isFinite(amount)) throw new RangeError(`amount must be a finite number, got ${amount}`);
  if (!Number.isFinite(rate) || rate < 0) throw new RangeError(`rate must be a non-negative number, got ${rate}`);

  let basePaise: number;
  let gstPaise: number;
  if (inclusive) {
    const totalPaise = toPaise(amount);
    gstPaise = toPaise((totalPaise * rate) / (100 + rate) / 100);
    basePaise = totalPaise - gstPaise;
  } else {
    basePaise = toPaise(amount);
    gstPaise = toPaise((basePaise * rate) / 100 / 100);
  }

  // Give the odd paisa (if any) to CGST so the halves always add up to gst.
  const cgstPaise = interState ? 0 : gstPaise - Math.trunc(gstPaise / 2);
  const sgstPaise = interState ? 0 : gstPaise - cgstPaise;

  return {
    base: fromPaise(basePaise),
    gst: fromPaise(gstPaise),
    cgst: fromPaise(cgstPaise),
    sgst: fromPaise(sgstPaise),
    igst: interState ? fromPaise(gstPaise) : 0,
    total: fromPaise(basePaise + gstPaise),
  };
}
