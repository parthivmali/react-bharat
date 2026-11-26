import { describe, expect, it } from "vitest";
import { z } from "zod";
import * as s from "../src/zod/index.js";
import { validatePAN } from "../src/validators/index.js";

describe("zod schemas", () => {
  it.each([
    ["panSchema", " abcpe1234f ", "ABCPE1234F"],
    ["gstinSchema", "27aapfu0939f1zv", "27AAPFU0939F1ZV"],
    ["ifscSchema", "sbin0000300", "SBIN0000300"],
    ["aadhaarSchema", "4991 1866 5246", "499118665246"],
    ["vpaSchema", "Name@YBL", "name@ybl"],
    ["mobileSchema", "+91 98765 43210", "9876543210"],
    ["pinSchema", "380 001", "380001"],
    ["tanSchema", "dela12345b", "DELA12345B"],
    ["voterIdSchema", "abc1234567", "ABC1234567"],
    ["passportSchema", "a1234567", "A1234567"],
    ["vehicleNumberSchema", "gj 01 ab 1234", "GJ01AB1234"],
    ["drivingLicenceSchema", "MH12 20110012345", "MH1220110012345"],
    ["cinSchema", "u72200ka2010ptc052345", "U72200KA2010PTC052345"],
    ["udyamSchema", "udyam-mh-01-0012345", "UDYAM-MH-01-0012345"],
  ] as const)("%s normalizes", (name, input, output) => {
    expect(s[name].parse(input)).toBe(output);
  });

  it("reports the validator's message", () => {
    const r = s.panSchema.safeParse("ABC");
    expect(r.success).toBe(false);
    expect(r.error?.issues[0]?.message).toBe("PAN must be 10 characters (e.g. ABCPE1234F)");
    expect(s.mobileSchema.safeParse("").error?.issues[0]?.message).toBe("Mobile number is required");
  });

  it("rejects non-strings", () => {
    expect(s.pinSchema.safeParse(123).success).toBe(false);
  });

  it("composes into objects and supports custom validators", () => {
    const form = z.object({ pan: s.panSchema, mobile: s.mobileSchema });
    expect(form.parse({ pan: "abcpe1234f", mobile: "09876543210" })).toEqual({ pan: "ABCPE1234F", mobile: "9876543210" });
    const custom = s.createSchema((x) => (x === "ok" ? { valid: true, normalized: "OK" } : { valid: false }));
    expect(custom.parse("ok")).toBe("OK");
    expect(custom.safeParse("no").error?.issues[0]?.message).toBe("Invalid value");
    const noNormalized = s.createSchema(() => ({ valid: true }));
    expect(noNormalized.parse("same")).toBe("same");
    expect(s.createSchema(validatePAN).parse("ABCPE1234F")).toBe("ABCPE1234F");
  });
});
