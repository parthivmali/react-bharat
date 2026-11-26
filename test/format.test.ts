import { describe, expect, it } from "vitest";
import {
  formatINR,
  formatIndianDate,
  formatIndianNumber,
  groupIndianDigits,
  parseINR,
  roundTo,
  rupeesToWords,
  toDate,
  toWords,
} from "../src/format/index.js";

describe("numbers", () => {
  it("rounds without float artefacts", () => {
    expect(roundTo(1.005)).toBe(1.01);
    expect(roundTo(-1.005)).toBe(-1.01);
    expect(roundTo(-0.001)).toBe(0);
    expect(roundTo(2.5, 0)).toBe(3);
  });
  it("groups Indian style", () => {
    expect(groupIndianDigits("123")).toBe("123");
    expect(groupIndianDigits("1234")).toBe("1,234");
    expect(groupIndianDigits("1234567")).toBe("12,34,567");
    expect(groupIndianDigits("123456789")).toBe("12,34,56,789");
    expect(formatIndianNumber(1234567.891, 2)).toBe("12,34,567.89");
    expect(formatIndianNumber(-1234567)).toBe("-12,34,567");
    expect(formatIndianNumber(-0.001, 2)).toBe("0.00");
    expect(() => formatIndianNumber(Infinity)).toThrow(RangeError);
  });
});

describe("formatINR", () => {
  it("formats styles", () => {
    expect(formatINR(1234567)).toBe("₹12,34,567.00");
    expect(formatINR(-1234567.5)).toBe("-₹12,34,567.50");
    expect(formatINR(1234567, { decimals: 0 })).toBe("₹12,34,567");
    expect(formatINR(1234567, { style: "code" })).toBe("INR 12,34,567.00");
    expect(formatINR(1234567, { style: "plain" })).toBe("12,34,567.00");
  });
  it("compact", () => {
    expect(formatINR(1234567, { style: "compact" })).toBe("₹12.35 L");
    expect(formatINR(123456789, { style: "compact" })).toBe("₹12.35 Cr");
    expect(formatINR(10000000, { style: "compact" })).toBe("₹1 Cr");
    expect(formatINR(1500, { style: "compact" })).toBe("₹1.5K");
    expect(formatINR(999.5, { style: "compact" })).toBe("₹999.5");
    expect(formatINR(100, { style: "compact", decimals: 0 })).toBe("₹100");
    expect(formatINR(-250000, { style: "compact" })).toBe("-₹2.5 L");
  });
  it("words in English (default) and Hindi", () => {
    expect(formatINR(1234567, { style: "words" })).toBe(
      "Twelve Lakh Thirty Four Thousand Five Hundred Sixty Seven Rupees",
    );
    expect(formatINR(1234567, { style: "words", lang: "hi" })).toBe("बारह लाख चौंतीस हज़ार पाँच सौ सड़सठ रुपये");
  });
  it("throws on non-finite", () => {
    expect(() => formatINR(NaN)).toThrow(RangeError);
  });
  it("parses", () => {
    expect(parseINR("₹12,34,567.50")).toBe(1234567.5);
    expect(parseINR("INR 1,000")).toBe(1000);
    expect(parseINR("Rs. 5")).toBe(5);
    expect(parseINR("abc")).toBeNaN();
    expect(parseINR("")).toBeNaN();
  });
});

describe("words", () => {
  it("English", () => {
    expect(toWords(0)).toBe("Zero");
    expect(toWords(15)).toBe("Fifteen");
    expect(toWords(40)).toBe("Forty");
    expect(toWords(101)).toBe("One Hundred One");
    expect(toWords(100000)).toBe("One Lakh");
    expect(toWords(1234567890)).toBe("One Hundred Twenty Three Crore Forty Five Lakh Sixty Seven Thousand Eight Hundred Ninety");
    expect(toWords(-5)).toBe("Minus Five");
    expect(() => toWords(1.5)).toThrow(RangeError);
  });
  it("Hindi", () => {
    expect(toWords(0, "hi")).toBe("शून्य");
    expect(toWords(99, "hi")).toBe("निन्यानबे");
    expect(toWords(100, "hi")).toBe("एक सौ");
    expect(toWords(10000000, "hi")).toBe("एक करोड़");
    expect(toWords(-7, "hi")).toBe("ऋण सात");
  });
  it("rupees with paise", () => {
    expect(rupeesToWords(1)).toBe("One Rupee");
    expect(rupeesToWords(0)).toBe("Zero Rupees");
    expect(rupeesToWords(10.5)).toBe("Ten Rupees and Fifty Paise");
    expect(rupeesToWords(2.01)).toBe("Two Rupees and One Paisa");
    expect(rupeesToWords(-3)).toBe("Minus Three Rupees");
    expect(rupeesToWords(1, "hi")).toBe("एक रुपया");
    expect(rupeesToWords(10.5, "hi")).toBe("दस रुपये और पचास पैसे");
    expect(rupeesToWords(0.01, "hi")).toBe("शून्य रुपये और एक पैसा");
    expect(rupeesToWords(-2, "hi")).toBe("ऋण दो रुपये");
    expect(() => rupeesToWords(Infinity)).toThrow(RangeError);
  });
});

describe("formatIndianDate", () => {
  const d = new Date(2026, 10, 5);
  it("supports the three patterns", () => {
    expect(formatIndianDate(d)).toBe("05/11/2026");
    expect(formatIndianDate(d, "DD-MMM-YYYY")).toBe("05-Nov-2026");
    expect(formatIndianDate(d, "D MMMM YYYY")).toBe("5 November 2026");
  });
  it("supports other tokens", () => {
    expect(formatIndianDate(d, "D/M/YY")).toBe("5/11/26");
  });
  it("reads date-only ISO strings as local dates", () => {
    expect(formatIndianDate("2026-01-01")).toBe("01/01/2026");
    expect(toDate("2026-01-01").getDate()).toBe(1);
    expect(formatIndianDate(d.getTime())).toBe("05/11/2026");
    expect(toDate(d)).not.toBe(d);
  });
  it("throws on invalid dates", () => {
    expect(() => formatIndianDate("not a date")).toThrow(RangeError);
  });
});
