import { afterEach, describe, expect, it, vi } from "vitest";
import { calculateGST, getAssessmentYear, getFinancialYear, getFYRange } from "../src/tax/index.js";

describe("calculateGST", () => {
  it("exclusive, intra-state", () => {
    expect(calculateGST({ amount: 1000, rate: 18 })).toEqual({
      base: 1000,
      gst: 180,
      cgst: 90,
      sgst: 90,
      igst: 0,
      total: 1180,
    });
  });
  it("inclusive, inter-state", () => {
    expect(calculateGST({ amount: 1180, rate: 18, inclusive: true, interState: true })).toEqual({
      base: 1000,
      gst: 180,
      cgst: 0,
      sgst: 0,
      igst: 180,
      total: 1180,
    });
  });
  it("splits odd paise so CGST + SGST equals GST exactly", () => {
    const r = calculateGST({ amount: 100.05, rate: 5 }); // gst = 5.0025 → 5.00
    expect(r.cgst + r.sgst).toBeCloseTo(r.gst, 10);
    const odd = calculateGST({ amount: 0.1, rate: 10 }); // gst = 0.01
    expect(odd).toMatchObject({ gst: 0.01, cgst: 0.01, sgst: 0 });
    // brute force: halves always add up, and base + gst always equals total
    for (let paise = 1; paise < 3000; paise += 7) {
      for (const rate of [0.25, 3, 5, 12, 18, 28, 40]) {
        for (const inclusive of [false, true]) {
          const g = calculateGST({ amount: paise / 100, rate, inclusive });
          expect(Math.round(g.cgst * 100) + Math.round(g.sgst * 100)).toBe(Math.round(g.gst * 100));
          expect(Math.round(g.base * 100) + Math.round(g.gst * 100)).toBe(Math.round(g.total * 100));
        }
      }
    }
  });
  it("accepts any rate, including 0 and new slabs", () => {
    expect(calculateGST({ amount: 100, rate: 0 }).total).toBe(100);
    expect(calculateGST({ amount: 100, rate: 40 }).gst).toBe(40);
    expect(calculateGST({ amount: 100, rate: 0.25 }).gst).toBe(0.25);
  });
  it("handles negative amounts (credit notes)", () => {
    expect(calculateGST({ amount: -1000, rate: 18 })).toMatchObject({ gst: -180, cgst: -90, sgst: -90, total: -1180 });
  });
  it("rejects invalid input", () => {
    expect(() => calculateGST({ amount: NaN, rate: 18 })).toThrow(RangeError);
    expect(() => calculateGST({ amount: 1, rate: -1 })).toThrow(RangeError);
    expect(() => calculateGST({ amount: 1, rate: Infinity })).toThrow(RangeError);
  });
});

describe("financial year", () => {
  afterEach(() => {
    vi.useRealTimers();
  });
  it("uses April–March", () => {
    expect(getFinancialYear(new Date(2026, 3, 1))).toBe("2026-27");
    expect(getFinancialYear(new Date(2026, 2, 31))).toBe("2025-26");
    expect(getFinancialYear("2099-12-31")).toBe("2099-00");
    expect(getAssessmentYear(new Date(2026, 3, 1))).toBe("2027-28");
  });
  it("defaults to today", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 10, 26));
    expect(getFinancialYear()).toBe("2026-27");
    expect(getAssessmentYear()).toBe("2027-28");
  });
  it("throws on invalid dates", () => {
    expect(() => getFinancialYear("nope")).toThrow(RangeError);
  });
  it("returns the FY range", () => {
    for (const fy of ["2026-27", "2026-2027", "FY 2026-27", "fy2026-27"]) {
      const { start, end } = getFYRange(fy);
      expect(start).toEqual(new Date(2026, 3, 1, 0, 0, 0, 0));
      expect(end).toEqual(new Date(2027, 2, 31, 23, 59, 59, 999));
    }
    expect(getFYRange("2099-00").end.getFullYear()).toBe(2100);
  });
  it("rejects bad FY strings", () => {
    for (const fy of ["2026-28", "2026", "2026-2028", "abcd-ef"]) {
      expect(() => getFYRange(fy)).toThrow(RangeError);
    }
  });
});
