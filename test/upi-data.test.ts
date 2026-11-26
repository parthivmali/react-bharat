import { describe, expect, it } from "vitest";
import { buildUPIUrl, isValidVPA, parseUPIUrl } from "../src/upi/index.js";
import { STATES, getStateByCode, getStateByGSTCode, getStateByName, SPECIAL_GST_CODES } from "../src/data/index.js";

describe("UPI", () => {
  it("builds a link", () => {
    expect(buildUPIUrl({ pa: "Shop@OKICICI", pn: "Shop & Co", am: 499, tn: "Order #12" })).toBe(
      "upi://pay?pa=shop%40okicici&pn=Shop%20%26%20Co&am=499.00&cu=INR&tn=Order%20%2312",
    );
    expect(buildUPIUrl({ pa: "a.b@ybl", am: "" })).toBe("upi://pay?pa=a.b%40ybl&cu=INR");
  });
  it("rejects bad input", () => {
    expect(() => buildUPIUrl({ pa: "nope" })).toThrow(TypeError);
    expect(() => buildUPIUrl({ pa: "ab@ybl", am: -1 })).toThrow(RangeError);
    expect(() => buildUPIUrl({ pa: "ab@ybl", am: "x" })).toThrow(RangeError);
  });
  it("round-trips through parse", () => {
    const url = buildUPIUrl({ pa: "ab@ybl", pn: "A B", am: 10.5, tr: "T1", mc: "5411" });
    expect(parseUPIUrl(url)).toEqual({ pa: "ab@ybl", pn: "A B", am: 10.5, cu: "INR", tr: "T1", mc: "5411" });
  });
  it("parses edge cases", () => {
    expect(parseUPIUrl("upi://pay?pa=ab@ybl&pn=A+B&&flag&bad=%E0%A4")).toEqual({
      pa: "ab@ybl",
      pn: "A B",
      flag: "",
      bad: "%E0%A4",
    });
    expect(parseUPIUrl("https://example.com")).toBeNull();
    expect(parseUPIUrl("upi://pay?pn=x")).toBeNull();
    expect(isValidVPA("ab@ybl")).toBe(true);
  });
});

describe("states data", () => {
  it("has unique codes and GST codes", () => {
    expect(STATES).toHaveLength(36);
    expect(new Set(STATES.map((s) => s.code)).size).toBe(36);
    expect(new Set(STATES.map((s) => s.gstCode)).size).toBe(36);
    expect(STATES.filter((s) => s.type === "ut")).toHaveLength(8);
  });
  it("looks up by code, GST code and name", () => {
    expect(getStateByCode(" gj ")?.name).toBe("Gujarat");
    expect(getStateByCode("TG")?.name).toBe("Telangana");
    expect(getStateByCode("ZZ")).toBeUndefined();
    expect(getStateByGSTCode(7)?.name).toBe("Delhi");
    expect(getStateByGSTCode("28")?.name).toBe("Andhra Pradesh");
    expect(getStateByGSTCode("98")).toBeUndefined();
    expect(getStateByName("jammu & kashmir")?.code).toBe("JK");
    expect(getStateByName("Atlantis")).toBeUndefined();
    expect(SPECIAL_GST_CODES["97"]).toBe("Other Territory");
  });
});
